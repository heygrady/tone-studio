import { DRUM_NOTES } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import {
  assembleSong,
  buildPreDropRoll,
  FORMS,
  startSong,
} from '../src/index.js'
import * as outrun from '../src/outrun.js'

describe('drums composition upgrades', () => {
  it('uses distinct drum tiers across verse, build, and chorus sections', () => {
    const form = FORMS['pre-chorus-drop']
    expect(form.sections.find((s) => s.name === 'verse')?.drums).toBe('verse')
    expect(form.sections.find((s) => s.name === 'pre-chorus')?.drums).toBe(
      'build'
    )
    expect(form.sections.find((s) => s.name === 'chorus-a')?.drums).toBe(
      'chorus'
    )

    const sheet = assembleSong(
      outrun.library,
      { style: 'outrun', form: 'pre-chorus-drop' },
      'drum-tiers-1'
    )
    const verseDrums = sheet.sections.find((s) => s.name === 'verse')?.layers
      .drums?.patterns
    const chorusDrums = sheet.sections.find((s) => s.name === 'chorus-a')
      ?.layers.drums?.patterns
    expect(verseDrums?.length).toBeGreaterThan(0)
    expect(chorusDrums?.length).toBeGreaterThan(0)
    expect(chorusDrums).not.toEqual(verseDrums)

    // Expanded per-song fill pool gives more variety than the old 3-fill cap.
    const chorusFills = sheet.sections.find((s) => s.name === 'chorus-a')
      ?.layers.fill?.patterns
    expect(chorusFills?.length).toBeGreaterThanOrEqual(4)
  })

  it('builds an accelerating rising-velocity pre-drop snare/tom roll', () => {
    const roll = buildPreDropRoll(3)
    expect(roll.length).toBe(12)
    expect(roll[0]?.step).toBe(48)
    expect(roll.at(-1)?.step).toBe(63)
    for (let i = 1; i < roll.length; i++) {
      expect(roll[i]?.loudness ?? 0).toBeGreaterThan(roll[i - 1]?.loudness ?? 0)
    }
    expect(roll[0]?.note).toBe(DRUM_NOTES.snare)
    expect(roll.at(-1)?.note).toBe(DRUM_NOTES.tomlo)
  })

  it('guarantees a bar-1 crash landing when entering a peak/chorus section', () => {
    const sheet = assembleSong(
      outrun.library,
      { style: 'outrun', form: 'pre-chorus-drop' },
      'crash-land-1'
    )
    const chorusStart = sheet.sections
      .slice(0, 3)
      .reduce((sum, s) => sum + s.bars, 0)
    const song = startSong([sheet], outrun.library, 'crash-land-1')
    const clips = song.compose({ from: chorusStart, to: chorusStart + 1 })
    const drums = clips.find((c) => c.part === 'drums')
    expect(drums).toBeDefined()
    const hasCrashOnDownbeat = (drums?.notes ?? []).some(
      (n) => n.step === 0 && n.note === DRUM_NOTES.crash
    )
    expect(hasCrashOnDownbeat).toBe(true)
  })

  it('shapes hi-hat velocity contour with accented downbeats and softer off-16ths', () => {
    const sheet = assembleSong(
      outrun.library,
      { style: 'outrun', form: 'verse-chorus' },
      'hat-contour-1'
    )
    const song = startSong([sheet], outrun.library, sheet.seed)
    const clips = song.compose({ from: 0, to: 32 })
    const drums = clips.find((c) => c.part === 'drums')
    const hatDown = (drums?.notes ?? []).filter(
      (n) => n.note === DRUM_NOTES.hat && n.step % 4 === 0
    )
    const hatOff16 = (drums?.notes ?? []).filter(
      (n) => n.note === DRUM_NOTES.hat && n.step % 2 === 1
    )
    expect(hatDown.length).toBeGreaterThan(0)
    if (hatOff16.length > 0) {
      const avgDown =
        hatDown.reduce((s, n) => s + n.loudness, 0) / hatDown.length
      const avgOff =
        hatOff16.reduce((s, n) => s + n.loudness, 0) / hatOff16.length
      expect(avgDown).toBeGreaterThan(avgOff)
    }
  })
})
