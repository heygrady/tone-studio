import type { Part } from '@heygrady/tone-midi'
import type { ChannelInsert } from '@heygrady/tone-session'

/**
 * Exact DSP execution order in `packages/tone-session/src/RigConsole.tsx` `ChannelFxRack`:
 * `Instrument → AutoWah → Overdrive/Distortion → Phaser → Chorus → Rotary → Tremolo → TapeDelay → LPF → HPF → ConsoleEq`.
 */
export const INSERT_SIGNAL_ORDER = [
  'autowah',
  'overdrive',
  'distortion',
  'phaser',
  'chorus',
  'rotary',
  'tremolo',
  'tapedelay',
  'lowpass',
  'highpass',
] as const

const ORDER_INDEX = new Map<string, number>(
  INSERT_SIGNAL_ORDER.map((type, idx) => [type, idx])
)

export type PedalFamily =
  | 'autowah'
  | 'overdrive-ts'
  | 'overdrive-muff'
  | 'phaser'
  | 'chorus'
  | 'rotary'
  | 'tremolo'
  | 'tapedelay'
  | 'filter'

export interface PedalDescriptor {
  readonly name: string
  readonly param: string
  readonly family: PedalFamily
  readonly color: string
  readonly title: string
}

/** Stably sort channel inserts into their exact `ChannelFxRack` DSP signal order. */
export function orderInserts(
  inserts: readonly ChannelInsert[]
): readonly ChannelInsert[] {
  if (inserts.length <= 1) return [...inserts]
  return inserts
    .map((insert, index) => ({
      insert,
      index,
      rank: ORDER_INDEX.get(insert.type) ?? INSERT_SIGNAL_ORDER.length,
    }))
    .toSorted((a, b) => a.rank - b.rank || a.index - b.index)
    .map((entry) => entry.insert)
}

function formatHz(hz: number): string {
  return hz >= 1000 ? `${(hz / 1000).toFixed(1)}k` : `${Math.round(hz)}Hz`
}

/** Format a `ChannelInsert` into restrained studio stompbox display metadata. */
export function describePedal(insert: ChannelInsert): PedalDescriptor {
  switch (insert.type) {
    case 'autowah': {
      const pct = `${Math.round(insert.wet * 100)}%`
      return {
        name: 'AUTOWAH',
        param: pct,
        family: 'autowah',
        color: '#2dd4bf',
        title: `AutoWah (${insert.mode ?? 'lowpass'}) · wet ${pct} · Q ${(insert.Q ?? 3.2).toFixed(1)}`,
      }
    }
    case 'overdrive': {
      const pct = `${Math.round(insert.drive * 100)}%`
      const isMuff = insert.mode === 'muff'
      return {
        name: isMuff ? 'MUFF' : 'TS DRIVE',
        param: pct,
        family: isMuff ? 'overdrive-muff' : 'overdrive-ts',
        color: isMuff ? '#f59e0b' : '#34d399',
        title: `${isMuff ? 'Big Muff Fuzz' : 'Tube Screamer Overdrive'} · drive ${pct} · wet ${Math.round(insert.wet * 100)}%`,
      }
    }
    case 'distortion': {
      const pct = `${Math.round(insert.distortion * 100)}%`
      return {
        name: 'DRIVE',
        param: pct,
        family: 'overdrive-muff',
        color: '#f59e0b',
        title: `Drive · distortion ${pct} · wet ${Math.round(insert.wet * 100)}%`,
      }
    }
    case 'phaser': {
      const pct = `${Math.round(insert.wet * 100)}%`
      return {
        name: 'PHASER',
        param: pct,
        family: 'phaser',
        color: '#fb923c',
        title: `Phaser · ${insert.frequency.toFixed(2)}Hz · wet ${pct}`,
      }
    }
    case 'chorus': {
      const pct = `${Math.round(insert.wet * 100)}%`
      return {
        name: 'CHORUS',
        param: pct,
        family: 'chorus',
        color: '#60a5fa',
        title: `Chorus · ${insert.frequency.toFixed(2)}Hz · wet ${pct}`,
      }
    }
    case 'rotary': {
      return {
        name: 'ROTARY',
        param: insert.speed,
        family: 'rotary',
        color: '#a78bfa',
        title: `Leslie Rotary · ${insert.speed} · wet ${Math.round(insert.wet * 100)}%`,
      }
    }
    case 'tremolo': {
      const rate = `${insert.frequency.toFixed(1)}Hz`
      return {
        name: 'TREMOLO',
        param: rate,
        family: 'tremolo',
        color: '#f472b6',
        title: `Tremolo · ${rate} · ${insert.stereo ? 'stereo' : 'mono'} · wet ${Math.round(insert.wet * 100)}%`,
      }
    }
    case 'tapedelay': {
      return {
        name: 'TAPE',
        param: insert.subdivision,
        family: 'tapedelay',
        color: '#38bdf8',
        title: `Tape Delay · ${insert.subdivision} · fb ${Math.round(insert.feedback * 100)}% · wet ${Math.round(insert.wet * 100)}%`,
      }
    }
    case 'lowpass': {
      const freq = formatHz(insert.frequency)
      return {
        name: 'LPF',
        param: freq,
        family: 'filter',
        color: '#94a3b8',
        title: `Low-Pass Filter · ${freq}`,
      }
    }
    case 'highpass': {
      const freq = formatHz(insert.frequency)
      return {
        name: 'HPF',
        param: freq,
        family: 'filter',
        color: '#94a3b8',
        title: `High-Pass Filter · ${freq}`,
      }
    }
  }
}

/** Source jack label for the left end of a DAW pedalboard rail. */
export function sourceJackLabel(role: Part): string {
  if (role === 'drums') return 'DRUMS'
  if (role === 'effects') return 'FX'
  return 'SYNTH'
}
