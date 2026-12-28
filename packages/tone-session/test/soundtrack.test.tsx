/** Live endless soundtrack player: rolling composition, moods, fades, transitions. */
import { renderChannels } from '@heygrady/solid-tone/components'
import {
  AudioContext,
  useConnect,
  useUpstream,
} from '@heygrady/solid-tone/primitives'
import {
  audioProbe,
  disposeNode,
  resetNodeCounters,
} from '@heygrady/tone-core/nodes'
import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import type { Moods, SongSheet, StyleName } from '@heygrady/tone-song'
import { LIBRARY_FOLDER, readFolder } from '@heygrady/tone-song/files'
import { createSignal, flush, onCleanup, Show } from 'solid-js'
import * as Tone from 'tone'
import { describe, expect, it } from 'vite-plus/test'
import { biggestStep, dB, peak, rms } from '../../../test/levels.ts'
import { grid, nightdrive, outrun, tron } from '../src/rigs/index.js'
import type { Rig } from '../src/session.js'
import { CHUNK_BARS, createSongWindow, mergeChunks } from '../src/songWindow.js'
import { Soundtrack } from '../src/Soundtrack.js'

const { library, sheets } = readFolder(`${LIBRARY_FOLDER}/outrun`)
const sheet = sheets.find((s) => s.name === 'sample-1') ?? sheets[0]
if (!sheet) throw new Error('there is no song to play')

/** A variant sheet at a different tempo for testing sheet transitions. */
const fastSheet: SongSheet = {
  ...sheet,
  name: 'fast-variant',
  tempo: 132,
}

/** A lightweight rig with just bass + chords for fast offline audio tests. */
const lightRig = {
  ...outrun,
  parts: {
    bass: outrun.parts.bass,
    chords: outrun.parts.chords,
  },
}

describe('songWindow', () => {
  it('advances a rolling window chunk by chunk without dropping notes', () => {
    const win = createSongWindow([sheet], library, 7)
    const first = win.advance(0)
    expect(first.changed).toBe(true)
    expect(first.from).toBe(0)
    expect(first.clips.every((c) => c.bars === CHUNK_BARS)).toBe(true)

    // Still inside bars 0..2: no change.
    expect(win.advance(2 * STEPS_PER_BAR).changed).toBe(false)

    // Bar 3 (1 bar before end of chunk): composes bars 4..8 ahead.
    const lookahead = win.advance(3 * STEPS_PER_BAR)
    expect(lookahead.changed).toBe(true)
    expect(lookahead.from).toBe(0)
    expect(lookahead.clips.every((c) => c.bars === CHUNK_BARS * 2)).toBe(true)

    // Bar 4: drops bars 0..4 and slides `from` to 4.
    const slid = win.advance(4 * STEPS_PER_BAR)
    expect(slid.changed).toBe(true)
    expect(slid.from).toBe(4)
    expect(slid.clips.every((c) => c.bars === CHUNK_BARS)).toBe(true)
  })

  it('preserves step offsets when a part is silent in the first chunk', () => {
    const merged = mergeChunks([
      {
        from: 4,
        bars: 4,
        clips: [
          {
            part: 'bass',
            bars: 4,
            notes: [{ step: 0, length: 4, note: 36, loudness: 100 }],
          },
        ],
      },
      {
        from: 8,
        bars: 4,
        clips: [
          {
            part: 'lead',
            bars: 4,
            notes: [{ step: 2, length: 2, note: 64, loudness: 100 }],
          },
        ],
      },
    ])

    expect(merged.from).toBe(4)
    const lead = merged.clips.find((c) => c.part === 'lead')
    expect(lead?.bars).toBe(8)
    expect(lead?.notes[0]?.step).toBe(4 * STEPS_PER_BAR + 2)
  })

  it('transitions to a new sheet at the next phrase boundary with cosine tempo glide', () => {
    const win = createSongWindow([sheet, fastSheet], library, 7)
    win.advance(0)
    // Next uncomposed phrase boundary is at the end of the current phrase (bar 4 or 8).
    const switchBar = win.transitionTo('fast-variant', { tempoBars: 8 })
    expect(switchBar).toBeGreaterThanOrEqual(4)
    expect(win.findSheet(switchBar - 1).name).toBe(sheet.name)
    expect(win.findSheet(switchBar).name).toBe(fastSheet.name)
    // Tempo glides smoothly across switchBar..switchBar+8 instead of snapping.
    expect(win.findTempo(switchBar - 1)).toBe(sheet.tempo)
    expect(win.findTempo(switchBar + 4)).toBeGreaterThan(sheet.tempo)
    expect(win.findTempo(switchBar + 4)).toBeLessThan(fastSheet.tempo)
    expect(win.findTempo(switchBar + 8)).toBe(fastSheet.tempo)
  })

  it('recovers cleanly from a large jump ahead (e.g. backgrounded tab)', () => {
    const win = createSongWindow([sheet], library, 7)
    win.advance(0)
    const jumped = win.advance(42 * STEPS_PER_BAR)
    expect(jumped.changed).toBe(true)
    expect(jumped.from).toBe(40)
  })

  it('re-composes cleanly when stepIndex moves backward before chunks[0].from', () => {
    const win = createSongWindow([sheet], library, 7)
    win.advance(0)
    const jumped = win.advance(16 * STEPS_PER_BAR)
    expect(jumped.changed).toBe(true)
    expect(jumped.from).toBe(16)

    const backward = win.advance(0)
    expect(backward.changed).toBe(true)
    expect(backward.from).toBe(0)
    expect(backward.clips.some((clip) => clip.notes.length > 0)).toBe(true)
  })
})

