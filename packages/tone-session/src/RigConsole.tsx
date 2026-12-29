import {
  Chorus,
  Compressor,
  Filter,
  PingPongDelay,
  Reverb,
} from '@heygrady/solid-tone/components'
import {
  createAudioEffect,
  useConnect,
  useUpstream,
} from '@heygrady/solid-tone/primitives'
import { disposeNode, safeRamp } from '@heygrady/tone-core/nodes'
import { type Part, PARTS } from '@heygrady/tone-midi'
import {
  AutoWah,
  Channel,
  Console,
  ConsoleEq,
  type ConsoleEqSettings,
  DeckIsolator,
  type DeckState,
  DEFAULT_DECK_STATE,
  Ducker,
  Group,
  Master,
  Overdrive,
  ParallelCrush,
  ParallelGrit,
  Phaser,
  PreDelay,
  Return,
  Rotary,
  TapeDelay,
  Tremolo,
} from '@heygrady/tone-mixer'
import {
  createEffects,
  DrumMachine,
  type Instrument,
  Synth,
} from '@heygrady/tone-rack'
import {
  EFFECTS,
  type EffectsName,
  isDrumMachine,
  isEffects,
  KNOBS,
  type Knobs,
  PLAIN_KNOBS,
  type ProfileName,
  type SynthName,
  type SynthProfile,
  SYNTHS,
} from '@heygrady/tone-rack/profiles'
import type { PatchBay, Playable } from '@heygrady/tone-sequencer'
import type { JSX } from '@solidjs/web'
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  For,
  Match,
  onCleanup,
  Show,
  Switch,
  untrack,
  useContext,
} from 'solid-js'
import * as Tone from 'tone'
import type { ToneAudioNode } from 'tone'
import {
  type ChannelInsert,
  estimateRigNodes,
  type Rig,
  RIG_BUDGET_WARN,
} from './session.js'

/** Nothing lower than this goes into the reverb, in Hz. It would only be mud. */
const REVERB_FROM = 250
/** Gentle analog tape warmth roll-off on the master bus, in Hz. */
const TAPE_WARMTH_HZ = 14_500
/** 16 steps at the slowest tempo, in seconds. */
const LONGEST_DELAY = 6

const sameList = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((item, i) => item === b[i])

function sameInsert(a: ChannelInsert, b: ChannelInsert): boolean {
  if (a.type !== b.type) return false
  const keysA = Object.keys(a) as (keyof ChannelInsert)[]
  const keysB = Object.keys(b) as (keyof ChannelInsert)[]
  if (keysA.length !== keysB.length) return false
  return keysA.every((key) => a[key] === b[key])
}

function sameInserts(
  a: readonly ChannelInsert[] | undefined,
  b: readonly ChannelInsert[] | undefined
): boolean {
  if (a === b) return true
  if (a === undefined || b === undefined) return false
  return (
    a.length === b.length &&
    a.every((item, i) => {
      const other = b[i]
      return other !== undefined && sameInsert(item, other)
    })
  )
}

/**
 * One-way reactive latch: stays `false` while unused (0 extra DSP nodes for
 * synthwave-only sessions), then latches permanently to `true` the first time
 * a drifted/switched rig requests a stompbox (zero teardown churn).
 */
function createOneWayLatch(active: () => boolean): () => boolean {
  const [latched, setLatched] = createSignal(untrack(active))
  createEffect(active, (isActive) => {
    if (isActive) setLatched(true)
  })
  return latched
}

/**
 * Permanent fixed-slot channel pedalboard:
 * `Instrument → AutoWah → Overdrive → Phaser → Chorus → Rotary → Tremolo → TapeDelay → LPF → HPF → ConsoleEq`.
 * Heavy stompbox slots latch permanently on first use so standard synthwave
 * strips pay zero extra DSP cost while drifting to `french-disco` or
 * `space-prog` mounts required pedals once with zero teardown churn.
 */
