import type { FormBlueprint, FormSectionSpec } from './forms.js'

/** Genre-native macro-form names for French Disco / House. */
export const DISCO_FORM_NAMES = [
  'disco-groove',
  'french-filter',
  'disco-anthem',
] as const

export type DiscoFormName = (typeof DISCO_FORM_NAMES)[number]

/** Reusable section builder for Disco / French House forms and variable-length scaling. */
export function makeDiscoSection(
  kind:
    | 'intro'
    | 'vamp'
    | 'verse'
    | 'pre-chorus'
    | 'breakdown'
    | 'build'
    | 'peak'
    | 'solo'
    | 'bridge'
    | 'outro',
  bars: number,
  name?: string,
  lift = false
): FormSectionSpec {
  switch (kind) {
    case 'intro':
      return {
        name: name ?? 'intro',
        role: 'intro',
        bars,
        harmonyRole: 'resolve',
        drums: 'calm',
        fill: 'intro',
        bass: 'intro-late',
        chords: 'intro',
        arp: 'intro',
        lead: 'none',
        moods: {
          energy: [0.52, 0.62],
          density: [0.5, 0.64],
          brightness: [0.46, 0.56],
          space: [0.64, 0.54],
          tensionDelta: 0,
          variation: 0.25,
        },
      }
    case 'vamp':
      return {
        name: name ?? 'vamp',
        role: 'vamp',
        bars,
        harmonyRole: 'resolve',
        drums: 'verse',
        fill: 'break',
        bass: 'verse',
        chords: 'verse',
        arp: 'verse',
        lead: 'a',
        moods: {
          energy: [0.64, 0.72],
          density: [0.68, 0.78],
          brightness: [0.56, 0.66],
          space: [0.54, 0.48],
          tensionDelta: 0.04,
          variation: 0.35,
        },
      }
    case 'verse':
      return {
        name: name ?? 'verse',
        role: 'verse',
        bars,
        harmonyRole: 'resolve',
        drums: 'verse',
        fill: 'break',
        bass: 'verse',
        chords: 'verse',
        arp: 'verse',
        lead: 'a',
        moods: {
          energy: [0.62, 0.7],
          density: [0.66, 0.76],
          brightness: [0.56, 0.64],
          space: [0.54, 0.48],
          tensionDelta: 0.05,
          variation: 0.35,
        },
      }
    case 'pre-chorus':
      return {
        name: name ?? 'pre-chorus',
        role: 'pre-chorus',
        bars,
        harmonyRole: 'tension',
        drums: 'core',
        fill: 'full',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'a',
        moods: {
          energy: [0.7, 0.8],
          density: [0.76, 0.86],
          brightness: [0.64, 0.74],
          space: [0.48, 0.42],
          tensionDelta: 0.14,
          variation: 0.42,
        },
      }
    case 'breakdown':
      return {
        name: name ?? 'breakdown',
        role: 'breakdown',
        bars,
        harmonyRole: 'slow',
        drums: 'calm',
        fill: 'break',
        bass: 'intro',
        chords: 'intro',
        arp: 'intro',
        lead: 'none',
        moods: {
          energy: [0.64, 0.58],
          density: [0.58, 0.52],
          brightness: [0.54, 0.48],
          space: [0.66, 0.76],
          tensionDelta: 0.06,
          variation: 0.25,
        },
      }
    case 'build':
      return {
        name: name ?? 'build',
        role: 'build',
        bars,
        harmonyRole: 'tension',
        drums: 'build',
        drumBreathBars: bars >= 8 ? 2 : 1,
        fill: 'full',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'none',
        moods: {
          energy: [0.64, 0.8],
          density: [0.68, 0.86],
          brightness: [0.56, 0.74],
          space: [0.62, 0.46],
          tensionDelta: 0.18,
          variation: 0.4,
        },
      }
    case 'peak':
      return {
        name: name ?? 'peak',
        role: 'peak',
        ...(lift ? { moment: 'final-chorus-lift' as const } : {}),
        bars,
        harmonyRole: 'period',
        drums: 'chorus',
        fill: 'full',
        bass: 'chorus',
        chords: 'chorus',
        arp: 'chorus',
        lead: lift ? 'ab' : 'b',
        moods: {
          energy: lift ? [0.84, 0.92] : [0.8, 0.88],
          density: [0.86, 0.94],
          brightness: [0.74, 0.84],
          space: [0.44, 0.38],
          tensionDelta: lift ? 0.16 : 0.1,
          variation: lift ? 0.52 : 0.45,
        },
      }
    case 'solo':
      return {
        name: name ?? 'solo',
        role: 'solo',
        bars,
        harmonyRole: 'period',
        drums: 'chorus',
        fill: 'full',
        bass: 'chorus',
        chords: 'core',
        arp: 'core',
        lead: 'b',
        moods: {
          energy: [0.82, 0.88],
          density: [0.82, 0.9],
          brightness: [0.74, 0.82],
          space: [0.48, 0.44],
          tensionDelta: 0.14,
          variation: 0.55,
        },
      }
    case 'bridge':
      return {
        name: name ?? 'bridge',
        role: 'bridge',
        keyShift: 2,
        bars,
        harmonyRole: 'tension',
        drums: 'core',
        fill: 'break',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'b',
        moods: {
          energy: [0.72, 0.82],
          density: [0.74, 0.84],
          brightness: [0.68, 0.78],
          space: [0.54, 0.48],
          tensionDelta: 0.16,
          variation: 0.48,
        },
      }
    case 'outro':
      return {
        name: name ?? 'outro',
        role: 'outro',
        bars,
        harmonyRole: 'resolve',
        drums: 'calm',
        fill: 'none',
        bass: 'intro',
        chords: 'intro',
        arp: 'intro-outro',
        lead: 'none',
        moods: {
          energy: [0.72, 0.44],
          density: [0.7, 0.42],
          brightness: [0.64, 0.42],
          space: [0.52, 0.76],
          tensionDelta: 0,
          variation: 0.2,
        },
      }
  }
}