describe('<Soundtrack>', () => {
  it('plays into an enclosing audio node without changing context.lookAhead', async () => {
    const reverb = Promise.withResolvers<void>()
    let lookAheadBefore = 0
    let lookAheadAfter = 0

    const [left] = await renderChannels(
      3,
      () => {
        const room = new Tone.Gain(1)
        useConnect(room, useUpstream())
        onCleanup(() => disposeNode(room))
        lookAheadBefore = Tone.getContext().lookAhead
        const view = (
          <AudioContext value={room}>
            <Soundtrack
              rig={lightRig}
              sheet={sheet}
              library={library}
              seed={7}
              playing
              ahead={0.3}
              onReady={reverb.resolve}
            />
          </AudioContext>
        )
        lookAheadAfter = Tone.getContext().lookAhead
        return view
      },
      { channels: 2, ready: () => reverb.promise }
    )

    expect(lookAheadAfter).toBe(lookAheadBefore)
    expect(peak(left ?? new Float32Array(), 0, 3)).toBeGreaterThan(0.05)
  })

  it('respects volume in dB', async () => {
    const renderAt = async (volume: number) => {
      const reverb = Promise.withResolvers<void>()
      const [left] = await renderChannels(
        2.5,
        () => (
          <Soundtrack
            rig={lightRig}
            sheets={[sheet]}
            library={library}
            seed={7}
            playing
            production="raw"
            volume={volume}
            fade={0.05}
            onReady={reverb.resolve}
          />
        ),
        { channels: 2, ready: () => reverb.promise }
      )
      return left ?? new Float32Array()
    }

    const loud = await renderAt(0)
    const quiet = await renderAt(-12)
    const diff = dB(rms(loud, 0.5, 2.5) / rms(quiet, 0.5, 2.5))
    expect(diff).toBeGreaterThan(10.0)
    expect(diff).toBeLessThan(14.0)
  })

  it('fades smoothly to silence when playing toggles off, and resumes cleanly', async () => {
    const reverb = Promise.withResolvers<void>()
    const [playing, setPlaying] = createSignal(true)

    const [left] = await renderChannels(
      4.5,
      () => (
        <Soundtrack
          rig={lightRig}
          sheet={sheet}
          library={library}
          seed={7}
          playing={playing()}
          fade={0.2}
          onReady={reverb.resolve}
        />
      ),
      {
        channels: 2,
        ready: () => reverb.promise,
        events: [
          [
            1.2,
            () => {
              setPlaying(false)
              flush()
            },
          ],
          [
            2.6,
            () => {
              setPlaying(true)
              flush()
            },
          ],
        ],
      }
    )

    const samples = left ?? new Float32Array()
    // Audible before pause.
    expect(peak(samples, 0.2, 1.1)).toBeGreaterThan(0.05)
    // Silent after fade-out completes (1.2 + 0.2 = 1.4s -> silent by 1.6..2.5s).
    expect(peak(samples, 1.6, 2.5)).toBeLessThan(0.001)
    // No click during fade-out.
    expect(biggestStep(samples, 1.15, 1.5)).toBeLessThan(0.15)
    // Audible again after resuming at 2.6s.
    expect(peak(samples, 2.9, 4.4)).toBeGreaterThan(0.05)
  })

  it('glides live mood overrides without clicks and supports sheet and style switching', async () => {
    const reverb = Promise.withResolvers<void>()
    const [moods, setMoods] = createSignal<Partial<Moods>>({
      energy: 0.2,
      brightness: 0.1,
      space: 0.2,
    })
    const [target, setTarget] = createSignal<string | undefined>(undefined)
    const [style, setStyle] = createSignal<StyleName | undefined>(undefined)

    const [left] = await renderChannels(
      4,
      () => (
        <Soundtrack
          rig={lightRig}
          sheets={[sheet, fastSheet]}
          targetSheet={target()}
          style={style()}
          library={library}
          seed={7}
          playing
          moods={moods()}
          onReady={reverb.resolve}
        />
      ),
      {
        channels: 2,
        ready: () => reverb.promise,
        events: [
          [
            1.0,
            () => {
              setMoods({ energy: 0.9, brightness: 0.95, space: 0.8 })
              setTarget('fast-variant')
              setStyle('darksynth')
              flush()
            },
          ],
        ],
      }
    )

    const samples = left ?? new Float32Array()
    expect(peak(samples, 0.2, 3.8)).toBeGreaterThan(0.05)
    // No abrupt click when moods jump at 1.0s.
    expect(biggestStep(samples, 0.95, 1.3)).toBeLessThan(0.15)
  })

  it('cleans up cleanly on unmount without throwing', async () => {
    const [mounted, setMounted] = createSignal(true)
    const reverb = Promise.withResolvers<void>()
    let unmounted = false

    await renderChannels(
      1,
      () => (
        <Show when={mounted()}>
          <Soundtrack
            rig={lightRig}
            sheet={sheet}
            library={library}
            seed={7}
            playing
            onReady={reverb.resolve}
          />
        </Show>
      ),
      {
        channels: 2,
        ready: () => reverb.promise,
        events: [
          [
            0.5,
            () => {
              setMounted(false)
              flush()
              unmounted = true
            },
          ],
        ],
      }
    )

    expect(unmounted).toBe(true)
  })

  it('plays the grid rig cleanly', async () => {
    const reverb = Promise.withResolvers<void>()
    const [left] = await renderChannels(
      2.5,
      () => (
        <Soundtrack
          rig={grid}
          sheet={sheet}
          library={library}
          seed={7}
          playing
          onReady={reverb.resolve}
        />
      ),
      { channels: 2, ready: () => reverb.promise }
    )

    expect(peak(left ?? new Float32Array(), 0.2, 2.4)).toBeGreaterThan(0.05)
  })

  it('switches rigs cleanly with equal-power crossfade while playing', async () => {
    const reverb = Promise.withResolvers<void>()
    const [activeRig, setActiveRig] = createSignal(grid)

    const [left] = await renderChannels(
      3,
      () => (
        <Soundtrack
          rig={activeRig()}
          sheet={sheet}
          library={library}
          seed={7}
          fade={0.3}
          playing
          onReady={reverb.resolve}
        />
      ),
      {
        channels: 2,
        ready: () => reverb.promise,
        events: [
          [
            1.2,
            () => {
              setActiveRig(outrun)
              flush()
            },
          ],
        ],
      }
    )

    const samples = left ?? new Float32Array()
    // Incoming rig plays cleanly after the in-place swap on the permanent console.
    expect(peak(samples, 1.4, 2.9)).toBeGreaterThan(0.05)
    expect(biggestStep(samples, 1.15, 1.6)).toBeLessThan(0.2)
  }, 20_000)

  it('reports active musical key via onKeyChange and supports channel inserts', async () => {
    const reverb = Promise.withResolvers<void>()
    const keys: string[] = []
    const insertRig: Rig = {
      ...lightRig,
      parts: {
        ...lightRig.parts,
        bass: lightRig.parts.bass
          ? {
              ...lightRig.parts.bass,
              channel: {
                ...lightRig.parts.bass.channel,
                inserts: [
                  { type: 'distortion', distortion: 0.2, wet: 0.3 },
                  { type: 'highpass', frequency: 45, Q: 0.7 },
                  {
                    type: 'chorus',
                    frequency: 0.8,
                    delayTime: 3.5,
                    depth: 0.4,
                    wet: 0.25,
                  },
                ],
              },
            }
          : undefined,
      },
    }

    const [left] = await renderChannels(
      2,
      () => (
        <Soundtrack
          rig={insertRig}
          sheet={sheet}
          library={library}
          seed={7}
          playing
          onReady={reverb.resolve}
          onKeyChange={(key) => keys.push(key)}
        />
      ),
      { channels: 2, ready: () => reverb.promise }
    )

    expect(keys[0]).toBe('A minor')
    expect(peak(left ?? new Float32Array(), 0.2, 1.9)).toBeGreaterThan(0.05)
  })

  it('accepts semantic cue, custom mixEngineer, and applies Timbral DNA in-place', async () => {
    const reverb = Promise.withResolvers<void>()
    let mixCalls = 0
    const [target, setTarget] = createSignal<string | undefined>(undefined)

    const [left] = await renderChannels(
      2.2,
      () => (
        <Soundtrack
          rig={lightRig}
          sheets={[sheet, fastSheet]}
          targetSheet={target()}
          library={library}
          seed={7}
          playing
          cue="peak"
          moods={{ space: 0.4 }}
          production="studio"
          mixEngineer={(rig, ctx) => {
            mixCalls++
            expect(ctx.moods?.space).toBeCloseTo(0.4)
            expect(ctx.moods?.energy).toBeGreaterThan(0.9)
            return rig
          }}
          onReady={reverb.resolve}
        />
      ),
      {
        channels: 2,
        ready: () => reverb.promise,
        events: [
          [
            0.8,
            () => {
              setTarget('fast-variant')
              flush()
            },
          ],
        ],
      }
    )

    expect(mixCalls).toBeGreaterThan(0)
    expect(peak(left ?? new Float32Array(), 0.2, 2.0)).toBeGreaterThan(0.05)
  })

  it('reactively toggles production mode without recreating the song window', async () => {
    const reverb = Promise.withResolvers<void>()
    const [mode, setMode] = createSignal<'raw' | 'studio'>('raw')
    const bars: number[] = []

    const [left] = await renderChannels(
      2.5,
      () => (
        <Soundtrack
          rig={lightRig}
          sheet={sheet}
          library={library}
          seed={7}
          playing
          production={mode()}
          onReady={reverb.resolve}
          onStatus={(status) => bars.push(status.bar)}
        />
      ),
      {
        channels: 2,
        ready: () => reverb.promise,
        events: [
          [
            1.0,
            () => {
              setMode('studio')
              flush()
            },
          ],
        ],
      }
    )

    // Bars continue advancing monotonically without resetting to 0.
    expect(bars.length).toBeGreaterThanOrEqual(2)
    for (let i = 1; i < bars.length; i++) {
      expect(bars[i]).toBeGreaterThanOrEqual(bars[i - 1] ?? 0)
    }
    expect(peak(left ?? new Float32Array(), 0.2, 2.4)).toBeGreaterThan(0.05)
  })

  it('slews semantic cue mood changes smoothly across beat ticks', async () => {
    const reverb = Promise.withResolvers<void>()
    const [cue, setCue] = createSignal<'calm' | 'peak'>('calm')
    const seenEnergy: number[] = []

    await renderChannels(
      2.2,
      () => (
        <Soundtrack
          rig={lightRig}
          sheet={sheet}
          library={library}
          seed={7}
          playing
          cue={cue()}
          mixEngineer={(rig, ctx) => {
            if (ctx.moods?.energy !== undefined) {
              seenEnergy.push(ctx.moods.energy)
            }
            return rig
          }}
          onReady={reverb.resolve}
        />
      ),
      {
        channels: 2,
        ready: () => reverb.promise,
        events: [
          [
            0.5,
            () => {
              setCue('peak')
              flush()
            },
          ],
        ],
      }
    )

    // Expect calm start, intermediate slewed values, and upward trend toward peak.
    const first = seenEnergy[0] ?? 0
    const last = seenEnergy.at(-1) ?? 0
    expect(last).toBeGreaterThan(first)
    expect(seenEnergy.some((e) => e > first + 0.05 && e < 0.9)).toBe(true)
  })

  it('keeps outgoing rig slot audible through offline crossfade on rig swap', async () => {
    const reverb = Promise.withResolvers<void>()
    const altRig = structuredClone(lightRig)
    altRig.master.level = -3
    const [activeRig, setActiveRig] = createSignal(lightRig)

    const [left] = await renderChannels(
      1.8,
      () => (
        <Soundtrack
          rig={activeRig()}
          sheet={sheet}
          library={library}
          seed={7}
          playing
          onReady={reverb.resolve}
        />
      ),
      {
        channels: 2,
        ready: () => reverb.promise,
        events: [
          [
            0.6,
            () => {
              setActiveRig(altRig)
              flush()
            },
          ],
        ],
      }
    )

    expect(peak(left ?? new Float32Array(), 0.2, 1.6)).toBeGreaterThan(0.05)
  })

  it('produces non-silent NaN-free audio on permanent console rig switch without rebuilding reverb/console', async () => {
    const reverb = Promise.withResolvers<void>()
    let readyCount = 0
    const [activeRig, setActiveRig] = createSignal<Rig>(nightdrive)
    let disposedSharedSwap = 0

    const [left] = await renderChannels(
      2.6,
      () => (
        <Soundtrack
          rig={activeRig()}
          sheet={sheet}
          library={library}
          seed={7}
          playing
          production="raw"
          fade={0.6}
          moods={{ energy: 0.9, brightness: 0.85, space: 0.45 }}
          onReady={() => {
            readyCount += 1
            reverb.resolve()
          }}
        />
      ),
      {
        channels: 2,
        ready: () => reverb.promise,
        events: [
          [
            0.4,
            () => {
              resetNodeCounters()
              // nightdrive -> grid shares chords, arp, lead, effects, master, reverb, delay
              setActiveRig(grid)
              flush()
              disposedSharedSwap = audioProbe.disposedNodes
            },
          ],
          [
            0.8,
            () => {
              setActiveRig(tron)
              flush()
            },
          ],
        ],
      }
    )

    const samples = left ?? new Float32Array()
    expect(samples.every((sample) => Number.isFinite(sample))).toBe(true)
    expect(peak(samples, 1.3, 2.5)).toBeGreaterThan(0.03)
    // Reverb/ConvolverNode is mounted once for the entire session.
    expect(readyCount).toBe(1)
    // Shared-profile swap only disposes the changed drums/bass instruments, not the console.
    expect(disposedSharedSwap).toBeLessThan(35)
  }, 20_000)

  it('resumes emitting notes immediately after advancing past bar 4 and toggling playing false -> true', async () => {
    const reverb = Promise.withResolvers<void>()
    const [playing, setPlaying] = createSignal(true)
    const bars: number[] = []
    let notesAfterResume = 0
    let resumed = false

    const fastResumeSheet: SongSheet = {
      ...sheet,
      name: 'fast-resume',
      tempo: 240,
    }

    await renderChannels(
      6.2,
      () => (
        <Soundtrack
          rig={lightRig}
          sheet={fastResumeSheet}
          library={library}
          seed={7}
          playing={playing()}
          fade={0}
          onReady={reverb.resolve}
          onStatus={(status) => bars.push(status.bar)}
          onActivity={(midi) => {
            if (resumed && midi.kind === 'on') notesAfterResume += 1
          }}
        />
      ),
      {
        channels: 2,
        ready: () => reverb.promise,
        events: [
          [
            4.5,
            () => {
              // Past bar 4 at 240 BPM (1 bar = 1s)
              setPlaying(false)
              flush()
            },
          ],
          [
            4.9,
            () => {
              resumed = true
              setPlaying(true)
              flush()
            },
          ],
        ],
      }
    )

    expect(Math.max(...bars)).toBeGreaterThanOrEqual(4)
    // Must emit notes right away on resume instead of restarting at step 0 with 0 notes.
    expect(notesAfterResume).toBeGreaterThan(0)
  }, 20_000)

  it('uses synthFactory for matching synth profiles and falls back when it returns undefined', async () => {
    const reverb = Promise.withResolvers<void>()
    const seenNames: string[] = []
    const played: number[] = []
    const turned: string[] = []
    let disposed = 0

    const synthFactory = (_profile: unknown, name: string) => {
      seenNames.push(name)
      if (name !== 'warm-pad') return undefined
      const output = new Tone.Volume(-6)
      return {
        output,
        play(midi: { kind: string; note: number }) {
          if (midi.kind === 'on') played.push(midi.note)
        },
        turn(knob: string) {
          turned.push(knob)
        },
        dispose() {
          disposed += 1
          output.dispose()
        },
      }
    }

    const customRig = structuredClone(lightRig)
    customRig.parts.chords = {
      profile: 'warm-pad',
      knobs: { tone: 0.6, decay: 0.5, color: 0.5, space: 0.5 },
      channel: {
        level: -6,
        pan: 0,
        mute: false,
        duck: 0,
        sends: {},
      },
    }

    await renderChannels(
      0.8,
      () => (
        <Soundtrack
          rig={customRig}
          sheet={sheet}
          library={library}
          seed={7}
          playing
          production="raw"
          synthFactory={synthFactory}
          onReady={reverb.resolve}
        />
      ),
      { channels: 2, ready: () => reverb.promise }
    )

    expect(seenNames).toContain('warm-pad')
    expect(played.length).toBeGreaterThan(0)
    expect(turned.length).toBeGreaterThan(0)
    expect(disposed).toBe(1)
  })
})
