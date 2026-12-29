import { Chorus, renderChannels, Synth } from '@heygrady/solid-tone/components'
import { InstrumentRegistry } from '@heygrady/solid-tone/primitives'
import { NOMINAL_RMS_DBFS } from '@heygrady/tone-core'
import type { JSX } from '@solidjs/web'
import { For } from 'solid-js'
import { describe, expect, it } from 'vite-plus/test'
import {
  AutoWah,
  Console,
  ConsoleEq,
  Master,
  Overdrive,
  ParallelCrush,
  ParallelGrit,
  Phaser,
  Rotary,
  TapeDelay,
  Tremolo,
} from '../src/index.js'

const SAMPLE_RATE = 44_100
const STEADY = { attack: 0.002, decay: 0, sustain: 1, release: 0.01 }
/** Maximum allowed unity-gain drift for any pedal or bus processor (dB). */
const UNITY_TOLERANCE_DB = 2.0

function stereoRmsDb(
  left: Float32Array,
  right: Float32Array,
  fromSec: number,
  toSec: number
): number {
  const start = Math.round(fromSec * SAMPLE_RATE)
  const end = Math.min(
    left.length,
    right.length,
    Math.round(toSec * SAMPLE_RATE)
  )
  const len = end - start
  if (len <= 0) return Number.NEGATIVE_INFINITY
  let sum = 0
  for (let i = start; i < end; i++) {
    const l = left[i] ?? 0
    const r = right[i] ?? 0
    sum += (l * l + r * r) * 0.5
  }
  const meanSq = sum / len
  return meanSq > 0 ? 10 * Math.log10(meanSq) : Number.NEGATIVE_INFINITY
}

/**
 * Harmonic-rich `-18 dBFS` stereo reference chord (`A2 + E3 + C#4` sawtooths)
 * covering sub-bass (110 Hz), low-mid (165 Hz), mid (277 Hz), and rich upper
 * harmonics for realistic pedal and console bus metering.
 */
function ReferenceSource(props: { readonly prefix: string }): JSX.Element {
  return (
    <>
      <For each={['1', '2', '3'] as const}>
        {(slot) => (
          <Synth
            id={`${props.prefix}-${slot}`}
            volume={-18}
            oscillator={{ type: 'sawtooth' }}
            envelope={STEADY}
          />
        )}
      </For>
    </>
  )
}

async function renderThrough(
  id: string,
  renderProcessor: (prefix: string) => JSX.Element,
  durationSec = 1.6,
  measureFrom = 0.6,
  measureTo = 1.5
): Promise<{ readonly rmsDb: number; readonly left: Float32Array }> {
  const [left, right] = await renderChannels(
    durationSec,
    () => (
      <Console>
        <Master level={0}>{renderProcessor(id)}</Master>
      </Console>
    ),
    {
      events: [
        [0.02, () => InstrumentRegistry.get(`${id}-1`)?.triggerAttack('A2')],
        [0.02, () => InstrumentRegistry.get(`${id}-2`)?.triggerAttack('E3')],
        [0.02, () => InstrumentRegistry.get(`${id}-3`)?.triggerAttack('C#4')],
      ],
    }
  )
  if (!left || !right) throw new Error(`no stereo audio rendered for ${id}`)
  return { rmsDb: stereoRmsDb(left, right, measureFrom, measureTo), left }
}

interface ProcessorCase {
  readonly name: string
  readonly id: string
  readonly expectModified: boolean
  readonly render: (prefix: string) => JSX.Element
}

