import { Rng } from '@heygrady/tone-math'
import {
  assembleSongWithMotifs,
  DJ_TRANSITION_STYLES,
  type DjTransitionStyle,
  FORM_NAMES,
  type FormName,
  type Moods,
  type SongSheet,
  type StyleName,
} from '@heygrady/tone-song'
import { outrunPack } from '@heygrady/tone-song/packs'
import {
  formatCamelot,
  type HarmonicRelation,
  KEY_CAMELOT,
  pickNextHarmonicKey,
} from './camelot.js'
import {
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
}

/** Structured read-only snapshot of the live DJ state. */
export interface DjSnapshot {
  readonly stationId: DjStationId
  readonly station: DjStation
  readonly barsPerTrack: number
  readonly bar: number
  readonly trackBarsPlayed: number
  readonly barsRemaining: number
  readonly handoffTriggered: boolean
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
  /** Base seed driving the infinite deterministic sequence of tracks. */
  seed?: string | number | undefined
  /** Bars to play per track before automatic handoff to Deck B. Default `48`. */
  barsPerTrack?: number | undefined
}

export interface DjControl {
  /** Notify the DJ that playback advanced to `bar`; triggers handoff near `barsPerTrack`. */
  onBar: (bar: number) => boolean
  /** Immediately promote Deck B to Deck A (caller transitions `<Soundtrack>` at next phrase). */
  skipNext: () => DjSnapshot
  /** Switch station (updates upcoming Deck B immediately). */
  setStation: (id: DjStationId) => DjSnapshot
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

function pickTransitionStyle(
  from: DjStation,
  arcStep: JourneyStep,
  nextRig: DjRigId,
  rng: Rng
): DjTransitionStyle {
  if (from.id === 'deep-space' || arcStep.id === 'cooldown') {
    return rng.next() < 0.6 ? 'ambient-bridge' : 'filter-wash'
  }
  if (arcStep.id === 'peak' || nextRig === 'tron') {
    return rng.next() < 0.55 ? 'riser-drop' : 'bass-swap'
  }
  return (
    DJ_TRANSITION_STYLES[
      Math.floor(rng.next() * DJ_TRANSITION_STYLES.length)
    ] ?? 'riser-drop'
  )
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
  const isIntro = first.role === 'intro' || first.name === 'intro'
  const hasDrums = first.layers.drums !== undefined
  if (!isIntro && hasDrums) return sheet

  if (!hasDrums) {
    const grooveIdx = sheet.sections.findIndex(
      (section) =>
        section.layers.drums !== undefined &&
        section.role !== 'intro' &&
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

function generateTrack(
  index: number,
  baseSeed: string,
  station: DjStation,
  prev: DjTrack | undefined
): DjTrack {
  const trackSeed = `${baseSeed}-track-${index}`
  const rng = new Rng(trackSeed)
  const arcStep =
    station.arc[index % station.arc.length] ?? (station.arc[0] as JourneyStep)

  // Rotate style and rig away from previous track when multiple choices exist.
  const styleChoices =
    prev !== undefined && station.styles.length > 1
      ? station.styles.filter((s) => s !== prev.style)
      : station.styles
  const style =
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

  const formChoices =
    prev !== undefined && FORM_NAMES.length > 1
      ? FORM_NAMES.filter((f) => f !== prev.form)
      : FORM_NAMES
  const form =
    formChoices[Math.floor(rng.next() * formChoices.length)] ?? 'progressive'

  const startKey = station.keys[0] ?? 'A minor'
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

  const transitionStyle = pickTransitionStyle(station, arcStep, rigId, rng)

  const { sheet: rawSheet } = assembleSongWithMotifs(
    outrunPack,
    {
      name: `dj-${index}-${style}`,
      style,
      form,
      key: harmonic.key,
      tempo,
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
  }
}

/**
 * Stateful infinite DJ engine generating consecutive harmonically mixed tracks
 * with journey arcs, Deck A / Deck B lookahead, and structured telemetry export.
 */
export function createDj(options: CreateDjOptions = {}): DjControl {
  let stationId: DjStationId = options.station ?? 'synthwave-fm'
  let station: DjStation = DJ_STATIONS[stationId]
  const baseSeed = String(options.seed ?? 'radio-1')
  let barsPerTrack = clamp(Math.round(options.barsPerTrack ?? 48), 16, 128)

  let trackIndex = 1
  let current: DjTrack = generateTrack(trackIndex, baseSeed, station, undefined)
  let next: DjTrack = generateTrack(trackIndex + 1, baseSeed, station, current)
  let currentBar = 0
  let trackStartBar = 0
  let handoffTriggered = false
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
    next = generateTrack(trackIndex + 1, baseSeed, station, current)
    trackStartBar = bar
    handoffTriggered = false
  }

  const buildSnapshot = (): DjSnapshot => {
    const trackBarsPlayed = Math.max(0, currentBar - trackStartBar)
    return {
      stationId,
      station,
      barsPerTrack,
      bar: currentBar,
      trackBarsPlayed,
      barsRemaining: Math.max(0, barsPerTrack - trackBarsPlayed),
      handoffTriggered,
      current,
      next,
      history: [...history],
    }
  }

  return {
    onBar(bar) {
      currentBar = Math.max(0, bar)
      const played = currentBar - trackStartBar
      if (!handoffTriggered && played >= barsPerTrack - HANDOFF_LEAD_BARS) {
        handoffTriggered = true
        promoteDeckB(currentBar)
        return true
      }
      return false
    },

    skipNext() {
      promoteDeckB(currentBar)
      return buildSnapshot()
    },

    setStation(id) {
      if (id === stationId) return buildSnapshot()
      stationId = id
      station = DJ_STATIONS[id]
      next = generateTrack(trackIndex + 1, baseSeed, station, current)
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
