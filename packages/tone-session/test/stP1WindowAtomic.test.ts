import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import { assembleSongWithMotifs, EFFECT_NOTES } from '@heygrady/tone-song'
import { library } from '@heygrady/tone-song/outrun'
import { describe, expect, it } from 'vite-plus/test'
import { createSongWindow } from '../src/songWindow.js'

describe('Song & Transition Phase 1 — SongWindow lookahead invalidation', () => {
  const trackA = {
    ...assembleSongWithMotifs(
      library,
      { style: 'nightdrive', form: 'verse-chorus', name: 'track-a' },
      'p1-track-a'
    ).sheet,
    phrase: 4,
  }
  const trackB = assembleSongWithMotifs(
    library,
    { style: 'outrun', form: 'verse-chorus', name: 'track-b' },
    'p1-track-b'
  ).sheet
  const trackC = assembleSongWithMotifs(
    library,
    { style: 'dreamwave', form: 'verse-chorus', name: 'track-c' },
    'p1-track-c'
  ).sheet

  it('emits transition riser FX and switches cleanly to trackB after bar 43/44 lookahead', () => {
    const win = createSongWindow([trackA], library, 'p1-lookahead-fx', {
      effects: true,
      breathe: true,
      interlock: true,
    })

    for (let bar = 0; bar <= 44; bar++) {
      win.advance(bar * STEPS_PER_BAR)
    }

    const switchBar = win.transitionTo(trackB, {
      transitionStyle: 'riser-drop',
    })
    expect(switchBar).toBeGreaterThanOrEqual(48)

    let sawRiser = false
    for (let bar = 44; bar < switchBar; bar++) {
      const next = win.advance(bar * STEPS_PER_BAR + 1)
      if (!next.changed) continue
      for (const clip of next.clips) {
        if (
          clip.part === 'effects' &&
          clip.notes.some((n) => n.note === EFFECT_NOTES.riser)
        ) {
          sawRiser = true
        }
      }
    }
    expect(sawRiser).toBe(true)
    expect(win.findSheet(switchBar).name).toBe(trackB.name)
  })

  it('invalidates unplayed transition bars when a new transitionTo overrides an earlier one', () => {
    const win = createSongWindow([trackA], library, 'p1-override-target', {
      effects: true,
      breathe: true,
      interlock: true,
    })

    for (let bar = 0; bar <= 43; bar++) {
      win.advance(bar * STEPS_PER_BAR)
    }

    const firstSwitch = win.transitionTo(trackB, {
      transitionStyle: 'filter-wash',
    })
    const secondSwitch = win.transitionTo(trackC, {
      transitionStyle: 'riser-drop',
    })
    expect(secondSwitch).toBeGreaterThanOrEqual(firstSwitch)

    let sawRiser = false
    for (let bar = 44; bar < secondSwitch; bar++) {
      const next = win.advance(bar * STEPS_PER_BAR + 1)
      if (!next.changed) continue
      for (const clip of next.clips) {
        if (
          clip.part === 'effects' &&
          clip.notes.some((n) => n.note === EFFECT_NOTES.riser)
        ) {
          sawRiser = true
        }
      }
    }
    expect(sawRiser).toBe(true)
    expect(win.findSheet(secondSwitch).name).toBe(trackC.name)
  })

  it('preserves currently playing bar 44 notes while steering cleanly to trackB', () => {
    const win = createSongWindow([trackA], library, 'p1-preserve-44', {
      effects: true,
      breathe: true,
      interlock: true,
    })

    for (let bar = 0; bar <= 44; bar++) {
      win.advance(bar * STEPS_PER_BAR)
    }

    const switchBar = win.transitionTo(trackB, {
      transitionStyle: 'riser-drop',
    })
    expect(win.findSheet(44).name).toBe(trackA.name)
    expect(win.findSheet(switchBar).name).toBe(trackB.name)
  })
})
