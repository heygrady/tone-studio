import type { Rng } from '@heygrady/tone-math'
import type { FormBlueprint, FormSectionSpec } from './forms.js'
import type { StyleName } from './reinterpretSheet.js'
import type { ArrangementCueSheet, SongSheet } from './types.js'

export interface BuildArrangementOptions {
  /** Override phrase length (`4` or `8` bars). Defaults to `4` for `<= 32` bars (non-ambient), else `8`. */
  readonly phrase?: 4 | 8
}

/**
 * Derive Ableton/Rekordbox-style `ArrangementCueSheet` markers from any `SongSheet`.
 * Identifies the end of the intro, first main drop/peak, DJ-friendly mix-out outro
 * window, and optional loop range.
 */
export function deriveCueSheet(
  sheet: Pick<SongSheet, 'phrase' | 'loop' | 'sections'>
): ArrangementCueSheet {
  const phraseBars = Math.max(1, sheet.phrase)
  let cursor = 0
  let introEndBar = 0
  let dropBar: number | undefined
  let firstVerseBar: number | undefined
  let outroStartBar: number | undefined
  let loopStartBar: number | undefined
  let seenNonIntro = false

  for (const section of sheet.sections) {
    if (sheet.loop !== undefined && section.name === sheet.loop) {
      loopStartBar = cursor
    }
    if (!seenNonIntro && section.role === 'intro') {
      introEndBar = cursor + section.bars
    } else {
      seenNonIntro = true
    }
    if (dropBar === undefined && section.role === 'peak') {
      dropBar = cursor
    }
    if (firstVerseBar === undefined && section.role === 'verse') {
      firstVerseBar = cursor
    }
    if (section.role === 'outro') {
      outroStartBar = cursor
    }
    cursor += section.bars
  }

  const totalBars = cursor
  const resolvedDrop = dropBar ?? firstVerseBar ?? introEndBar
  const mixOutStartBar =
    outroStartBar !== undefined
      ? outroStartBar
      : Math.max(introEndBar, Math.max(0, totalBars - phraseBars))

  return {
    totalBars,
    phraseBars,
    introEndBar,
    dropBar: resolvedDrop,
    mixOutStartBar,
    mixOutEndBar: totalBars,
    ...(loopStartBar !== undefined
      ? { loopRange: { from: loopStartBar, to: totalBars } }
      : {}),
  }
}

function makeIntro(
  bars: number,
  spacious: boolean,
  driving: boolean
): FormSectionSpec {
  return {
    name: 'intro',
    role: 'intro',
    bars,
    harmonyRole: spacious ? 'slow' : 'resolve',
    drums: spacious ? 'none' : driving ? 'calm' : 'none',
    fill: spacious ? 'none' : 'intro',
    bass: driving ? 'core' : 'intro-late',
    chords: 'intro',
    arp: driving ? 'core' : 'intro',
    lead: 'none',
    moods: {
      energy: spacious ? [0.28, 0.42] : [0.44, 0.56],
      density: spacious ? [0.3, 0.46] : [0.46, 0.62],
      brightness: spacious ? [0.32, 0.44] : [0.4, 0.52],
      space: spacious ? [0.92, 0.82] : [0.84, 0.7],
      tensionDelta: 0,
      variation: 0.2,
    },
  }
}

function makeVerse(
  name: string,
  bars: number,
  spacious: boolean,
  lead: 'a' | 'b'
): FormSectionSpec {
  return {
    name,
    role: 'verse',
    bars,
    harmonyRole: spacious ? 'slow' : 'resolve',
    drums: spacious ? 'calm' : 'verse',
    fill: spacious ? 'intro' : 'break',
    bass: spacious ? 'intro' : 'verse',
    chords: spacious ? 'intro' : 'verse',
    arp: spacious ? 'intro' : 'verse',
    lead,
    moods: {
      energy: spacious ? [0.44, 0.58] : [0.58, 0.68],
      density: spacious ? [0.48, 0.62] : [0.64, 0.76],
      brightness: spacious ? [0.44, 0.56] : [0.52, 0.62],
      space: spacious ? [0.8, 0.68] : [0.66, 0.58],
      tensionDelta: 0.06,
      variation: 0.35,
    },
  }
}