const PROCESSORS: readonly ProcessorCase[] = [
  {
    name: 'AutoWah (lowpass, wet=0.4)',
    id: 'ug-autowah-lp',
    expectModified: true,
    render: (prefix) => (
      <AutoWah mode="lowpass" sensitivity={0.55} wet={0.4}>
        <ReferenceSource prefix={prefix} />
      </AutoWah>
    ),
  },
  {
    name: 'AutoWah (bandpass, wet=0.4)',
    id: 'ug-autowah-bp',
    expectModified: true,
    render: (prefix) => (
      <AutoWah mode="bandpass" sensitivity={0.55} wet={0.4}>
        <ReferenceSource prefix={prefix} />
      </AutoWah>
    ),
  },
  {
    name: 'Overdrive (ts, drive=0.4, wet=0.4)',
    id: 'ug-od-ts',
    expectModified: true,
    render: (prefix) => (
      <Overdrive mode="ts" drive={0.4} tone={0.55} wet={0.4}>
        <ReferenceSource prefix={prefix} />
      </Overdrive>
    ),
  },
  {
    name: 'Overdrive (muff, drive=0.4, wet=0.4)',
    id: 'ug-od-muff',
    expectModified: true,
    render: (prefix) => (
      <Overdrive mode="muff" drive={0.4} tone={0.55} wet={0.4}>
        <ReferenceSource prefix={prefix} />
      </Overdrive>
    ),
  },
  {
    name: 'Phaser (wet=0.4)',
    id: 'ug-phaser',
    expectModified: true,
    render: (prefix) => (
      <Phaser rate={0.8} depth={0.65} feedback={0.35} wet={0.4}>
        <ReferenceSource prefix={prefix} />
      </Phaser>
    ),
  },
  {
    name: 'Chorus (wet=0.4)',
    id: 'ug-chorus',
    expectModified: true,
    render: (prefix) => (
      <Chorus frequency={0.8} delayTime={3.5} depth={0.5} wet={0.4}>
        <ReferenceSource prefix={prefix} />
      </Chorus>
    ),
  },
  {
    name: 'Rotary (slow, wet=0.4)',
    id: 'ug-rotary-slow',
    expectModified: true,
    render: (prefix) => (
      <Rotary speed="slow" depth={0.7} wet={0.4}>
        <ReferenceSource prefix={prefix} />
      </Rotary>
    ),
  },
  {
    name: 'Rotary (fast, wet=0.4)',
    id: 'ug-rotary-fast',
    expectModified: true,
    render: (prefix) => (
      <Rotary speed="fast" depth={0.7} wet={0.4}>
        <ReferenceSource prefix={prefix} />
      </Rotary>
    ),
  },
  {
    name: 'Tremolo (mono, wet=0.4)',
    id: 'ug-trem-mono',
    expectModified: true,
    render: (prefix) => (
      <Tremolo rate={4.5} depth={0.55} stereo={false} wet={0.4}>
        <ReferenceSource prefix={prefix} />
      </Tremolo>
    ),
  },
  {
    name: 'Tremolo (stereo, wet=0.4)',
    id: 'ug-trem-stereo',
    expectModified: true,
    render: (prefix) => (
      <Tremolo rate={4.5} depth={0.55} stereo={true} wet={0.4}>
        <ReferenceSource prefix={prefix} />
      </Tremolo>
    ),
  },
  {
    name: 'TapeDelay (wet=0.4)',
    id: 'ug-tapedelay',
    expectModified: true,
    render: (prefix) => (
      <TapeDelay tempo={120} subdivision="8n." feedback={0.38} wet={0.4}>
        <ReferenceSource prefix={prefix} />
      </TapeDelay>
    ),
  },
  {
    name: 'ParallelCrush (crush=0.3)',
    id: 'ug-crush',
    expectModified: true,
    render: (prefix) => (
      <ParallelCrush crush={0.3}>
        <ReferenceSource prefix={prefix} />
      </ParallelCrush>
    ),
  },
  {
    name: 'ParallelGrit (grit=0.25)',
    id: 'ug-grit',
    expectModified: true,
    render: (prefix) => (
      <ParallelGrit grit={0.25}>
        <ReferenceSource prefix={prefix} />
      </ParallelGrit>
    ),
  },
  {
    name: 'ConsoleEq (flat)',
    id: 'ug-eq-flat',
    expectModified: false,
    render: (prefix) => (
      <ConsoleEq eq={{ lowDb: 0, midDb: 0, highDb: 0 }}>
        <ReferenceSource prefix={prefix} />
      </ConsoleEq>
    ),
  },
]

describe('unity-gain pedal & console bus processor contract', () => {
  it('keeps every stompbox pedal and console bus processor within ±2.0 dB of -18 dBFS reference', async () => {
    const ref = await renderThrough('ug-ref', (prefix) => (
      <ReferenceSource prefix={prefix} />
    ))
    const refDb = ref.rmsDb
    // Verify reference signal is near studio nominal -18 dBFS
    expect(refDb).toBeGreaterThan(NOMINAL_RMS_DBFS - 3)
    expect(refDb).toBeLessThan(NOMINAL_RMS_DBFS + 3)

    const results: Array<{ name: string; outDb: number; deltaDb: number }> = []
    for (const proc of PROCESSORS) {
      const rendered = await renderThrough(proc.id, proc.render)
      const deltaDb = Math.round((rendered.rmsDb - refDb) * 100) / 100
      results.push({ name: proc.name, outDb: rendered.rmsDb, deltaDb })

      if (proc.expectModified) {
        let maxDiff = 0
        const start = Math.round(0.6 * SAMPLE_RATE)
        const end = Math.min(ref.left.length, rendered.left.length)
        for (let i = start; i < end; i++) {
          const d = Math.abs((rendered.left[i] ?? 0) - (ref.left[i] ?? 0))
          if (d > maxDiff) maxDiff = d
        }
        expect(
          maxDiff,
          `${proc.name} must actually process the audio (not bypass)`
        ).toBeGreaterThan(1e-3)
      }
    }

    const summary = results
      .map(
        (r) =>
          `${r.name}: ${r.deltaDb >= 0 ? '+' : ''}${r.deltaDb.toFixed(2)} dB (out ${r.outDb.toFixed(2)} dBFS vs ref ${refDb.toFixed(2)} dBFS)`
      )
      .join('\n')
    console.info(`\n[unity-gain audit]\n${summary}\n`)

    const violations = results.filter(
      (r) => Math.abs(r.deltaDb) > UNITY_TOLERANCE_DB
    )
    expect(
      violations,
      `Unity-gain violations (> ±${UNITY_TOLERANCE_DB} dB):\n${summary}`
    ).toEqual([])
  }, 60_000)
})
