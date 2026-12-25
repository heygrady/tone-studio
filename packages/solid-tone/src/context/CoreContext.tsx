import { safeRamp, watchAudio } from '@heygrady/tone-core/nodes'
import {
  type Accessor,
  createContext,
  createSignal,
  onCleanup,
  type ParentComponent,
  useContext,
} from 'solid-js'
import * as Tone from 'tone'

interface CoreContextValue {
  audioStarted: Accessor<boolean>
  masterVolume: Accessor<number>
  startAudio: () => Promise<void>
  setMasterVolume: (db: number) => void
}

const CoreContext = createContext<CoreContextValue | null>(null)

/** What `AudioRoot` tells its children about audio as a whole. */
export const CoreProvider: ParentComponent = (props) => {
  const [audioStarted, setAudioStarted] = createSignal(false)
  const [masterVolume, setVolume] = createSignal(0)

  const audio = watchAudio(setAudioStarted)
  onCleanup(audio.stop)

  const value: CoreContextValue = {
    audioStarted,
    masterVolume,
    startAudio: async () => {
      if (!audioStarted()) await audio.start()
    },
    setMasterVolume: (db) => {
      safeRamp(Tone.getDestination().volume, db, 0.1)
      setVolume(db)
    },
  }

  return <CoreContext value={value}>{props.children}</CoreContext>
}

function useCore(): CoreContextValue {
  const core = useContext(CoreContext)
  if (core === null) {
    throw new Error('Audio hooks must be used within AudioRoot')
  }
  return core
}

/**
 * Whether sound can be heard right now. Starting needs a user gesture, and the
 * browser may suspend audio again later, for example during a phone call.
 */
export const useAudioStarted = (): Accessor<boolean> => useCore().audioStarted

/** The master volume in dB. */
export const useMasterVolume = (): Accessor<number> => useCore().masterVolume

/** Starts audio. Call it from a click, key press or touch. */
export const useStartAudio = (): (() => Promise<void>) => useCore().startAudio

/** Sets the master volume in dB, without a click. */
export const useSetMasterVolume = (): ((db: number) => void) =>
  useCore().setMasterVolume
