import type { FormBlueprint, FormSectionSpec } from './forms.js'

/** Genre-native macro-form names for Pink Floyd / Space Prog. */
export const PROG_FORM_NAMES = [
  'prog-suite',
  'floyd-ballad',
  'space-odyssey',
] as const

export type ProgFormName = (typeof PROG_FORM_NAMES)[number]

/** Reusable section builder for Space-Prog forms and variable-length scaling. */
export function makeProgSection(
  kind:
    | 'overture'
    | 'intro'
    | 'verse'
    | 'vamp'
    | 'breakdown'
    | 'build'
    | 'peak'
    | 'bridge-dorian'
    | 'bridge-rel'
    | 'bridge-lydian'
    | 'solo'
    | 'reprise'
    | 'coda',
  bars: number,
  name?: string
): FormSectionSpec {
  switch (kind) {
    case 'overture':
      return {
        name: name ?? 'overture',
        role: 'overture',
        bars,
        harmonyRole: 'slow',
        drums: 'none',
        fill: 'none',
        bass: 'intro-late',
        chords: 'intro',
        arp: 'intro',
        lead: 'none',
        moods: {
          energy: [0.24, 0.4],
          density: [0.26, 0.42],
          brightness: [0.3, 0.44],
          space: [0.94, 0.84],
          tensionDelta: 0,
          variation: 0.2,
        },
      }
    case 'intro':
      return {
        name: name ?? 'intro',
        role: 'intro',
        bars,
        harmonyRole: 'slow',
        drums: 'none',
        fill: 'intro',
        bass: 'intro-late',
        chords: 'intro',
        arp: 'intro',
        lead: 'none',
        moods: {
          energy: [0.28, 0.44],
          density: [0.3, 0.46],
          brightness: [0.34, 0.46],
          space: [0.9, 0.8],
          tensionDelta: 0.02,
          variation: 0.2,
        },
      }
    case 'verse':
      return {
        name: name ?? 'verse',
        role: 'verse',
        bars,
        harmonyRole: 'resolve',
        drums: 'calm',
        fill: 'break',
        bass: 'verse',
        chords: 'verse',
        arp: 'intro',
        lead: 'a',
        moods: {
          energy: [0.44, 0.56],
          density: [0.46, 0.6],
          brightness: [0.44, 0.54],
          space: [0.8, 0.72],
          tensionDelta: 0.06,
          variation: 0.32,
        },
      }
    case 'vamp':
      return {
        name: name ?? 'vamp',
        role: 'vamp',
        bars,
        harmonyRole: 'slow',
        drums: 'verse',
        fill: 'break',
        bass: 'verse',
        chords: 'verse',
        arp: 'verse',
        lead: 'a',
        moods: {
          energy: [0.42, 0.54],
          density: [0.48, 0.6],
          brightness: [0.42, 0.52],
          space: [0.82, 0.72],
          tensionDelta: 0.04,
          variation: 0.3,
        },
      }
    case 'breakdown':
      return {
        name: name ?? 'breakdown',
        role: 'breakdown',
        bars,
        harmonyRole: 'slow',
        drums: 'none',
        fill: 'none',
        bass: 'intro',
        chords: 'intro',
        arp: 'intro',
        lead: 'none',
        moods: {
          energy: [0.46, 0.4],
          density: [0.44, 0.36],
          brightness: [0.44, 0.38],
          space: [0.86, 0.94],
          tensionDelta: 0.04,
          variation: 0.22,
        },
      }
    case 'build':
      return {
        name: name ?? 'build',
        role: 'build',
        bars,
        harmonyRole: 'tension',
        drums: 'core',
        fill: 'full',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'none',
        moods: {
          energy: [0.48, 0.68],
          density: [0.5, 0.72],
          brightness: [0.46, 0.64],
          space: [0.82, 0.68],
          tensionDelta: 0.16,
          variation: 0.38,
        },
      }
    case 'peak':
      return {
        name: name ?? 'peak',
        role: 'peak',
        bars,
        harmonyRole: 'period',
        drums: 'core',
        fill: 'full',
        bass: 'core',
        chords: 'chorus',
        arp: 'core',
        lead: 'ab',
        moods: {
          energy: [0.64, 0.76],
          density: [0.68, 0.78],
          brightness: [0.6, 0.7],
          space: [0.7, 0.64],
          tensionDelta: 0.12,
          variation: 0.42,
        },
      }
    case 'bridge-dorian':
      return {
        name: name ?? 'bridge',
        role: 'bridge',
        modeShift: 'dorian',
        bars,
        harmonyRole: 'tension',
        drums: 'calm',
        fill: 'break',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'b',
        moods: {
          energy: [0.56, 0.68],
          density: [0.58, 0.7],
          brightness: [0.54, 0.64],
          space: [0.76, 0.68],
          tensionDelta: 0.14,
          variation: 0.44,
        },
      }
    case 'bridge-rel':
      return {
        name: name ?? 'bridge',
        role: 'bridge',
        keyShift: 3,
        modeShift: 'major',
        bars,
        harmonyRole: 'resolve',
        drums: 'calm',
        fill: 'break',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'b',
        moods: {
          energy: [0.58, 0.7],
          density: [0.6, 0.72],
          brightness: [0.58, 0.7],
          space: [0.74, 0.66],
          tensionDelta: 0.12,
          variation: 0.45,
        },
      }
    case 'bridge-lydian':
      return {
        name: name ?? 'bridge',
        role: 'bridge',
        modeShift: 'lydian',
        bars,
        harmonyRole: 'slow',
        drums: 'calm',
        fill: 'break',
        bass: 'core',
        chords: 'core',
        arp: 'core',
        lead: 'b',
        moods: {
          energy: [0.56, 0.68],
          density: [0.56, 0.68],
          brightness: [0.6, 0.72],
          space: [0.8, 0.72],
          tensionDelta: 0.1,
          variation: 0.44,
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
        chords: 'chorus',
        arp: 'core',
        lead: 'b',
        moods: {
          energy: [0.68, 0.84],
          density: [0.7, 0.84],
          brightness: [0.64, 0.78],
          space: [0.72, 0.64],
          tensionDelta: 0.16,
          variation: 0.56,
        },
      }
    case 'reprise':
      return {
        name: name ?? 'reprise',
        role: 'reprise',
        bars,
        harmonyRole: 'period',
        drums: 'core',
        fill: 'break',
        bass: 'core',
        chords: 'chorus',
        arp: 'core',
        lead: 'ab',
        moods: {
          energy: [0.74, 0.64],
          density: [0.74, 0.62],
          brightness: [0.68, 0.58],
          space: [0.74, 0.82],
          tensionDelta: 0.08,
          variation: 0.4,
        },
      }
    case 'coda':
      return {
        name: name ?? 'coda',
        role: 'coda',
        bars,
        harmonyRole: 'slow',
        drums: 'none',
        fill: 'none',
        bass: 'intro',
        chords: 'intro',
        arp: 'intro-outro',
        lead: 'none',
        moods: {
          energy: [0.56, 0.24],
          density: [0.52, 0.24],
          brightness: [0.52, 0.28],
          space: [0.84, 0.98],
          tensionDelta: 0,
          variation: 0.18,
        },
      }
  }
}

/** Genre-native blueprints for Pink Floyd / Space Prog. */
export const PROG_FORMS: Record<ProgFormName, FormBlueprint> = {
  'prog-suite': {
    name: 'prog-suite',
    description:
      '56-bar space-prog suite: atmospheric overture, verse, dorian bridge, extended solo, reprise, and coda',
    phrase: 8,
    loop: 'verse',
    sections: [
      makeProgSection('overture', 8),
      makeProgSection('verse', 8),
      makeProgSection('bridge-dorian', 8),
      makeProgSection('solo', 16),
      makeProgSection('reprise', 8),
      makeProgSection('coda', 8),
    ],
  },
  'floyd-ballad': {
    name: 'floyd-ballad',
    description:
      '48-bar soaring Floydian ballad from slow intro and verse through expressive solo, reprise, and coda',
    phrase: 8,
    loop: 'verse',
    sections: [
      makeProgSection('intro', 8),
      makeProgSection('verse', 8),
      makeProgSection('peak', 8),
      makeProgSection('solo', 8),
      makeProgSection('reprise', 8),
      makeProgSection('coda', 8),
    ],
  },
  'space-odyssey': {
    name: 'space-odyssey',
    description:
      '48-bar cosmic odyssey: overture, hypnotic vamp, deep space breakdown, build, solo, and reprise',
    phrase: 8,
    loop: 'vamp',
    sections: [
      makeProgSection('overture', 8),
      makeProgSection('vamp', 8),
      makeProgSection('breakdown', 8),
      makeProgSection('build', 8),
      makeProgSection('solo', 8),
      makeProgSection('reprise', 8),
    ],
  },
}
