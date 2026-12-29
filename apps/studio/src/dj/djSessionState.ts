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
            ? parsed.mutedParts.filter(
                (v): v is string => typeof v === 'string'
              )
            : [],
          soloPart:
            typeof parsed.soloPart === 'string' ? parsed.soloPart : null,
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

  const hasExplicitUrl =
    rawStation !== null ||
    rawSeed !== null ||
    rawBars !== null ||
    rawTrack !== null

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
  const bars =
    rawBars !== null ? clampBars(Number(rawBars)) : (stored?.bars ?? 48)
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

  return {
    playing,
    station,
    seed,
    bars,
    track,
    drift,
    volume: stored?.volume ?? -2,
    engineMode: stored?.engineMode ?? 'wasm',
    visualSync: stored?.visualSync ?? 'audio',
    mutedParts: stored?.mutedParts ?? [],
    soloPart: stored?.soloPart ?? null,
    lastSearch: search,
    savedAt: Date.now(),
  }
}

export function syncDjUrl(
  station: DjStationId,
  seed: string,
  track: number,
  bars: number,
  drift: boolean
): void {
  if (typeof window === 'undefined') return
  const params = new URLSearchParams(window.location.search)
  params.set('station', station)
  params.set('seed', seed)
  params.set('track', String(track))
  params.set('bars', String(bars))
  params.set('drift', drift ? '1' : '0')
  const next = `${window.location.pathname}?${params.toString()}`
  try {
    window.history.replaceState(null, '', next)
  } catch {
    // Ignore history API restrictions.
  }
}
