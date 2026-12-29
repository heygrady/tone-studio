import { STYLE_BLUEPRINTS, type StyleBlueprint } from './blueprints.js'
import type { HumanizeOptions } from './compose/humanize.js'
import {
  STYLES,
  type StyleName,
  type StyleProfile,
} from './reinterpretSheet.js'

/** Single source of truth for every built-in musical style across packages. */
export interface StyleDescriptor {
  readonly name: StyleName
  readonly label: string
  readonly blueprint: StyleBlueprint
  readonly profile: StyleProfile
  /** Default groove humanization (timing jitter, velocity nuance, 16th swing). */
  readonly groove: Readonly<HumanizeOptions>
  /** Ascending micro-strum roll for chord attacks, in ms. */
  readonly strumMs: number
  /** Tempo-proportional snare/clap backbeat pocket ratio (fraction of a beat). */
  readonly backbeatRatio: number
}

const TIGHT_GROOVE: Readonly<HumanizeOptions> = {
  timing: 0.025,
  velocity: 0.06,
  swing: 0,
}

/** Exhaustive descriptor table keyed by `StyleName`. */
export const STYLE_DESCRIPTORS: Readonly<Record<StyleName, StyleDescriptor>> = {
  outrun: {
    name: 'outrun',
    label: 'Outrun',
    blueprint: STYLE_BLUEPRINTS.outrun,
    profile: STYLES.outrun,
    groove: TIGHT_GROOVE,
    strumMs: 0,
    backbeatRatio: 0,
  },
  nightdrive: {
    name: 'nightdrive',
    label: 'Night Drive',
    blueprint: STYLE_BLUEPRINTS.nightdrive,
    profile: STYLES.nightdrive,
    groove: { timing: 0.025, velocity: 0.06, swing: 0.06 },
    strumMs: 6,
    backbeatRatio: 0.011,
  },
  grid: {
    name: 'grid',
    label: 'Grid',
    blueprint: STYLE_BLUEPRINTS.grid,
    profile: STYLES.grid,
    groove: TIGHT_GROOVE,
    strumMs: 0,
    backbeatRatio: 0,
  },
  dreamwave: {
    name: 'dreamwave',
    label: 'Dreamwave',
    blueprint: STYLE_BLUEPRINTS.dreamwave,
    profile: STYLES.dreamwave,
    groove: { timing: 0.03, velocity: 0.07, swing: 0.08 },
    strumMs: 8,
    backbeatRatio: 0.011,
  },
  starlight: {
    name: 'starlight',
    label: 'Starlight',
    blueprint: STYLE_BLUEPRINTS.starlight,
    profile: STYLES.starlight,
    groove: { timing: 0.025, velocity: 0.06, swing: 0.05 },
    strumMs: 7,
    backbeatRatio: 0.011,
  },
  darksynth: {
    name: 'darksynth',
    label: 'Darksynth',
    blueprint: STYLE_BLUEPRINTS.darksynth,
    profile: STYLES.darksynth,
    groove: TIGHT_GROOVE,
    strumMs: 0,
    backbeatRatio: 0,
  },
  ambient: {
    name: 'ambient',
    label: 'Ambient',
    blueprint: STYLE_BLUEPRINTS.ambient,
    profile: STYLES.ambient,
    groove: { timing: 0.035, velocity: 0.08, swing: 0.04 },
    strumMs: 9,
    backbeatRatio: 0.011,
  },
  disco: {
    name: 'disco',
    label: 'French Disco',
    blueprint: STYLE_BLUEPRINTS.disco,
    profile: STYLES.disco,
    groove: { timing: 0.02, velocity: 0.06, swing: 0.1 },
    strumMs: 5,
    backbeatRatio: 0.008,
  },
  'space-prog': {
    name: 'space-prog',
    label: 'Space Prog',
    blueprint: STYLE_BLUEPRINTS['space-prog'],
    profile: STYLES['space-prog'],
    groove: { timing: 0.03, velocity: 0.07, swing: 0.05 },
    strumMs: 10,
    backbeatRatio: 0.014,
  },
}