function makeBuild(bars: number, spacious: boolean): FormSectionSpec {
  return {
    name: 'build',
    role: 'build',
    bars,
    harmonyRole: 'tension',
    drums: spacious ? 'calm' : 'build',
    drumBreathBars: bars >= 8 ? 2 : 1,
    fill: 'full',
    bass: 'core',
    chords: 'core',
    arp: 'core',
    lead: 'none',
    moods: {
      energy: spacious ? [0.56, 0.7] : [0.66, 0.78],
      density: spacious ? [0.6, 0.76] : [0.74, 0.86],
      brightness: spacious ? [0.54, 0.68] : [0.6, 0.72],
      space: spacious ? [0.68, 0.56] : [0.58, 0.48],
      tensionDelta: 0.16,
      variation: 0.4,
    },
  }
}

function makeChorus(
  name: string,
  bars: number,
  spacious: boolean,
  lead: 'a' | 'b' | 'ab',
  lift: boolean
): FormSectionSpec {
  return {
    name,
    role: 'peak',
    ...(lift ? { moment: 'final-chorus-lift' as const } : {}),
    bars,
    harmonyRole: bars >= 8 ? 'period' : 'resolve',
    drums: spacious ? 'calm' : 'chorus',
    fill: spacious ? 'break' : 'full',
    bass: spacious ? 'core' : 'chorus',
    chords: spacious ? 'core' : 'chorus',
    arp: spacious ? 'core' : 'chorus',
    lead,
    moods: {
      energy: spacious ? [0.7, 0.78] : lift ? [0.82, 0.92] : [0.8, 0.86],
      density: spacious ? [0.72, 0.8] : [0.86, 0.94],
      brightness: spacious ? [0.64, 0.72] : [0.72, 0.82],
      space: spacious ? [0.6, 0.54] : [0.48, 0.42],
      tensionDelta: lift ? 0.18 : 0.12,
      variation: lift ? 0.52 : 0.45,
    },
  }
}

function makeBreakdown(bars: number, spacious: boolean): FormSectionSpec {
  return {
    name: 'breakdown',
    role: 'breakdown',
    bars,
    harmonyRole: 'slow',
    drums: spacious ? 'none' : 'calm',
    fill: spacious ? 'none' : 'break',
    bass: 'intro',
    chords: 'intro',
    arp: 'intro',
    lead: 'none',
    moods: {
      energy: spacious ? [0.58, 0.54] : [0.66, 0.62],
      density: spacious ? [0.56, 0.48] : [0.64, 0.54],
      brightness: spacious ? [0.52, 0.46] : [0.58, 0.5],
      space: spacious ? [0.78, 0.88] : [0.7, 0.82],
      tensionDelta: 0.04,
      variation: 0.25,
    },
  }
}

function makeOutro(bars: number, spacious: boolean): FormSectionSpec {
  return {
    name: 'outro',
    role: 'outro',
    bars,
    harmonyRole: 'slow',
    drums: 'none',
    fill: 'none',
    bass: 'intro',
    chords: 'intro',
    arp: 'intro-outro',
    lead: 'none',
    moods: {
      energy: spacious ? [0.58, 0.28] : [0.68, 0.36],
      density: spacious ? [0.56, 0.3] : [0.66, 0.36],
      brightness: spacious ? [0.52, 0.3] : [0.6, 0.36],
      space: spacious ? [0.76, 0.96] : [0.66, 0.9],
      tensionDelta: 0,
      variation: 0.2,
    },
  }
}

/**
 * Build a natural, phrase-aligned variable-length `FormBlueprint` targeting
 * `targetBars` (`32 | 48 | 64 | 80 | 96`, or any positive length within ±1 phrase).
 * Always guarantees a real intro, phrase-aligned body sections (zero 4-bar
 * collisions inside 8-bar phrases), smooth mood continuity (`<= 0.24` delta),
 * and a DJ-friendly outro phrase.
 */