function ChannelFxRack(props: {
  inserts: readonly ChannelInsert[] | undefined
  eq?: ConsoleEqSettings | undefined
  allowChorus?: boolean | undefined
  tempo?: number | undefined
  children: JSX.Element
}): JSX.Element {
  const hpf = createMemo(() =>
    props.inserts?.find((ins) => ins.type === 'highpass')
  )
  const lpf = createMemo(() =>
    props.inserts?.find((ins) => ins.type === 'lowpass')
  )
  const chorus = createMemo(() =>
    props.inserts?.find((ins) => ins.type === 'chorus')
  )
  const overdrive = createMemo(() =>
    props.inserts?.find(
      (ins) => ins.type === 'overdrive' || ins.type === 'distortion'
    )
  )
  const phaser = createMemo(() =>
    props.inserts?.find((ins) => ins.type === 'phaser')
  )
  const rotary = createMemo(() =>
    props.inserts?.find((ins) => ins.type === 'rotary')
  )
  const autowah = createMemo(() =>
    props.inserts?.find((ins) => ins.type === 'autowah')
  )
  const tremolo = createMemo(() =>
    props.inserts?.find((ins) => ins.type === 'tremolo')
  )
  const tapedelay = createMemo(() =>
    props.inserts?.find((ins) => ins.type === 'tapedelay')
  )

  const hasChorus = createOneWayLatch(
    () => (props.allowChorus ?? false) || chorus() !== undefined
  )
  const hasOverdrive = createOneWayLatch(() => overdrive() !== undefined)
  const hasPhaser = createOneWayLatch(() => phaser() !== undefined)
  const hasRotary = createOneWayLatch(() => rotary() !== undefined)
  const hasAutoWah = createOneWayLatch(() => autowah() !== undefined)
  const hasTremolo = createOneWayLatch(() => tremolo() !== undefined)
  const hasTapeDelay = createOneWayLatch(() => tapedelay() !== undefined)

  const withAutoWah = () => (
    <Show when={hasAutoWah()} fallback={props.children}>
      <AutoWah
        mode={autowah()?.mode}
        sensitivity={autowah()?.sensitivity ?? 0.65}
        baseFrequency={autowah()?.baseFrequency ?? 260}
        q={autowah()?.Q ?? 3.2}
        wet={autowah()?.wet ?? 0}
      >
        {props.children}
      </AutoWah>
    </Show>
  )

  const withOverdrive = () => (
    <Show when={hasOverdrive()} fallback={withAutoWah()}>
      <Overdrive
        mode={overdrive()?.mode ?? 'ts'}
        drive={
          overdrive()?.type === 'distortion'
            ? (overdrive()?.drive ??
              (overdrive() as { distortion?: number }).distortion ??
              0.35)
            : (overdrive()?.drive ?? 0.35)
        }
        tone={overdrive()?.tone ?? 0.5}
        wet={overdrive()?.wet ?? 0}
      >
        {withAutoWah()}
      </Overdrive>
    </Show>
  )

  const withPhaser = () => (
    <Show when={hasPhaser()} fallback={withOverdrive()}>
      <Phaser
        rate={phaser()?.frequency ?? 0.4}
        depth={Math.min(1, (phaser()?.octaves ?? 3) / 4)}
        feedback={phaser()?.feedback ?? 0.35}
        baseFrequency={phaser()?.baseFrequency ?? 350}
        wet={phaser()?.wet ?? 0}
      >
        {withOverdrive()}
      </Phaser>
    </Show>
  )

  const withChorus = () => (
    <Show when={hasChorus()} fallback={withPhaser()}>
      <Chorus
        frequency={chorus()?.frequency ?? 1.2}
        delayTime={chorus()?.delayTime ?? 3.5}
        depth={chorus()?.depth ?? 0.5}
        wet={chorus()?.wet ?? 0}
      >
        {withPhaser()}
      </Chorus>
    </Show>
  )

  const withRotary = () => (
    <Show when={hasRotary()} fallback={withChorus()}>
      <Rotary
        speed={rotary()?.speed === 'fast' ? 'fast' : 'slow'}
        depth={rotary()?.depth ?? 0.75}
        wet={rotary()?.wet ?? 0}
      >
        {withChorus()}
      </Rotary>
    </Show>
  )

  const withTremolo = () => (
    <Show when={hasTremolo()} fallback={withRotary()}>
      <Tremolo
        rate={tremolo()?.frequency ?? 4.5}
        depth={tremolo()?.depth ?? 0.55}
        stereo={tremolo()?.stereo ?? true}
        wet={tremolo()?.wet ?? 0}
      >
        {withRotary()}
      </Tremolo>
    </Show>
  )

  const withTapeDelay = () => (
    <Show when={hasTapeDelay()} fallback={withTremolo()}>
      <TapeDelay
        tempo={props.tempo ?? 120}
        subdivision={tapedelay()?.subdivision ?? '8n.'}
        feedback={tapedelay()?.feedback ?? 0.42}
        toneHz={tapedelay()?.toneHz ?? 2800}
        wet={tapedelay()?.wet ?? 0}
      >
        {withTremolo()}
      </TapeDelay>
    </Show>
  )

  return (
    <ConsoleEq eq={props.eq}>
      <Filter
        type="highpass"
        frequency={hpf()?.frequency ?? 20}
        Q={hpf()?.Q ?? 0.7}
      >
        <Filter
          type="lowpass"
          frequency={lpf()?.frequency ?? 20_000}
          Q={lpf()?.Q ?? 0.7}
        >
          {withTapeDelay()}
        </Filter>
      </Filter>
    </ConsoleEq>
  )
}

