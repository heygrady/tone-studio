import { Rng } from '@heygrady/tone-math'
import {
  assembleSongWithMotifs,
  DJ_TRANSITION_STYLES,
  type DjTransitionStyle,
  type FormName,
  type GenrePack,
  isOpeningRole,
  type Moods,
  pickFormForStyle,
  type SongSheet,
  type StyleName,
} from '@heygrady/tone-song'
import { outrunPack, PACKS, type PackName } from '@heygrady/tone-song/packs'
import {
  formatCamelot,
  type HarmonicRelation,
  KEY_CAMELOT,
  pickNextHarmonicKey,
} from './camelot.js'
import {
  DJ_STATION_IDS,
  DJ_STATIONS,
  type DjRigId,
  type DjStation,
  type DjStationId,
  type JourneyStep,
} from './stations.js'

export { DJ_TRANSITION_STYLES, type DjTransitionStyle }

/** A single generated track on Deck A or Deck B. */
export interface DjTrack {
  readonly index: number
  readonly seed: string
  readonly stationId: DjStationId
  readonly sheet: SongSheet
  readonly style: StyleName
  readonly form: FormName
  readonly rigId: DjRigId
  readonly key: string
  readonly camelot: string
  readonly relation: HarmonicRelation
  readonly tempo: number
  readonly tempoDelta: number
  readonly arcStep: JourneyStep
  readonly transitionStyle: DjTransitionStyle
  /** Chosen phrase-locked track length in bars when `variableTrackLength: true`. */
  readonly targetBars?: number | undefined
}

export interface DjAutoRotateSnapshot {
  readonly enabled: boolean
  readonly everyTracks: number
  readonly tracksRemaining: number
}

/** Queued track handoff cued ahead of the actual phrase cutover (`switchBar`). */
export interface DjPendingHandoff {
  readonly switchBar: number
  readonly target: DjTrack
}

/** Structured read-only snapshot of the live DJ state. */
export interface DjSnapshot {
  readonly baseSeed: string
  readonly stationId: DjStationId
  readonly station: DjStation
  readonly autoRotate: DjAutoRotateSnapshot
  readonly barsPerTrack: number
  readonly bar: number
  readonly trackBarsPlayed: number
  readonly barsRemaining: number
  readonly handoffTriggered: boolean
  /** Active cued handoff while Deck A finishes its lead-out bars before `switchBar`. */
  readonly pendingHandoff: DjPendingHandoff | undefined
  readonly current: DjTrack
  readonly next: DjTrack
  readonly history: readonly Pick<
    DjTrack,
    'index' | 'seed' | 'style' | 'form' | 'rigId' | 'key' | 'tempo'
  >[]
}

export interface DjTelemetryEvent {
  readonly id: string
  readonly at: string
  readonly kind: 'sounds-bad' | 'sounds-good'
  readonly baseSeed: string
  readonly tag?: string | undefined
  readonly note?: string | undefined
  readonly url?: string | undefined
  readonly stationId: DjStationId
  readonly bar: number
  readonly trackBarsPlayed: number
  readonly current: {
    readonly index: number
    readonly seed: string
    readonly sheet: string
    readonly style: StyleName
    readonly form: FormName
    readonly rigId: DjRigId
    readonly key: string
    readonly camelot: string
    readonly tempo: number
    readonly arcStep: JourneyStep['id']
    readonly transitionStyle: DjTransitionStyle
  }
  readonly next: {
    readonly index: number
    readonly seed: string
    readonly style: StyleName
    readonly key: string
    readonly relation: HarmonicRelation
    readonly tempo: number
    readonly rigId: DjRigId
    readonly transitionStyle: DjTransitionStyle
  }
  readonly liveState?: Readonly<Record<string, unknown>> | undefined
}

