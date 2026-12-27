import {
  FORM_NAMES,
  type FormName,
  MOODS,
  type Moods,
  STYLE_NAMES,
  type StyleName,
} from '@heygrady/tone-song'

export type RigId = 'nightdrive' | 'tron' | 'grid' | 'dreamwave' | 'outrun'
export type SwitchMode = 'phrase' | 'instant'
export const STEM_PARTS = ['drums', 'bass', 'chords', 'arp', 'lead'] as const
export type StemPart = (typeof STEM_PARTS)[number]

export interface AuditionUrlState {
  sheet: string
  style: StyleName
  rig: RigId
  seed: number
  form: FormName | undefined
  dna: boolean
  glide: number
  switchMode: SwitchMode
  gen: boolean
  vol: number
  mute: readonly StemPart[]
  solo: readonly StemPart[]
  moods: Partial<Moods>
}

export const DEFAULT_URL_STATE: AuditionUrlState = {
  sheet: 'nightdrive-1',
  style: 'nightdrive',
  rig: 'nightdrive',
  seed: 42,
  form: undefined,
  dna: true,
  glide: 4,
  switchMode: 'phrase',
  gen: false,
  vol: 0,
  mute: [],
  solo: [],
  moods: {},
}

const VALID_RIGS = new Set<string>([
  'nightdrive',
  'tron',
  'grid',
  'dreamwave',
  'outrun',
])
const VALID_STYLES = new Set<string>(STYLE_NAMES)
const VALID_FORMS = new Set<string>(FORM_NAMES)
const VALID_STEMS = new Set<string>(STEM_PARTS)
const VALID_GLIDES = new Set([0, 2, 4, 8])

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value))

function parseStemList(raw: string | null): StemPart[] {
  if (!raw) return []
  const seen = new Set<StemPart>()
  for (const token of raw.split(',')) {
    const trimmed = token.trim()
    if (VALID_STEMS.has(trimmed)) seen.add(trimmed as StemPart)
  }
  return [...seen]
}

/** Parse shareable studio audition state from `window.location.search`. */
export function parseUrlState(search: string): AuditionUrlState {
  const params = new URLSearchParams(search)
  const rawSheet = params.get('sheet')?.trim()
  const rawStyle = params.get('style')
  const rawRig = params.get('rig')
  const rawSeed = params.get('seed')
  const rawForm = params.get('form')
  const rawDna = params.get('dna')
  const rawGlide = params.get('glide')
  const rawSwitch = params.get('switch')
  const rawGen = params.get('gen')
  const rawVol = params.get('vol')

  const parsedSeed = rawSeed === null ? NaN : Number(rawSeed)
  const parsedGlide = rawGlide === null ? NaN : Number(rawGlide)
  const parsedVol = rawVol === null ? NaN : Number(rawVol)

  const moods: Partial<Moods> = {}
  for (const mood of MOODS) {
    const raw = params.get(mood)
    if (raw === null) continue
    const num = Number(raw)
    if (Number.isFinite(num)) moods[mood] = clamp(num, 0, 1)
  }

  return {
    sheet: rawSheet && rawSheet.length > 0 ? rawSheet : DEFAULT_URL_STATE.sheet,
    style:
      rawStyle !== null && VALID_STYLES.has(rawStyle)
        ? (rawStyle as StyleName)
        : DEFAULT_URL_STATE.style,
    rig:
      rawRig !== null && VALID_RIGS.has(rawRig)
        ? (rawRig as RigId)
        : DEFAULT_URL_STATE.rig,
    seed:
      Number.isInteger(parsedSeed) && parsedSeed >= 0
        ? parsedSeed
        : DEFAULT_URL_STATE.seed,
    form:
      rawForm !== null && VALID_FORMS.has(rawForm)
        ? (rawForm as FormName)
        : undefined,
    dna:
      rawDna === '0' || rawDna === 'false'
        ? false
        : rawDna === '1' || rawDna === 'true'
          ? true
          : DEFAULT_URL_STATE.dna,
    glide: VALID_GLIDES.has(parsedGlide)
      ? parsedGlide
      : DEFAULT_URL_STATE.glide,
    switchMode:
      rawSwitch === 'instant' || rawSwitch === 'phrase'
        ? rawSwitch
        : DEFAULT_URL_STATE.switchMode,
    gen: rawGen === '1' || rawGen === 'true',
    vol: Number.isFinite(parsedVol)
      ? clamp(Math.round(parsedVol), -24, 2)
      : DEFAULT_URL_STATE.vol,
    mute: parseStemList(params.get('mute')),
    solo: parseStemList(params.get('solo')),
    moods,
  }
}

/** Serialize studio audition state to a clean query string (omitting defaults). */
export function formatUrlState(state: AuditionUrlState): string {
  const params = new URLSearchParams()
  if (state.gen) {
    params.set('gen', '1')
  } else if (state.sheet !== DEFAULT_URL_STATE.sheet) {
    params.set('sheet', state.sheet)
  }
  if (state.style !== DEFAULT_URL_STATE.style) params.set('style', state.style)
  if (state.rig !== DEFAULT_URL_STATE.rig) params.set('rig', state.rig)
  if (state.seed !== DEFAULT_URL_STATE.seed) {
    params.set('seed', String(state.seed))
  }
  if (state.form !== undefined) params.set('form', state.form)
  if (state.dna !== DEFAULT_URL_STATE.dna) {
    params.set('dna', state.dna ? '1' : '0')
  }
  if (state.glide !== DEFAULT_URL_STATE.glide) {
    params.set('glide', String(state.glide))
  }
  if (state.switchMode !== DEFAULT_URL_STATE.switchMode) {
    params.set('switch', state.switchMode)
  }
  if (state.vol !== DEFAULT_URL_STATE.vol) params.set('vol', String(state.vol))
  if (state.mute.length > 0) params.set('mute', state.mute.join(','))
  if (state.solo.length > 0) params.set('solo', state.solo.join(','))
  for (const mood of MOODS) {
    const val = state.moods[mood]
    if (val !== undefined) params.set(mood, val.toFixed(2))
  }
  const query = params.toString()
  return query.length > 0 ? `?${query}` : ''
}
