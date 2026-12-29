import { DJ_STATION_IDS } from '@heygrady/tone-session/dj'
import { DJ_TRACK_LENGTHS, type DjStationId } from './djAdapter.js'
import type { DjEngineMode, DjVisualSync } from './TransportBar.js'

const SESSION_KEY = 'tone-studio.dj-session.v2'
const LEGACY_HMR_KEY = 'tone-studio.dj-hmr.v1'

export interface PersistedDjState {
  readonly playing: boolean
  readonly station: DjStationId
  readonly seed: string
  readonly bars: number
  readonly variableLength: boolean
  readonly track: number
  readonly drift: boolean
  readonly volume: number
  readonly engineMode: DjEngineMode
  readonly visualSync: DjVisualSync
  readonly mutedParts: readonly string[]
  readonly soloPart: string | null
  readonly lastSearch: string
  readonly savedAt: number
}

export function normalizeMutedParts(
  parts: readonly string[]
): readonly string[] {
  const unique = new Set<string>()
  for (const part of parts) {
    const trimmed = part.trim()
    if (trimmed.length > 0) unique.add(trimmed)
  }
  return [...unique].toSorted()
}

export function parseMuteParam(raw: string | null): readonly string[] {
  if (raw === null || raw.trim().length === 0) return []
  return normalizeMutedParts(raw.split(','))
}

export function parseSoloParam(raw: string | null): string | null {
  if (raw === null) return null
  const trimmed = raw.trim()
  return trimmed.length > 0 ? trimmed : null
}

function isStationId(value: string | null | undefined): value is DjStationId {
  return (
    typeof value === 'string' &&
    (DJ_STATION_IDS as readonly string[]).includes(value)
  )
}

function isEngineMode(value: unknown): value is DjEngineMode {
  return value === 'wasm' || value === 'webaudio'
}

function isVisualSync(value: unknown): value is DjVisualSync {
  return value === 'audio' || value === 'lookahead'
}

function clampBars(raw: number): number {
  if ((DJ_TRACK_LENGTHS as readonly number[]).includes(raw)) return raw
  if (Number.isFinite(raw) && raw >= 16 && raw <= 128) return Math.round(raw)
  return 48
}

function clampTrack(raw: number): number {
  if (Number.isFinite(raw) && raw >= 1) return Math.min(200, Math.round(raw))
  return 1
}

function clampVolume(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return -2
  return Math.max(-24, Math.min(2, Math.round(raw)))
}

function readStoredSession(): PersistedDjState | undefined {
  if (typeof window === 'undefined') return undefined
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY)
    if (raw !== null) {
      const parsed = JSON.parse(raw) as Partial<PersistedDjState>
      if (
        typeof parsed.playing === 'boolean' &&
        isStationId(parsed.station) &&
        typeof parsed.seed === 'string' &&
        typeof parsed.bars === 'number' &&
        typeof parsed.track === 'number'
      ) {
        return {
          playing: parsed.playing,
          station: parsed.station,
          seed: parsed.seed,
          bars: clampBars(parsed.bars),
          variableLength:
            typeof parsed.variableLength === 'boolean'
              ? parsed.variableLength
              : true,
          track: clampTrack(parsed.track),
          drift: typeof parsed.drift === 'boolean' ? parsed.drift : true,
          volume: clampVolume(parsed.volume),
          engineMode: isEngineMode(parsed.engineMode)
            ? parsed.engineMode
            : 'wasm',
          visualSync: isVisualSync(parsed.visualSync)
            ? parsed.visualSync
            : 'audio',
          mutedParts: Array.isArray(parsed.mutedParts)
            ? normalizeMutedParts(
                parsed.mutedParts.filter(
                  (v): v is string => typeof v === 'string'
                )
              )
            : [],
          soloPart:
            typeof parsed.soloPart === 'string'
              ? parseSoloParam(parsed.soloPart)
              : null,
          lastSearch:
            typeof parsed.lastSearch === 'string' ? parsed.lastSearch : '',
          savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : 0,
        }
      }
    }

    const legacyRaw = window.sessionStorage.getItem(LEGACY_HMR_KEY)
    if (legacyRaw !== null) {
      window.sessionStorage.removeItem(LEGACY_HMR_KEY)
      const parsed = JSON.parse(legacyRaw) as Partial<PersistedDjState>
      if (
        typeof parsed.playing === 'boolean' &&
        isStationId(parsed.station) &&
        typeof parsed.seed === 'string' &&
        typeof parsed.bars === 'number' &&
        typeof parsed.track === 'number'
      ) {
        return {
          playing: parsed.playing,
          station: parsed.station,
          seed: parsed.seed,
          bars: clampBars(parsed.bars),
          variableLength: true,
          track: clampTrack(parsed.track),
          drift: typeof parsed.drift === 'boolean' ? parsed.drift : true,
          volume: -2,
          engineMode: 'wasm',
          visualSync: 'audio',
          mutedParts: [],
          soloPart: null,
          lastSearch: window.location.search,
          savedAt: Date.now(),
        }
      }
    }
  } catch {
    // Ignore storage failures.
  }
  return undefined
}