export interface CreateDjOptions {
  /** Initial station ID. Default `'synthwave-fm'`. */
  station?: DjStationId | undefined
  /** Optional custom stations merged with built-in `DJ_STATIONS` for multi-genre packs. */
  stations?: Readonly<Record<string, DjStation>> | undefined
  /** Optional custom genre packs merged with built-in `PACKS` keyed by style name. */
  packs?: Readonly<Record<string, GenrePack>> | undefined
  /**
   * When `true`, cue track handoffs from `current.sheet.cueSheet.mixOutStartBar`
   * if present instead of cutting at `barsPerTrack`. Default `false`.
   */
  useNaturalCueOut?: boolean | undefined
  /** Base seed driving the infinite deterministic sequence of tracks. */
  seed?: string | number | undefined
  /** Bars to play per track before automatic handoff to Deck B. Default `48`. */
  barsPerTrack?: number | undefined
  /**
   * When `true`, deterministically choose phrase-locked track lengths (`32`, `40`,
   * `48`, `56`, `64` bars — weighted around `barsPerTrack` and journey energy) per
   * track so long sessions breathe organically. Default `false`.
   */
  variableTrackLength?: boolean | undefined
  /**
   * Automatically drift to a new station every `everyTracks` tracks (default `3`).
   * Disabled by default so game/planet stations stay locked unless opted in.
   */
  autoRotate?:
    | boolean
    | {
        readonly enabled: boolean
        readonly everyTracks?: number | undefined
      }
    | undefined
}

export interface DjControl {
  /** Notify the DJ that playback advanced to `bar`; cues handoff at `barsPerTrack - 4` and commits at `switchBar`. */
  onBar: (bar: number) => boolean
  /** Explicitly commit a cued handoff when the audio engine reports cutover to Deck B. */
  commitHandoff: (bar?: number) => DjSnapshot
  /** Immediately promote Deck B to Deck A (caller transitions `<Soundtrack>` at next phrase). */
  skipNext: () => DjSnapshot
  /** Switch station (updates upcoming Deck B immediately and resets drift counter). */
  setStation: (id: DjStationId) => DjSnapshot
  /** Enable/disable automatic station rotation and optionally change interval (tracks). */
  setAutoRotate: (enabled: boolean, everyTracks?: number) => DjSnapshot
  /** Update target track length in bars (clamped `16..128`). */
  setBarsPerTrack: (bars: number) => DjSnapshot
  /** Return the current full snapshot for UI & telemetry. */
  snapshot: () => DjSnapshot
  /** Current live mood bias from the active Journey Arc step. */
  targetMoods: () => Partial<Moods>
}

const HANDOFF_LEAD_BARS = 4
const MAX_HISTORY = 16

const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value))

function energyOf(step: JourneyStep): number {
  return step.moods.energy ?? 0.6
}

/**
 * Constrained Markov chapter transition: moves forward (+1, +2) or pulls back
 * (-1) along the station arc without ever repeating the same stage back-to-back.
 */
function pickNextArcIndex(
  station: DjStation,
  prevIndex: number | undefined,
  rng: Rng
): number {
  const count = station.arc.length
  if (count <= 1) return 0
  if (prevIndex === undefined) return 0

  const candidates: Array<{ readonly idx: number; readonly weight: number }> = [
    { idx: (prevIndex + 1) % count, weight: 0.48 },
    { idx: (prevIndex + 2) % count, weight: 0.28 },
    { idx: (prevIndex - 1 + count) % count, weight: 0.24 },
  ].filter((c) => c.idx !== prevIndex)

  const total = candidates.reduce((sum, c) => sum + c.weight, 0)
  let roll = rng.next() * total
  for (const candidate of candidates) {
    roll -= candidate.weight
    if (roll <= 0) return candidate.idx
  }
  return candidates[0]?.idx ?? (prevIndex + 1) % count
}

/**
 * Energy-delta DJ transition selector:
 * - big drop (`delta <= -0.20`): `'ambient-bridge'` or `'filter-wash'`
 * - big lift (`delta >= +0.20`): `'riser-drop'`
 * - similar groove (`|delta| < 0.20`): `'bass-swap'` or `'filter-wash'`
 */
function pickTransitionStyle(
  from: DjStation,
  prevStep: JourneyStep | undefined,
  arcStep: JourneyStep,
  prevRig: DjRigId | undefined,
  nextRig: DjRigId,
  rng: Rng
): DjTransitionStyle {
  if (from.id === 'deep-space') {
    return rng.next() < 0.65 ? 'ambient-bridge' : 'filter-wash'
  }
  if (prevStep === undefined) return 'riser-drop'
  const delta = energyOf(arcStep) - energyOf(prevStep)
  if (delta <= -0.2) {
    return rng.next() < 0.6 ? 'ambient-bridge' : 'filter-wash'
  }
  if (delta >= 0.2) {
    return 'riser-drop'
  }
  // Cross-rig jumps favor dramatic filter-wash or riser-drop over tight bass-swap.
  if (prevRig !== undefined && prevRig !== nextRig) {
    return rng.next() < 0.7 ? 'filter-wash' : 'riser-drop'
  }
  return rng.next() < 0.55 ? 'bass-swap' : 'filter-wash'
}