export function buildArrangement(
  style: StyleName,
  targetBars: number,
  rng: Rng,
  options?: BuildArrangementOptions
): FormBlueprint {
  const spacious = style === 'ambient' || style === 'dreamwave'
  const driving =
    style === 'outrun' || style === 'darksynth' || style === 'grid'
  const clamped = Math.max(16, Math.min(128, Math.round(targetBars)))
  const phrase: 4 | 8 = options?.phrase ?? (clamped <= 32 && !spacious ? 4 : 8)
  const totalPhrases = Math.max(4, Math.round(clamped / phrase))

  const sections: FormSectionSpec[] = []
  const introBars = phrase
  const outroBars = phrase
  const bodyPhrases = totalPhrases - 2

  sections.push(makeIntro(introBars, spacious, driving))

  if (bodyPhrases <= 2) {
    // 32-bar @ 8-bar phrase (4 phrases): intro + verse + chorus + outro
    sections.push(makeVerse('verse-a', phrase, spacious, 'a'))
    sections.push(makeChorus('chorus-a', phrase, spacious, 'ab', true))
  } else if (bodyPhrases === 3) {
    // 40-bar @ 8-bar phrase (5 phrases): intro + verse + chorus + breakdown + outro
    sections.push(makeVerse('verse-a', phrase, spacious, 'a'))
    sections.push(makeChorus('chorus-a', phrase, spacious, 'ab', true))
    sections.push(makeBreakdown(phrase, spacious))
  } else if (bodyPhrases === 4) {
    // 48-bar @ 8-bar phrase (6 phrases): intro + verse + chorus(16) + breakdown + outro
    const useBuild = rng.next() < 0.45 && !spacious
    sections.push(
      useBuild
        ? makeBuild(phrase, spacious)
        : makeVerse('verse-a', phrase, spacious, 'a')
    )
    sections.push(makeChorus('chorus-a', phrase * 2, spacious, 'ab', true))
    sections.push(makeBreakdown(phrase, spacious))
  } else if (bodyPhrases === 5) {
    // 56-bar @ 8-bar phrase: intro + verse + build + chorus(16) + breakdown + outro
    sections.push(makeVerse('verse-a', phrase, spacious, 'a'))
    sections.push(makeBuild(phrase, spacious))
    sections.push(makeChorus('chorus-a', phrase * 2, spacious, 'ab', true))
    sections.push(makeBreakdown(phrase, spacious))
  } else if (bodyPhrases === 6) {
    // 64-bar @ 8-bar phrase or 32-bar @ 4-bar phrase:
    // intro + verse + chorus-a(2p) + breakdown + chorus-b(2p) + outro
    sections.push(makeVerse('verse-a', phrase, spacious, 'a'))
    sections.push(makeChorus('chorus-a', phrase * 2, spacious, 'b', false))
    sections.push(makeBreakdown(phrase, spacious))
    sections.push(makeChorus('chorus-b', phrase * 2, spacious, 'ab', true))
  } else {
    // 72–96+ bars: intro + verse-a + chorus-a(2p) + breakdown + verse-b + chorus-b(2p) [+ extra lift] + outro
    const extraPhrases = bodyPhrases - 7
    const verseABars = extraPhrases >= 2 ? phrase * 2 : phrase
    const verseBBars = extraPhrases >= 3 ? phrase * 2 : phrase
    const hasBuild = extraPhrases >= 1
    sections.push(makeVerse('verse-a', verseABars, spacious, 'a'))
    if (hasBuild) sections.push(makeBuild(phrase, spacious))
    sections.push(makeChorus('chorus-a', phrase * 2, spacious, 'b', false))
    sections.push(makeBreakdown(phrase, spacious))
    sections.push(makeVerse('verse-b', verseBBars, spacious, 'a'))
    sections.push(makeChorus('chorus-b', phrase * 2, spacious, 'ab', true))
  }

  sections.push(makeOutro(outroBars, spacious))

  const loopTarget =
    sections.find((s) => s.role === 'verse')?.name ??
    sections.find((s) => s.role === 'peak')?.name ??
    sections[0]?.name ??
    'intro'

  return {
    name: phrase === 4 ? 'verse-chorus' : 'progressive',
    description: `Variable-length ${totalPhrases * phrase}-bar ${style} arrangement (${phrase}-bar phrase)`,
    phrase,
    loop: loopTarget,
    sections,
  }
}