/** Genre-native blueprints for Disco / French House. */
export const DISCO_FORMS: Record<DiscoFormName, FormBlueprint> = {
  'disco-groove': {
    name: 'disco-groove',
    description:
      'Classic 48-bar disco groove: intro, hypnotic vamp, breakdown, filter build, peak, and outro',
    phrase: 8,
    loop: 'vamp',
    sections: [
      makeDiscoSection('intro', 8),
      makeDiscoSection('vamp', 8),
      makeDiscoSection('breakdown', 8),
      makeDiscoSection('build', 8),
      makeDiscoSection('peak', 8, 'peak', true),
      makeDiscoSection('outro', 8),
    ],
  },
  'french-filter': {
    name: 'french-filter',
    description:
      'French House 48-bar filter journey: dual locked vamps into a sweeping build and peak',
    phrase: 8,
    loop: 'vamp-a',
    sections: [
      makeDiscoSection('intro', 8),
      makeDiscoSection('vamp', 8, 'vamp-a'),
      makeDiscoSection('vamp', 8, 'vamp-b'),
      makeDiscoSection('build', 8),
      makeDiscoSection('peak', 8, 'peak', true),
      makeDiscoSection('outro', 8),
    ],
  },
  'disco-anthem': {
    name: 'disco-anthem',
    description:
      'Vocal-style 48-bar disco anthem with pre-chorus lift, twin peaks, and lush breakdown',
    phrase: 8,
    loop: 'verse',
    sections: [
      makeDiscoSection('intro', 4),
      makeDiscoSection('verse', 8),
      makeDiscoSection('pre-chorus', 4),
      makeDiscoSection('peak', 8, 'peak-a', false),
      makeDiscoSection('breakdown', 8),
      makeDiscoSection('peak', 8, 'peak-b', true),
      makeDiscoSection('outro', 8),
    ],
  },
}