/**
 * Keep energetic Track #2+ transitions moving by trimming drumless/long intros
 * on `riser-drop` and `bass-swap` handoffs (outside warmup/cooldown stages).
 */
function cueInSheetForTransition(
  sheet: SongSheet,
  transitionStyle: DjTransitionStyle,
  arcStep: JourneyStep
): SongSheet {
  if (
    (transitionStyle !== 'riser-drop' && transitionStyle !== 'bass-swap') ||
    arcStep.id === 'warmup' ||
    arcStep.id === 'cooldown'
  ) {
    return sheet
  }
  const first = sheet.sections[0]
  if (first === undefined) return sheet
  const isIntro = isOpeningRole(first.role) || first.name === 'intro'
  const hasDrums = first.layers.drums !== undefined
  if (!isIntro && hasDrums) return sheet

  if (!hasDrums) {
    const grooveIdx = sheet.sections.findIndex(
      (section) =>
        section.layers.drums !== undefined &&
        !isOpeningRole(section.role) &&
        section.name !== 'intro'
    )
    if (grooveIdx > 0) {
      return { ...sheet, sections: sheet.sections.slice(grooveIdx) }
    }
    const anyDrumIdx = sheet.sections.findIndex(
      (section) => section.layers.drums !== undefined
    )
    if (anyDrumIdx > 0) {
      return { ...sheet, sections: sheet.sections.slice(anyDrumIdx) }
    }
    return sheet
  }

  // First section has drums but is a long intro — cap it to 4 bars.
  if (first.bars > 4) {
    return {
      ...sheet,
      sections: [{ ...first, bars: 4 }, ...sheet.sections.slice(1)],
    }
  }
  return sheet
}

const VARIABLE_BAR_BUCKETS = [32, 40, 48, 56, 64] as const

/** Deterministically pick a phrase-locked track length weighted by `baseBars` and arc energy. */
function pickVariableTrackBars(
  baseBars: number,
  arcStep: JourneyStep,
  rng: Rng
): number {
  const energy = energyOf(arcStep)
  const preferred: readonly number[] =
    energy < 0.5 ? [32, 40, 48] : energy < 0.78 ? [40, 48, 56] : [48, 56, 64]
  const minAllowed = Math.max(32, baseBars - 16)
  const maxAllowed = Math.min(64, baseBars + 16)
  const bounded = preferred.filter((b) => b >= minAllowed && b <= maxAllowed)
  const pool =
    bounded.length > 0
      ? bounded
      : VARIABLE_BAR_BUCKETS.filter((b) => b >= minAllowed && b <= maxAllowed)
  const finalPool = pool.length > 0 ? pool : VARIABLE_BAR_BUCKETS
  return finalPool[Math.floor(rng.next() * finalPool.length)] ?? 48
}

