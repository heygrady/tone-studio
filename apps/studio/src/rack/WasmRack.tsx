import { useStartAudio } from '@heygrady/solid-tone/components'
import {
  WASM_SYNTH_BUNDLE_LABEL,
  WASM_SYNTH_CORE_ID,
  WASM_SYNTH_CORES,
  WASM_SYNTH_PARAMS,
  type WasmSynthCoreName,
  type WasmSynthParam,
} from '@heygrady/tone-rack-wasm'
import wasmUrl from '@heygrady/tone-rack-wasm/wasm/tone_synth.wasm?url'
import type { JSX } from '@solidjs/web'
import { createSignal, For, onCleanup } from 'solid-js'
import * as Tone from 'tone'
import workletUrl from '../audio/tone-synth.worklet.ts?worker&url'
import './wasmRack.css'

const CORE_LABELS: Readonly<
  Record<string, { readonly label: string; readonly detail: string }>
> = {
  'va-supersaw': {
    label: 'VA SuperSaw',
    detail: '7-osc JP-8000 (112 virtual oscs)',
  },
  'fm-dx': { label: 'FM DX', detail: '4-op DX7' },
  wavetable: { label: 'Wavetable', detail: '4-frame morph' },
  'mono-bass': {
    label: 'Mono Bass',
    detail: 'Analog ladder mono bass',
  },
  'mono-lead': {
    label: 'Mono Lead',
    detail: 'Legato PWM / saw / hard-sync lead',
  },
  'plucked-string': {
    label: 'Plucked String',
    detail: 'Karplus-Strong waveguide guitar, clav & harp',
  },
  'drawbar-organ': {
    label: 'Drawbar Organ',
    detail: '9-drawbar Hammond B3 / Farfisa tonewheel bank',
  },
}

const CORE_META: ReadonlyArray<{
  readonly id: WasmSynthCoreName
  readonly label: string
  readonly detail: string
}> = WASM_SYNTH_CORES.map((id) => ({
  id,
  label: CORE_LABELS[id]?.label ?? id,
  detail: CORE_LABELS[id]?.detail ?? id,
}))

const KEY_NOTES = [
  { note: 48, label: 'C3' },
  { note: 50, label: 'D3' },
  { note: 52, label: 'E3' },
  { note: 55, label: 'G3' },
  { note: 57, label: 'A3' },
  { note: 60, label: 'C4' },
  { note: 64, label: 'E4' },
  { note: 67, label: 'G4' },
] as const

const AUDITION_CHORD = [45, 52, 57, 60, 64] as const // Am7 / Am9-ish
const ARP_RIFF = [45, 52, 55, 57, 60, 57, 55, 52] as const

const INITIAL_PARAMS: Record<WasmSynthParam, number> = {
  tone: 0.62,
  decay: 0.55,
  color: 0.45,
  space: 0.72,
  resonance: 0.25,
  attack: 0.15,
  sustain: 0.62,
  filterEnv: 0.45,
  glide: 0.0,
  vibrato: 0.35,
  vibratoDelay: 0.35,
  velocityFilter: 0.5,
  pitchEnv: 0.08,
  drift: 0.25,
}

/**
 * Interactive audition panel for the 15.0 KB (4.9 KB gz) Rust/WASM
 * `AudioWorklet` synth cores (`va-supersaw`, `fm-dx`, `wavetable`,
 * `mono-bass`, `mono-lead`).
 */