/**
 * Optional factory allowing an app to substitute custom `Instrument` instances
 * (such as WASM `AudioWorklet` synths) for matching synth profiles. Return
 * `undefined` to fall back to the default Web Audio `Synth`.
 */
export interface ReconfigurableInstrument extends Instrument {
  readonly reconfigure?: (profile: SynthProfile, name: SynthName) => boolean
}

export type SynthInstrumentFactory = (
  profile: SynthProfile,
  name: SynthName
) => ReconfigurableInstrument | undefined

function CustomSynth(props: {
  instrument: Instrument
  knobs?: Partial<Knobs> | undefined
  plug: (instrument: Instrument) => () => void
}): JSX.Element {
  const instrument = untrack(() => props.instrument)
  onCleanup(() => {
    if (Tone.getContext().isOffline) {
      instrument.dispose()
      return
    }
    // Give retiring voices a 350ms release grace window before disposal
    // so held notes fade out cleanly across track switches without clicking.
    setTimeout(() => instrument.dispose(), 350)
  })
  useConnect(instrument.output, useUpstream())

  for (const knob of KNOBS) {
    const position = createMemo(() => props.knobs?.[knob] ?? PLAIN_KNOBS[knob])
    let mounted = false
    createAudioEffect(position, (value) => {
      instrument.turn(knob, value, mounted ? undefined : 0)
      mounted = true
    })
  }
  createAudioEffect(
    () => props.plug,
    (plug) => plug(instrument)
  )
  return null
}

export interface RigConsoleProps {
  /** The instruments, channels, groups, returns and master. */
  rig: Rig
  /** Beats per minute, for tempo-synced delay time. */
  tempo: number
  /** Briefly ducks delay return & feedback during tempo retiming to protect ringing tails. */
  delayDuck?: boolean | undefined
  /** Active musical tonic MIDI note (folded into sub register) for key-locked ear candy. */
  rootMidi?: number | undefined
  /** Where each instrument plugs in to receive MIDI. */
  patchBay: PatchBay
  /** Optional set of muted musical roles (`drums`, `bass`, `chords`, `arp`, `lead`, `effects`). */
  mutedParts?: ReadonlySet<string> | undefined
  /** Optional soloed musical role (wired natively to `<Channel solo>` across parts & layers). */
  soloPart?: string | null | undefined
  /**
   * Optional factory to swap in custom synth `Instrument` implementations (e.g.
   * Rust/WASM `AudioWorklet` synths) without coupling `tone-session` to them.
   */
  synthFactory?: SynthInstrumentFactory | undefined
  /** Optional live DJ deck isolator & Color FX state (3-band kill EQ + bipolar filter). */
  deckState?: DeckState | undefined
  /** Called when the reverb has made its room. Until then it is silent. */
  onReady?: (() => void) | undefined
  children?: JSX.Element
}

const MasterBusContext = createContext<ToneAudioNode | undefined>(undefined)