function generateTrack(
  index: number,
  baseSeed: string,
  station: DjStation,
  prev: DjTrack | undefined,
  baseBarsPerTrack: number,
  customPacks?: Readonly<Record<string, GenrePack>>,
  variableTrackLength = false
): DjTrack {
  const trackSeed = `${baseSeed}-track-${index}`
  const rng = new Rng(trackSeed)
  const prevArcIndex =
    prev === undefined
      ? undefined
      : Math.max(
          0,
          station.arc.findIndex((step) => step.id === prev.arcStep.id)
        )
  const arcIndex = pickNextArcIndex(station, prevArcIndex, rng)
  const arcStep = station.arc[arcIndex] ?? (station.arc[0] as JourneyStep)

  // Rotate style and rig away from previous track when multiple choices exist.
  const styleChoices =
    prev !== undefined && station.styles.length > 1
      ? station.styles.filter((s) => s !== prev.style)
      : station.styles
  const style: StyleName =
    styleChoices[Math.floor(rng.next() * styleChoices.length)] ??
    station.styles[0] ??
    'nightdrive'

  const rigChoices =
    prev !== undefined && station.rigs.length > 1
      ? station.rigs.filter((r) => r !== prev.rigId)
      : station.rigs
  const rigId =
    rigChoices[Math.floor(rng.next() * rigChoices.length)] ??
    station.rigs[0] ??
    'nightdrive'

  let form = pickFormForStyle(style, rng)
  for (
    let tries = 0;
    prev !== undefined && form === prev.form && tries < 8;
    tries++
  ) {
    form = pickFormForStyle(style, rng)
  }

  const startKey =
    station.keys[Math.floor(rng.next() * station.keys.length)] ??
    station.keys[0] ??
    'A minor'
  const harmonic =
    prev === undefined
      ? {
          key: startKey,
          relation: 'Same Key' as const,
          camelot: formatCamelot(
            KEY_CAMELOT[startKey] ?? { hour: 8, letter: 'A' }
          ),
        }
      : pickNextHarmonicKey(prev.key, rng, station.keys)

  const desiredTempo = clamp(
    station.baseTempo +
      arcStep.tempoOffset +
      Math.round((rng.next() * 2 - 1) * 2),
    station.tempoRange[0],
    station.tempoRange[1]
  )
  const tempo =
    prev === undefined
      ? desiredTempo
      : clamp(
          desiredTempo,
          prev.tempo - station.maxTempoStep,
          prev.tempo + station.maxTempoStep
        )
  const tempoDelta = prev === undefined ? 0 : tempo - prev.tempo

  const transitionStyle = pickTransitionStyle(
    station,
    prev?.arcStep,
    arcStep,
    prev?.rigId,
    rigId,
    rng
  )

  const pack =
    customPacks?.[style] ??
    (style in PACKS ? PACKS[style as PackName] : outrunPack)

  const targetBars = variableTrackLength
    ? pickVariableTrackBars(
        baseBarsPerTrack,
        arcStep,
        new Rng(`${trackSeed}-bars`)
      )
    : baseBarsPerTrack

  const { sheet: rawSheet } = assembleSongWithMotifs(
    pack,
    {
      name: `dj-${index}-${style}`,
      style,
      form,
      key: harmonic.key,
      tempo,
      targetBars,
    },
    trackSeed
  )

  const sheet =
    prev !== undefined
      ? cueInSheetForTransition(rawSheet, transitionStyle, arcStep)
      : rawSheet

  return {
    index,
    seed: trackSeed,
    stationId: station.id,
    sheet,
    style,
    form,
    rigId,
    key: harmonic.key,
    camelot: harmonic.camelot,
    relation: harmonic.relation,
    tempo,
    tempoDelta,
    arcStep,
    transitionStyle,
    ...(variableTrackLength ? { targetBars } : {}),
  }
}

function pickNextStation(
  currentId: DjStationId,
  rng: Rng,
  recent: readonly DjStationId[]
): DjStationId {
  const others = DJ_STATION_IDS.filter((id) => id !== currentId)
  if (others.length === 0) return currentId
  const recentSet = new Set(recent.slice(0, 3))
  const fresh = others.filter((id) => !recentSet.has(id))
  const pool = fresh.length > 0 ? fresh : others
  return pool[Math.floor(rng.next() * pool.length)] ?? others[0] ?? currentId
}

/**
 * Stateful infinite DJ engine generating consecutive harmonically mixed tracks
 * with journey arcs, Deck A / Deck B lookahead, and structured telemetry export.
 */