export function WasmRack(): JSX.Element {
  const startAudio = useStartAudio()

  const [core, setCore] = createSignal<WasmSynthCoreName>('va-supersaw')
  const [params, setParams] = createSignal<Record<WasmSynthParam, number>>({
    ...INITIAL_PARAMS,
  })
  const [ready, setReady] = createSignal(false)
  const [status, setStatus] = createSignal(
    'Click a key or Audition Chord to boot the AudioWorklet'
  )
  const [activeVoices, setActiveVoices] = createSignal(0)
  const [arpPlaying, setArpPlaying] = createSignal(false)
  const [heldNotes, setHeldNotes] = createSignal<ReadonlySet<number>>(new Set())

  let workletNode: AudioWorkletNode | undefined
  let gainNode: Tone.Gain | undefined
  let cachedWasm: ArrayBuffer | undefined
  let workletLoaded = false
  let arpTimer: ReturnType<typeof setInterval> | undefined
  let arpStep = 0
  let lastArpNote: number | undefined
  let bootPromise: Promise<AudioWorkletNode | undefined> | undefined

  const stopArp = () => {
    if (arpTimer !== undefined) {
      clearInterval(arpTimer)
      arpTimer = undefined
    }
    if (lastArpNote !== undefined) {
      workletNode?.port.postMessage({ type: 'noteOff', midiNote: lastArpNote })
      lastArpNote = undefined
    }
    setArpPlaying(false)
  }

  const updateVoiceCount = () => {
    setActiveVoices(heldNotes().size + (arpPlaying() ? 1 : 0))
  }

  const ensureWorklet = async (): Promise<AudioWorkletNode | undefined> => {
    if (workletNode !== undefined && ready()) return workletNode
    if (bootPromise !== undefined) return bootPromise

    bootPromise = (async () => {
      try {
        await startAudio()
        const toneContext = Tone.getContext()
        const raw = toneContext.rawContext as AudioContext
        if (raw.audioWorklet === undefined) {
          setStatus('AudioWorklet is unavailable in this browser context')
          return undefined
        }
        if (!workletLoaded) {
          setStatus('Loading tone-synth.worklet.ts…')
          await toneContext.addAudioWorkletModule(workletUrl)
          workletLoaded = true
        }
        if (cachedWasm === undefined) {
          const response = await fetch(wasmUrl)
          cachedWasm = await response.arrayBuffer()
        }

        if (workletNode !== undefined) {
          workletNode.port.postMessage({ type: 'allNotesOff' })
          workletNode.port.postMessage({ type: 'dispose' })
          workletNode.disconnect()
          workletNode = undefined
        }
        if (gainNode === undefined) {
          gainNode = new Tone.Gain(0.45).toDestination()
        }

        const node = toneContext.createAudioWorkletNode('tone-synth', {
          numberOfInputs: 0,
          numberOfOutputs: 1,
          outputChannelCount: [2],
        })
        Tone.connect(node as unknown as AudioNode, gainNode)
        workletNode = node as unknown as AudioWorkletNode

        const selectedCore = core()
        await new Promise<void>((resolve) => {
          const prevHandler = node.port.onmessage
          node.port.onmessage = (event) => {
            const msg = event.data as { type?: string } | undefined
            if (msg?.type === 'ready') {
              resolve()
            }
            if (prevHandler !== null) {
              prevHandler.call(
                node.port as unknown as MessagePort,
                event as MessageEvent
              )
            }
          }
          // Clone buffer so transferring/re-initializing across core switches keeps cachedWasm intact.
          node.port.postMessage({
            type: 'init',
            wasmBytes: cachedWasm?.slice(0),
            core: selectedCore,
            maxVoices: 16,
            sampleRate: raw.sampleRate,
          })
        })

        const currentParams = params()
        for (const param of WASM_SYNTH_PARAMS) {
          node.port.postMessage({
            type: 'setParam',
            param,
            value: currentParams[param],
          })
        }

        setReady(true)
        setStatus(
          `Running ${selectedCore} inside AudioWorklet (${raw.sampleRate} Hz)`
        )
        return node
      } catch (error) {
        setStatus(
          `Worklet error: ${error instanceof Error ? error.message : String(error)}`
        )
        return undefined
      } finally {
        bootPromise = undefined
      }
    })()

    return bootPromise
  }

  const selectCore = async (next: WasmSynthCoreName) => {
    setCore(next)
    if (workletNode === undefined) return
    setReady(false)
    const raw = Tone.getContext().rawContext as AudioContext
    if (cachedWasm === undefined) {
      await ensureWorklet()
      return
    }
    workletNode.port.postMessage({ type: 'allNotesOff' })
    setHeldNotes(new Set<number>())
    workletNode.port.postMessage({
      type: 'init',
      wasmBytes: cachedWasm.slice(0),
      core: next,
      maxVoices: 16,
      sampleRate: raw.sampleRate,
    })
    const currentParams = params()
    for (const param of WASM_SYNTH_PARAMS) {
      workletNode.port.postMessage({
        type: 'setParam',
        param,
        value: currentParams[param],
      })
    }
    setReady(true)
    setStatus(`Switched to ${next} (Core ID ${WASM_SYNTH_CORE_ID[next]})`)
  }

  const setParam = (param: WasmSynthParam, value: number) => {
    setParams((prev) => ({ ...prev, [param]: value }))
    workletNode?.port.postMessage({ type: 'setParam', param, value })
  }

  const noteOn = async (note: number, velocity = 0.85) => {
    const node = await ensureWorklet()
    if (node === undefined) return
    node.port.postMessage({ type: 'noteOn', midiNote: note, velocity })
    setHeldNotes((prev) => {
      const next = new Set(prev)
      next.add(note)
      return next
    })
    updateVoiceCount()
  }

  const noteOff = (note: number) => {
    workletNode?.port.postMessage({ type: 'noteOff', midiNote: note })
    setHeldNotes((prev) => {
      if (!prev.has(note)) return prev
      const next = new Set(prev)
      next.delete(note)
      return next
    })
    updateVoiceCount()
  }

  const panic = () => {
    stopArp()
    workletNode?.port.postMessage({ type: 'allNotesOff' })
    setHeldNotes(new Set<number>())
    updateVoiceCount()
  }

  const auditionChord = async () => {
    const node = await ensureWorklet()
    if (node === undefined) return
    for (const note of AUDITION_CHORD) {
      node.port.postMessage({ type: 'noteOn', midiNote: note, velocity: 0.78 })
    }
    setHeldNotes(new Set<number>(AUDITION_CHORD))
    updateVoiceCount()
    setTimeout(() => {
      for (const note of AUDITION_CHORD) {
        workletNode?.port.postMessage({ type: 'noteOff', midiNote: note })
      }
      setHeldNotes(new Set<number>())
      updateVoiceCount()
    }, 1100)
  }

  const toggleArp = async () => {
    if (arpPlaying()) {
      stopArp()
      updateVoiceCount()
      return
    }
    const node = await ensureWorklet()
    if (node === undefined) return
    setArpPlaying(true)
    arpStep = 0
    updateVoiceCount()
    arpTimer = setInterval(() => {
      if (lastArpNote !== undefined) {
        workletNode?.port.postMessage({
          type: 'noteOff',
          midiNote: lastArpNote,
        })
      }
      const nextNote = ARP_RIFF[arpStep % ARP_RIFF.length] ?? 45
      arpStep += 1
      lastArpNote = nextNote
      workletNode?.port.postMessage({
        type: 'noteOn',
        midiNote: nextNote,
        velocity: 0.82,
      })
    }, 150)
  }

  onCleanup(() => {
    stopArp()
    workletNode?.port.postMessage({ type: 'allNotesOff' })
    workletNode?.port.postMessage({ type: 'dispose' })
    workletNode?.disconnect()
    gainNode?.dispose()
    workletNode = undefined
    gainNode = undefined
  })

  return (
    <section class="wasm-rack" aria-label="WASM Synth Cores">
      <header class="wasm-rack-header">
        <div class="wasm-rack-title">
          <h2>
            WASM Synth Cores ({WASM_SYNTH_BUNDLE_LABEL} Rust AudioWorklet)
          </h2>
          <p>
            Zero-dependency <code>no_std</code> DSP running in a single
            AudioWorkletNode with 16-voice polyphony.
          </p>
        </div>
        <div class="wasm-badges">
          <span class="wasm-badge">{WASM_SYNTH_BUNDLE_LABEL} WASM</span>
          <span class="wasm-badge">Core ID: {WASM_SYNTH_CORE_ID[core()]}</span>
          <span class="wasm-badge">Active Voices: {activeVoices()}</span>
        </div>
      </header>

      <div class="wasm-controls">
        <div class="wasm-core-row" role="group" aria-label="WASM synth core">
          <For each={CORE_META}>
            {(item) => (
              <button
                type="button"
                class={{ 'wasm-btn': true, active: core() === item.id }}
                title={item.detail}
                onClick={() => void selectCore(item.id)}
              >
                {item.label}
              </button>
            )}
          </For>
        </div>

        <div class="wasm-action-row">
          <button
            type="button"
            class="wasm-btn"
            onClick={() => void auditionChord()}
          >
            Audition Chord
          </button>
          <button
            type="button"
            class={{ 'wasm-btn': true, active: arpPlaying() }}
            onClick={() => void toggleArp()}
          >
            {arpPlaying() ? 'Stop Arp' : 'Arp Riff'}
          </button>
          <button type="button" class="wasm-btn panic" onClick={panic}>
            Panic / All Off
          </button>
        </div>
      </div>

      <div class="wasm-params">
        <For each={WASM_SYNTH_PARAMS}>
          {(param) => (
            <label class="wasm-param">
              <span class="wasm-param-top">
                <span>{param}</span>
                <span>{Math.round(params()[param] * 100)}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params()[param]}
                onInput={(event) =>
                  setParam(param, Number(event.currentTarget.value))
                }
              />
            </label>
          )}
        </For>
      </div>

      <div class="wasm-keys" role="group" aria-label="WASM mini keyboard">
        <For each={KEY_NOTES}>
          {(key) => (
            <button
              type="button"
              class={{ 'wasm-key': true, held: heldNotes().has(key.note) }}
              onPointerDown={() => void noteOn(key.note)}
              onPointerUp={() => noteOff(key.note)}
              onPointerLeave={() => noteOff(key.note)}
            >
              {key.label}
            </button>
          )}
        </For>
      </div>

      <p class="wasm-status">{status()}</p>
    </section>
  )
}
