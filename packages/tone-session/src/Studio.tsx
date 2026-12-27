import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import {
  Clock,
  createPatchBay,
  type PatchBay,
  type Playable,
  Sequencer,
  useStep,
} from '@heygrady/tone-sequencer'
import type { JSX } from '@solidjs/web'
import { createContext, createMemo, useContext } from 'solid-js'
import { moodsAt, phrasePhaseAt, turnKnobs } from './mixEngineer.js'
import { RigConsole } from './RigConsole.js'
import { longest, type Session } from './session.js'

export interface StudioProps {
  /** The music and the equipment. A change is heard at once */
  session: Session
  /** Whether the clips play. Keys can be played at any time */
  playing?: boolean | undefined
  /** Start the clips again at the end. Default true */
  loop?: boolean | undefined
  /** Called when the reverb has made its room. Until then it is silent */
  onReady?: (() => void) | undefined
  children?: JSX.Element
}

const PatchBayContext = createContext<Playable>()

/** Where a keyboard inside the studio sends its MIDI. */
export const usePatchBay = (): Playable => useContext(PatchBayContext)

function StudioRoom(props: {
  session: Session
  loop?: boolean | undefined
  onReady?: (() => void) | undefined
  patchBay: PatchBay
  children?: JSX.Element
}): JSX.Element {
  const step = useStep()
  const steps = createMemo(() => longest(props.session.clips) * STEPS_PER_BAR)
  const rig = createMemo(() => {
    const currentStep = step()
    const moods = moodsAt(props.session.moods, currentStep % (steps() || 1))
    return turnKnobs(
      props.session.rig,
      moods,
      moods === undefined ? undefined : phrasePhaseAt(currentStep)
    )
  })

  return (
    <RigConsole
      rig={rig()}
      tempo={props.session.tempo}
      patchBay={props.patchBay}
      onReady={props.onReady}
    >
      <Sequencer
        clips={props.session.clips}
        to={props.patchBay}
        loop={props.loop}
      />
      {props.children}
    </RigConsole>
  )
}

/**
 * Every box of the studio, plugged together as a session says. It connects to
 * what is around it: the speakers of an `AudioRoot`, or a tape machine.
 *
 * What is inside it can use `usePatchBay` to play, and `useConsole` to measure.
 */
export function Studio(props: StudioProps): JSX.Element {
  const patchBay = createPatchBay()

  return (
    <PatchBayContext value={patchBay}>
      <Clock tempo={props.session.tempo} playing={props.playing}>
        <StudioRoom
          session={props.session}
          loop={props.loop}
          onReady={props.onReady}
          patchBay={patchBay}
        >
          {props.children}
        </StudioRoom>
      </Clock>
    </PatchBayContext>
  )
}