export function createDj(options: CreateDjOptions = {}): DjControl {
  const stationMap: Readonly<Record<string, DjStation>> =
    options.stations === undefined
      ? DJ_STATIONS
      : { ...DJ_STATIONS, ...options.stations }
  const stationIds = Object.keys(stationMap) as DjStationId[]
  const getStation = (id: DjStationId): DjStation =>
    stationMap[id] ?? DJ_STATIONS['synthwave-fm']
  const customPacks = options.packs
  const useNaturalCueOut = options.useNaturalCueOut === true
  const variableTrackLength = options.variableTrackLength === true

  let stationId: DjStationId = options.station ?? 'synthwave-fm'
  let station: DjStation = getStation(stationId)
  const baseSeed = String(options.seed ?? 'radio-1')
  let barsPerTrack = clamp(Math.round(options.barsPerTrack ?? 48), 16, 128)
  let autoRotateEnabled =
    typeof options.autoRotate === 'boolean'
      ? options.autoRotate
      : (options.autoRotate?.enabled ?? false)
  let autoRotateEvery = clamp(
    Math.round(
      typeof options.autoRotate === 'object'
        ? (options.autoRotate.everyTracks ?? 3)
        : 3
    ),
    1,
    24
  )
  let tracksOnStation = 1
  const recentStations: DjStationId[] = [stationId]

  const recordRecentStation = (id: DjStationId) => {
    recentStations.unshift(id)
    if (recentStations.length > MAX_HISTORY) recentStations.length = MAX_HISTORY
  }

  const pickDeckBStation = (): DjStation => {
    if (!autoRotateEnabled || tracksOnStation < autoRotateEvery) {
      return station
    }
    const rng = new Rng(`${baseSeed}-drift-${trackIndex}`)
    const targetId = pickNextStation(stationId, rng, recentStations)
    return getStation(targetId)
  }

  const effectiveTrackBars = (track: DjTrack): number => {
    const fallbackBars =
      variableTrackLength && track.targetBars !== undefined
        ? track.targetBars
        : barsPerTrack
    if (!useNaturalCueOut) return fallbackBars
    const maybeCue = (
      track.sheet as {
        readonly cueSheet?: { readonly mixOutStartBar?: number } | undefined
      }
    ).cueSheet
    const mixOutStart = maybeCue?.mixOutStartBar
    if (
      typeof mixOutStart === 'number' &&
      Number.isFinite(mixOutStart) &&
      mixOutStart >= 16
    ) {
      return Math.round(mixOutStart + HANDOFF_LEAD_BARS)
    }
    return fallbackBars
  }

  let trackIndex = 1
  let current: DjTrack = generateTrack(
    trackIndex,
    baseSeed,
    station,
    undefined,
    barsPerTrack,
    customPacks,
    variableTrackLength
  )
  let next: DjTrack = generateTrack(
    trackIndex + 1,
    baseSeed,
    pickDeckBStation(),
    current,
    barsPerTrack,
    customPacks,
    variableTrackLength
  )
  let currentBar = 0
  let trackStartBar = 0
  let handoffTriggered = false
  let pendingHandoff: DjPendingHandoff | undefined
  const history: Array<
    Pick<
      DjTrack,
      'index' | 'seed' | 'style' | 'form' | 'rigId' | 'key' | 'tempo'
    >
  > = []

  const pushHistory = (track: DjTrack) => {
    history.unshift({
      index: track.index,
      seed: track.seed,
      style: track.style,
      form: track.form,
      rigId: track.rigId,
      key: track.key,
      tempo: track.tempo,
    })
    if (history.length > MAX_HISTORY) history.length = MAX_HISTORY
  }

  const promoteDeckB = (bar: number) => {
    pushHistory(current)
    trackIndex += 1
    current = next
    if (current.stationId !== stationId) {
      stationId = current.stationId
      station = getStation(stationId)
      tracksOnStation = 1
      recordRecentStation(stationId)
    } else {
      tracksOnStation += 1
    }
    next = generateTrack(
      trackIndex + 1,
      baseSeed,
      pickDeckBStation(),
      current,
      barsPerTrack,
      customPacks,
      variableTrackLength
    )
    trackStartBar = bar
    handoffTriggered = false
    pendingHandoff = undefined
  }

  const buildSnapshot = (): DjSnapshot => {
    const activeTargetBars = effectiveTrackBars(current)
    const trackBarsPlayed = Math.max(0, currentBar - trackStartBar)
    const tracksRemaining = Math.max(0, autoRotateEvery - tracksOnStation)
    return {
      baseSeed,
      stationId,
      station,
      autoRotate: {
        enabled: autoRotateEnabled,
        everyTracks: autoRotateEvery,
        tracksRemaining,
      },
      barsPerTrack: activeTargetBars,
      bar: currentBar,
      trackBarsPlayed,
      barsRemaining: Math.max(0, activeTargetBars - trackBarsPlayed),
      handoffTriggered,
      pendingHandoff,
      current,
      next,
      history: [...history],
    }
  }

  return {
    onBar(bar) {
      currentBar = Math.max(0, bar)
      if (
        pendingHandoff !== undefined &&
        currentBar >= pendingHandoff.switchBar
      ) {
        promoteDeckB(pendingHandoff.switchBar)
        return false
      }
      const played = currentBar - trackStartBar
      const activeTargetBars = effectiveTrackBars(current)
      if (
        pendingHandoff === undefined &&
        played >= activeTargetBars - HANDOFF_LEAD_BARS
      ) {
        handoffTriggered = true
        pendingHandoff = {
          switchBar: trackStartBar + activeTargetBars,
          target: next,
        }
        return true
      }
      return false
    },

    commitHandoff(bar = currentBar) {
      if (pendingHandoff !== undefined) {
        promoteDeckB(Math.max(0, bar))
      }
      return buildSnapshot()
    },

    skipNext() {
      promoteDeckB(currentBar)
      return buildSnapshot()
    },

    setStation(id) {
      tracksOnStation = 1
      if (id !== stationId && stationIds.includes(id)) {
        stationId = id
        station = getStation(id)
        recordRecentStation(id)
      }
      next = generateTrack(
        trackIndex + 1,
        baseSeed,
        pickDeckBStation(),
        current,
        barsPerTrack,
        customPacks,
        variableTrackLength
      )
      if (pendingHandoff !== undefined) {
        pendingHandoff = { ...pendingHandoff, target: next }
      }
      return buildSnapshot()
    },

    setAutoRotate(enabled, everyTracks) {
      autoRotateEnabled = enabled
      if (everyTracks !== undefined) {
        autoRotateEvery = clamp(Math.round(everyTracks), 1, 24)
      }
      const targetStation = pickDeckBStation()
      if (targetStation.id !== next.stationId) {
        next = generateTrack(
          trackIndex + 1,
          baseSeed,
          targetStation,
          current,
          barsPerTrack,
          customPacks
        )
      }
      return buildSnapshot()
    },

    setBarsPerTrack(bars) {
      barsPerTrack = clamp(Math.round(bars), 16, 128)
      return buildSnapshot()
    },

    snapshot: buildSnapshot,

    targetMoods: () => ({ ...current.arcStep.moods }),
  }
}