export function saveDjSessionState(
  state: Omit<PersistedDjState, 'savedAt' | 'lastSearch'>
): void {
  if (typeof window === 'undefined') return
  try {
    const payload: PersistedDjState = {
      ...state,
      lastSearch: window.location.search,
      savedAt: Date.now(),
    }
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(payload))
  } catch {
    // Ignore storage failures.
  }
}

export function readInitialDjState(): PersistedDjState {
  if (typeof window === 'undefined') {
    return {
      playing: false,
      station: 'synthwave-fm',
      seed: 'radio-1',
      bars: 48,
      variableLength: true,
      track: 1,
      drift: true,
      volume: -2,
      engineMode: 'wasm',
      visualSync: 'audio',
      mutedParts: [],
      soloPart: null,
      lastSearch: '',
      savedAt: 0,
    }
  }

  const search = window.location.search
  const params = new URLSearchParams(search)
  const stored = readStoredSession()

  const rawStation = params.get('station')
  const rawSeed = params.get('seed')
  const rawBars = params.get('bars')
  const rawTrack = params.get('track')
  const rawDrift = params.get('drift')
  const rawAutoplay = params.get('autoplay')
  const rawMute = params.get('mute')
  const rawSolo = params.get('solo')

  const hasExplicitUrl =
    rawStation !== null ||
    rawSeed !== null ||
    rawBars !== null ||
    rawTrack !== null ||
    rawMute !== null ||
    rawSolo !== null

  // If the same tab reloaded (HMR, Vite full-reload, server restart, or browser
  // refresh) without the user manually changing the URL, restore the exact
  // latest DJ track & playback settings even if HMR fired before replaceState.
  const isSameUrlReload =
    stored !== undefined && (!hasExplicitUrl || search === stored.lastSearch)

  if (isSameUrlReload) {
    return {
      ...stored,
      playing:
        rawAutoplay === '1' || rawAutoplay === 'true' ? true : stored.playing,
    }
  }

  const station = isStationId(rawStation)
    ? rawStation
    : (stored?.station ?? 'synthwave-fm')
  const seed =
    rawSeed ?? stored?.seed ?? `radio-${Math.floor(Date.now() % 100_000)}`

  let variableLength: boolean
  let bars: number
  if (rawBars !== null) {
    if (rawBars.trim().toLowerCase() === 'auto') {
      variableLength = true
      bars = 48
    } else {
      variableLength = false
      bars = clampBars(Number(rawBars))
    }
  } else {
    variableLength = stored?.variableLength ?? true
    bars = stored?.bars ?? 48
  }

  const track =
    rawTrack !== null ? clampTrack(Number(rawTrack)) : (stored?.track ?? 1)
  const drift =
    rawDrift === '0' || rawDrift === 'false'
      ? false
      : rawDrift === '1' || rawDrift === 'true'
        ? true
        : (stored?.drift ?? true)

  const playing =
    rawAutoplay === '1' || rawAutoplay === 'true'
      ? true
      : (stored?.playing ?? false)

  const soloPart =
    rawSolo !== null
      ? parseSoloParam(rawSolo)
      : hasExplicitUrl
        ? null
        : (stored?.soloPart ?? null)
  const mutedParts =
    rawMute !== null
      ? parseMuteParam(rawMute)
      : hasExplicitUrl
        ? []
        : (stored?.mutedParts ?? [])

  return {
    playing,
    station,
    seed,
    bars,
    variableLength,
    track,
    drift,
    volume: stored?.volume ?? -2,
    engineMode: stored?.engineMode ?? 'wasm',
    visualSync: stored?.visualSync ?? 'audio',
    mutedParts,
    soloPart,
    lastSearch: search,
    savedAt: Date.now(),
  }
}

export interface SyncDjUrlOptions {
  readonly variableLength?: boolean | undefined
  readonly mutedParts?: readonly string[] | undefined
  readonly soloPart?: string | null | undefined
}

export function buildDjSearchParams(
  currentSearch: string,
  station: DjStationId,
  seed: string,
  track: number,
  bars: number,
  drift: boolean,
  options?: SyncDjUrlOptions
): URLSearchParams {
  const params = new URLSearchParams(currentSearch)
  params.set('station', station)
  params.set('seed', seed)
  params.set('track', String(track))
  params.set('bars', options?.variableLength ? 'auto' : String(bars))
  params.set('drift', drift ? '1' : '0')

  const normalizedMuted =
    options?.mutedParts !== undefined
      ? normalizeMutedParts(options.mutedParts)
      : []
  if (normalizedMuted.length > 0) {
    params.set('mute', normalizedMuted.join(','))
  } else {
    params.delete('mute')
  }

  const solo =
    options?.soloPart !== undefined ? parseSoloParam(options.soloPart) : null
  if (solo !== null) {
    params.set('solo', solo)
  } else {
    params.delete('solo')
  }

  return params
}

export function syncDjUrl(
  station: DjStationId,
  seed: string,
  track: number,
  bars: number,
  drift: boolean,
  options?: SyncDjUrlOptions
): void {
  if (typeof window === 'undefined') return
  const params = buildDjSearchParams(
    window.location.search,
    station,
    seed,
    track,
    bars,
    drift,
    options
  )
  const next = `${window.location.pathname}?${params.toString()}`
  try {
    window.history.replaceState(null, '', next)
  } catch {
    // Ignore history API restrictions.
  }
}