/** Provides the dry Master bus node so sub-bass FX can bypass wet returns. */
function MasterBusProvider(props: { children: JSX.Element }): JSX.Element {
  const bus = useUpstream()
  return (
    <MasterBusContext value={bus ?? undefined}>
      {props.children}
    </MasterBusContext>
  )
}

/**
 * Split-bus cinematic FX rack: routes `airOutput` (risers, swells, downlifters)
 * through the surrounding `effects` channel into Hall/Plate/Delay sends while
 * routing `subOutput` (sub-booms) bone-dry directly to the Master bus.
 */
function SplitEffectsPlayer(props: {
  profile: EffectsName
  knobs?: Partial<Knobs> | undefined
  tempo: number
  rootMidi?: number | undefined
  subLevel: number
  subMute: boolean
  plug: (instrument: Instrument) => () => void
}): JSX.Element {
  const masterBus = useContext(MasterBusContext)
  const fx = createEffects(
    EFFECTS[untrack(() => props.profile)],
    untrack(() => ({
      tempo: props.tempo,
      ...(props.rootMidi !== undefined && { rootMidi: props.rootMidi }),
    }))
  )
  const subGain = new Tone.Volume(
    untrack(() => (props.subMute ? -Infinity : props.subLevel))
  )
  fx.subOutput.connect(subGain)
  if (masterBus !== undefined) {
    subGain.connect(masterBus)
  }
  onCleanup(() => {
    try {
      if (masterBus !== undefined) subGain.disconnect(masterBus)
      fx.subOutput.disconnect(subGain)
    } catch {
      // Ignore already-disconnected nodes.
    }
    disposeNode(subGain)
    fx.dispose()
  })

  // Route wide stereo air into the surrounding `effects` channel (wet sends).
  useConnect(fx.airOutput, useUpstream())
  createAudioEffect(
    () => ({ level: props.subLevel, mute: props.subMute }),
    ({ level, mute }) => {
      safeRamp(subGain.volume, mute ? -Infinity : level, 0.05)
    }
  )

  for (const knob of KNOBS) {
    const position = createMemo(() => props.knobs?.[knob] ?? PLAIN_KNOBS[knob])
    let mounted = false
    createAudioEffect(position, (value) => {
      fx.turn(knob, value, mounted ? undefined : 0)
      mounted = true
    })
  }
  createAudioEffect(
    () => props.tempo,
    (bpm) => fx.setTempo(bpm)
  )
  createAudioEffect(
    () => props.rootMidi,
    (midi) => {
      if (midi !== undefined) fx.setKey(midi)
    }
  )
  createAudioEffect(
    () => props.plug,
    (plug) => plug(fx)
  )
  return null
}

/**
 * The live room and the console, plugged together from a rig. Connects to
 * whatever audio node is around it.
 */