/** Build a structured JSON-serializable feedback telemetry event from a DJ snapshot. */
export function createTelemetryEvent(
  snapshot: DjSnapshot,
  input: {
    readonly kind: 'sounds-bad' | 'sounds-good'
    readonly tag?: string | undefined
    readonly note?: string | undefined
    readonly url?: string | undefined
    readonly liveState?: Readonly<Record<string, unknown>> | undefined
  }
): DjTelemetryEvent {
  return {
    id: `${Date.now().toString(36)}-${snapshot.current.index}`,
    at: new Date().toISOString(),
    kind: input.kind,
    baseSeed: snapshot.baseSeed,
    ...(input.tag !== undefined && { tag: input.tag }),
    ...(input.note !== undefined && { note: input.note }),
    ...(input.url !== undefined && { url: input.url }),
    stationId: snapshot.stationId,
    bar: snapshot.bar,
    trackBarsPlayed: snapshot.trackBarsPlayed,
    current: {
      index: snapshot.current.index,
      seed: snapshot.current.seed,
      sheet: snapshot.current.sheet.name,
      style: snapshot.current.style,
      form: snapshot.current.form,
      rigId: snapshot.current.rigId,
      key: snapshot.current.key,
      camelot: snapshot.current.camelot,
      tempo: snapshot.current.tempo,
      arcStep: snapshot.current.arcStep.id,
      transitionStyle: snapshot.current.transitionStyle,
    },
    next: {
      index: snapshot.next.index,
      seed: snapshot.next.seed,
      style: snapshot.next.style,
      key: snapshot.next.key,
      relation: snapshot.next.relation,
      tempo: snapshot.next.tempo,
      rigId: snapshot.next.rigId,
      transitionStyle: snapshot.next.transitionStyle,
    },
    ...(input.liveState !== undefined && { liveState: input.liveState }),
  }
}
