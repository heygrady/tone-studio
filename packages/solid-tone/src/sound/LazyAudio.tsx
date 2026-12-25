import { AudioSession } from '@heygrady/tone-core'
import {
  type Component,
  createEffect,
  createSignal,
  Errored,
  onCleanup,
  Show,
} from 'solid-js'

export interface LazyAudioProps {
  /** Imports the component that holds your sounds, as its default export. */
  load: () => Promise<{ default: Component }>
  /** Silences everything. Nothing is downloaded while this is true. */
  muted?: boolean
  /** Called once if audio cannot be used. The default warns in the console. */
  onError?: (error: unknown) => void
}

/**
 * Loads and starts audio on the first key press, click or touch. Mount it once.
 *
 * Browsers block sound until then, so Tone.js and your sounds are not part of
 * the first page load. If audio fails, the page carries on in silence.
 *
 * @example
 * ```tsx
 * <LazyAudio load={() => import('./Sounds')} muted={muted()} />
 * ```
 */
export const LazyAudio: Component<LazyAudioProps> = (props) => {
  const importAudio = async () => {
    const [{ LiveAudio }, { default: Sounds }] = await Promise.all([
      import('./LiveAudio.js'),
      props.load(),
    ])
    return () => (
      <LiveAudio session={session} muted={props.muted ?? false}>
        <Sounds />
      </LiveAudio>
    )
  }

  const [Audio, setAudio] = createSignal<Component | null>(null)
  const session = new AudioSession({
    load: async () => {
      const loaded = await importAudio()
      setAudio(() => loaded)
    },
    onError: (error) => {
      setAudio(null)
      if (props.onError !== undefined) props.onError(error)
      else console.warn('Audio is unavailable:', error)
    },
  })
  onCleanup(() => session.dispose())
  createEffect(
    () => props.muted ?? false,
    (muted) => session.setMuted(muted)
  )

  const Failed = (failure: { error: unknown }) => {
    createEffect(
      () => failure.error,
      // Outside the effect, so that an error in `onError` cannot stop the page.
      (error) => queueMicrotask(() => session.fail(error))
    )
    return null
  }

  return (
    <Errored fallback={(error) => <Failed error={error()} />}>
      <Show when={Audio()} keyed>
        {(Loaded) => <Loaded />}
      </Show>
    </Errored>
  )
}