export function RigConsole(props: RigConsoleProps): JSX.Element {
  const [kick, setKick] = createSignal<ToneAudioNode>()

  let warnedBudget = false
  createEffect(
    () => estimateRigNodes(props.rig),
    (nodes) => {
      if (warnedBudget || nodes <= RIG_BUDGET_WARN) return
      warnedBudget = true
      console.warn(
        `[tone-session] Rig estimated ${nodes} concurrent audio nodes (budget ${RIG_BUDGET_WARN}); consider fewer polyphonic voices or layers.`
      )
    }
  )

  const stepsToSeconds = (count: number) => (count * 60) / props.tempo / 4

  const partsIn = (group: string | undefined) =>
    PARTS.filter((part) => {
      const own = props.rig.parts[part]?.channel.group
      const known =
        own !== undefined && own in props.rig.groups ? own : undefined
      return props.rig.parts[part] !== undefined && known === group
    })

  const layersIn = (group: string | undefined) =>
    Object.keys(props.rig.layers ?? {}).filter((name) => {
      const own = props.rig.layers?.[name]?.channel.group
      const known =
        own !== undefined && own in props.rig.groups ? own : undefined
      return known === group
    })

  const groupNames = createMemo(() => Object.keys(props.rig.groups), {
    equals: sameList,
  })

  const Strips = (own: { group?: string }): JSX.Element => {
    const parts = createMemo(() => partsIn(own.group), {
      equals: sameList,
    })
    const layers = createMemo(() => layersIn(own.group), {
      equals: sameList,
    })
    return (
      <>
        <For each={parts()}>{(part) => <Strip part={part} />}</For>
        <For each={layers()}>{(name) => <LayerStrip name={name} />}</For>
      </>
    )
  }

  const wrapTranspose = (instrument: Playable, semitones: number): Playable => {
    if (semitones === 0) return instrument
    return {
      play(midi) {
        const note = midi.note + semitones
        if (note < 0 || note > 127) return
        instrument.play({ ...midi, note })
      },
    }
  }

  const Player = (own: {
    part: Part
    profile: ProfileName | EffectsName
    knobs: Knobs
    level: number
    mute: boolean
    transpose?: number | undefined
  }): JSX.Element => {
    const plug = (instrument: Playable) =>
      props.patchBay.plug(
        untrack(() => own.part),
        wrapTranspose(
          instrument,
          untrack(() => own.transpose ?? 0)
        )
      )
    let cachedCustom: ReconfigurableInstrument | undefined
    let cachedFactory: SynthInstrumentFactory | undefined
    const customInstrument = createMemo(() => {
      if (isEffects(own.profile) || isDrumMachine(own.profile)) {
        cachedCustom = undefined
        cachedFactory = undefined
        return undefined
      }
      const factory = props.synthFactory
      if (factory === undefined) {
        cachedCustom = undefined
        cachedFactory = undefined
        return undefined
      }
      const name = own.profile as SynthName
      // Hot-swap WASM core/preset in-place when the same factory is active.
      if (
        cachedCustom !== undefined &&
        cachedFactory === factory &&
        cachedCustom.reconfigure !== undefined &&
        cachedCustom.reconfigure(SYNTHS[name], name)
      ) {
        return cachedCustom
      }
      cachedFactory = factory
      cachedCustom = factory(SYNTHS[name], name)
      return cachedCustom
    })
    return (
      <Switch
        fallback={
          <Show
            when={customInstrument()}
            keyed
            fallback={
              <Show when={own.profile} keyed>
                {(profile) => (
                  <Synth
                    profile={profile as SynthName}
                    knobs={own.knobs}
                    plug={plug}
                  />
                )}
              </Show>
            }
          >
            {(instrument) => (
              <CustomSynth
                instrument={instrument}
                knobs={own.knobs}
                plug={plug}
              />
            )}
          </Show>
        }
      >
        <Match when={isEffects(own.profile) ? own.profile : undefined} keyed>
          {(profile) => (
            <SplitEffectsPlayer
              profile={profile}
              knobs={own.knobs}
              tempo={props.tempo}
              rootMidi={props.rootMidi}
              subLevel={own.level}
              subMute={own.mute}
              plug={plug}
            />
          )}
        </Match>
        <Match
          when={
            !isEffects(own.profile) && isDrumMachine(own.profile)
              ? own.profile
              : undefined
          }
          keyed
        >
          {(profile) => (
            <DrumMachine
              profile={profile}
              knobs={own.knobs}
              plug={plug}
              trigger={(node) => {
                setKick(() => node)
                return () => setKick(undefined)
              }}
            />
          )}
        </Match>
      </Switch>
    )
  }

  const Strip = (own: { part: Part }): JSX.Element => (
    <Show when={props.rig.parts[own.part]}>
      {(part) => {
        // Memoize primitives so unchanged channels never re-trigger safeRamp.
        const level = createMemo(() => part().channel.level)
        const pan = createMemo(() => part().channel.pan)
        const mute = createMemo(
          () =>
            part().channel.mute || (props.mutedParts?.has(own.part) ?? false)
        )
        const solo = createMemo(
          () => props.soloPart !== null && props.soloPart === own.part
        )
        const subMute = createMemo(() => {
          if (props.soloPart !== undefined && props.soloPart !== null) {
            return props.soloPart !== own.part
          }
          return mute()
        })
        const duck = createMemo(() => part().channel.duck)
        const reverbSend = createMemo(() => part().channel.sends.reverb)
        const delaySend = createMemo(() => part().channel.sends.delay)
        const plateSend = createMemo(() => part().channel.sends.plate)
        const sends = createMemo(() => ({
          reverb: reverbSend() ?? -Infinity,
          plate: plateSend() ?? -Infinity,
          delay: delaySend() ?? -Infinity,
        }))
        const eq = createMemo(() => part().channel.eq)
        const grit = createMemo(() => part().channel.grit ?? 0)
        const crush = createMemo(() => part().channel.crush ?? 0)
        const inserts = createMemo(() => part().channel.inserts, {
          equals: sameInserts,
        })
        const renderRack = () => (
          <ChannelFxRack
            inserts={inserts()}
            eq={eq()}
            allowChorus={own.part === 'chords'}
            tempo={props.tempo}
          >
            <Show when={part().profile}>
              {(profile) => (
                <Player
                  part={own.part}
                  profile={profile()}
                  knobs={part().knobs}
                  level={level()}
                  mute={subMute()}
                />
              )}
            </Show>
          </ChannelFxRack>
        )
        return (
          <Channel
            name={own.part}
            level={level()}
            pan={pan()}
            mute={mute()}
            solo={solo()}
            sends={sends()}
          >
            <Ducker depth={duck()} by={kick()}>
              {own.part === 'bass' ? (
                <ParallelGrit grit={grit()}>{renderRack()}</ParallelGrit>
              ) : own.part === 'drums' ? (
                <ParallelCrush crush={crush()}>{renderRack()}</ParallelCrush>
              ) : (
                renderRack()
              )}
            </Ducker>
          </Channel>
        )
      }}
    </Show>
  )

  const LayerStrip = (own: { name: string }): JSX.Element => (
    <Show when={props.rig.layers?.[own.name]}>
      {(layer) => {
        const level = createMemo(() => layer().channel.level)
        const pan = createMemo(() => layer().channel.pan)
        const mute = createMemo(
          () =>
            layer().channel.mute ||
            (props.mutedParts?.has(layer().role) ?? false)
        )
        const solo = createMemo(
          () => props.soloPart !== null && props.soloPart === layer().role
        )
        const subMute = createMemo(() => {
          if (props.soloPart !== undefined && props.soloPart !== null) {
            return props.soloPart !== layer().role
          }
          return mute()
        })
        const duck = createMemo(() => layer().channel.duck)
        const reverbSend = createMemo(() => layer().channel.sends.reverb)
        const delaySend = createMemo(() => layer().channel.sends.delay)
        const plateSend = createMemo(() => layer().channel.sends.plate)
        const sends = createMemo(() => ({
          reverb: reverbSend() ?? -Infinity,
          plate: plateSend() ?? -Infinity,
          delay: delaySend() ?? -Infinity,
        }))
        const eq = createMemo(() => layer().channel.eq)
        const grit = createMemo(() => layer().channel.grit ?? 0)
        const crush = createMemo(() => layer().channel.crush ?? 0)
        const inserts = createMemo(() => layer().channel.inserts, {
          equals: sameInserts,
        })
        const renderLayerRack = () => (
          <ChannelFxRack
            inserts={inserts()}
            eq={eq()}
            allowChorus={layer().role === 'chords'}
            tempo={props.tempo}
          >
            <Show when={layer().profile}>
              {(profile) => (
                <Player
                  part={layer().role}
                  profile={profile()}
                  knobs={layer().knobs}
                  level={level()}
                  mute={subMute()}
                  transpose={layer().transpose}
                />
              )}
            </Show>
          </ChannelFxRack>
        )
        return (
          <Channel
            name={own.name}
            level={level()}
            pan={pan()}
            mute={mute()}
            solo={solo()}
            sends={sends()}
          >
            <Ducker depth={duck()} by={kick()}>
              {layer().role === 'bass' ? (
                <ParallelGrit grit={grit()}>{renderLayerRack()}</ParallelGrit>
              ) : layer().role === 'drums' ? (
                <ParallelCrush crush={crush()}>
                  {renderLayerRack()}
                </ParallelCrush>
              ) : (
                renderLayerRack()
              )}
            </Ducker>
          </Channel>
        )
      }}
    </Show>
  )

  const masterProfile = createMemo(() => props.rig.masterProfile)
  const tapeDrive = createMemo(() => masterProfile()?.tapeDrive ?? 0.22)
  const ceilingDb = createMemo(() => masterProfile()?.ceilingDb)
  const limiterEnabled = createMemo(() => masterProfile()?.limiter)
  const warmthLowpassHz = createMemo(() => {
    const hz = masterProfile()?.warmthLowpassHz
    if (hz === null) return 22_000
    return hz ?? TAPE_WARMTH_HZ
  })
  const compressorSpec = createMemo(() => {
    const comp = masterProfile()?.compressor
    if (comp === null) {
      return { threshold: 0, ratio: 1, attack: 0.02, release: 0.18 }
    }
    return {
      threshold: comp?.thresholdDb ?? -14,
      ratio: comp?.ratio ?? 2.5,
      attack: comp?.attackSec ?? 0.02,
      release: comp?.releaseSec ?? 0.18,
    }
  })
  const reverbHighpassHz = createMemo(
    () => masterProfile()?.reverbHighpassHz ?? REVERB_FROM
  )
  const hasDeckIsolator = createOneWayLatch(() => props.deckState !== undefined)

  const ProgramBus = () => (
    <>
      <For each={groupNames()}>
        {(name) => (
          <Group name={name} level={props.rig.groups[name]?.level}>
            <Strips group={name} />
          </Group>
        )}
      </For>
      <Strips />
    </>
  )

  return (
    <Console>
      <Master
        level={props.rig.master.level}
        tapeDrive={tapeDrive()}
        ceiling={ceilingDb()}
        limiter={limiterEnabled()}
      >
        <Compressor
          threshold={compressorSpec().threshold}
          ratio={compressorSpec().ratio}
          attack={compressorSpec().attack}
          release={compressorSpec().release}
        >
          <Filter type="lowpass" frequency={warmthLowpassHz()} Q={0.5}>
            <MasterBusProvider>
              <Reverb
                decay={untrack(() => props.rig.returns.reverb.decay)}
                wet={1}
                onReady={() => props.onReady?.()}
              >
                <Filter type="highpass" frequency={reverbHighpassHz()}>
                  <PreDelay seconds={0.032}>
                    <Return
                      name="reverb"
                      level={props.rig.returns.reverb.level}
                    />
                  </PreDelay>
                </Filter>
              </Reverb>
              <Reverb
                decay={untrack(() => props.rig.returns.plate?.decay ?? 1.1)}
                wet={1}
              >
                <Filter type="highpass" frequency={reverbHighpassHz()}>
                  <PreDelay seconds={0.02}>
                    <Return
                      name="plate"
                      level={props.rig.returns.plate?.level ?? -6}
                    />
                  </PreDelay>
                </Filter>
              </Reverb>
              <Channel
                name="delay"
                soloSafe={true}
                level={props.delayDuck ? -48 : props.rig.returns.delay.level}
                sends={{ reverb: props.rig.returns.delay.reverb }}
              >
                <Filter type="lowpass" frequency={5000} Q={0.7}>
                  <Filter type="highpass" frequency={400} Q={0.7}>
                    <PingPongDelay
                      delayTime={stepsToSeconds(props.rig.returns.delay.steps)}
                      maxDelay={LONGEST_DELAY}
                      feedback={
                        props.delayDuck ? 0 : props.rig.returns.delay.feedback
                      }
                      wet={1}
                    >
                      <Return name="delay" />
                    </PingPongDelay>
                  </Filter>
                </Filter>
              </Channel>
              <Show when={hasDeckIsolator()} fallback={<ProgramBus />}>
                <DeckIsolator
                  low={props.deckState?.low ?? DEFAULT_DECK_STATE.low}
                  mid={props.deckState?.mid ?? DEFAULT_DECK_STATE.mid}
                  high={props.deckState?.high ?? DEFAULT_DECK_STATE.high}
                  colorFilter={
                    props.deckState?.colorFilter ??
                    DEFAULT_DECK_STATE.colorFilter
                  }
                  gain={props.deckState?.gain ?? DEFAULT_DECK_STATE.gain}
                >
                  <ProgramBus />
                </DeckIsolator>
              </Show>
            </MasterBusProvider>
          </Filter>
        </Compressor>
      </Master>
      {props.children}
    </Console>
  )
}
