/**
 * Props interfaces for creative and utility effects
 */

import type { JSX } from '@solidjs/web'
import type {
  Decibels,
  Frequency,
  NormalRange,
  Time,
} from 'tone/build/esm/core/type/Units.js'
import type { EffectProps } from './props.js'

// Creative Sound Design Effects

export interface BitCrusherProps extends EffectProps {
  bits?: number
}

export interface PitchShiftProps extends EffectProps {
  pitch?: number
  windowSize?: number
  delayTime?: Time
  feedback?: NormalRange
}

export interface StereoWidenerProps extends EffectProps {
  width?: NormalRange
}

export interface FreeverbProps extends EffectProps {
  roomSize?: NormalRange
  dampening?: Frequency
}

// Utility Effects (no wet/dry - always on)

export interface LimiterProps {
  threshold?: Decibels
  children?: JSX.Element
}

export interface GateProps {
  threshold?: Decibels
  smoothing?: Time
  children?: JSX.Element
}

// Special: dual-input effect

export interface CrossFadeProps {
  /** 0 is only `a`, 1 is only `b`, and 0.5 is both. Default 0.5. */
  fade?: NormalRange
  a?: JSX.Element
  b?: JSX.Element
}
