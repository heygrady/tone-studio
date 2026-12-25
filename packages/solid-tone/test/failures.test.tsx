// @vitest-environment jsdom
/**
 * Solid 2 stops every update on the page when an effect throws outside an
 * `<Errored>`. A sound that fails must never do that.
 */
import { render } from '@solidjs/web'
import {
  type Component,
  createEffect,
  createSignal,
  flush,
  Show,
} from 'solid-js'
import * as Tone from 'tone'
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test'
import { AudioRoot, Filter, Sound, Synth } from '../src/components.js'
import { LazyAudio } from '../src/index.js'

const [score, setScore] = createSignal(0)
const [cutoff, setCutoff] = createSignal<number | string>(1000)
const onError = vi.fn()
const error = vi.spyOn(console, 'error').mockImplementation(() => {})
vi.spyOn(console, 'warn').mockImplementation(() => {})

const page = document.createElement('div')
let unmount = () => {}
let mounted = vi.fn()

/** Show a page with these sounds, and wait until they have mounted or failed. */
const showPage = async (Sounds: Component) => {
  const load = async () => ({
    default: () => {
      mounted()
      return <Sounds />
    },
  })
  unmount = render(
    () => (
      <>
        <p>{score()}</p>
        <LazyAudio load={load} onError={onError} />
      </>
    ),
    page
  )
  window.dispatchEvent(new KeyboardEvent('keydown'))
  await vi.waitFor(() => expect(mounted).toHaveBeenCalled())
}
/** Show a page that mounts these sounds itself, with nothing around them. */
const showBarePage = async (Sounds: Component) => {
  unmount = render(
    () => (
      <>
        <p>{score()}</p>
        <AudioRoot>
          <Sounds />
        </AudioRoot>
      </>
    ),
    page
  )
  flush()
}
/** The page draws a new score, in this update and in the ones after it. */
const expectPageGoesOn = async () => {
  for (let update = 0; update < 2; update++) {
    const next = setScore((before) => before + 1)
    await Promise.resolve()
    expect(page.textContent).toBe(String(next))
  }
}

beforeEach(() => {
  mounted = vi.fn()
  setScore(0)
  setCutoff(1000)
  flush()
})
afterEach(() => {
  unmount()
  vi.clearAllMocks()
})

it('goes on when a sound cannot be made', async () => {
  await showPage(() => (
    <Sound id="bad">{() => <Filter frequency="not a note" />}</Sound>
  ))
  await vi.waitFor(() => expect(onError).toHaveBeenCalledOnce())

  await expectPageGoesOn()
})

it.each([
  ['with LazyAudio', showPage],
  ['without LazyAudio', showBarePage],
])('goes on when a sound refuses a new setting, %s', async (_, show) => {
  await show(() => (
    <Sound id="zap">
      {() => (
        <Filter frequency={cutoff()}>
          <Synth />
        </Filter>
      )}
    </Sound>
  ))
  setCutoff('not a note')
  flush()

  expect(error).toHaveBeenCalled()
  expect(onError).not.toHaveBeenCalled()
  await expectPageGoesOn()
})

it('goes on when an effect next to the sounds throws', async () => {
  await showPage(() => {
    createEffect(cutoff, () => {
      throw new Error('Broken effect')
    })
    return null
  })
  await vi.waitFor(() => expect(onError).toHaveBeenCalledOnce())

  await expectPageGoesOn()
})

it('goes on when the page cannot handle the error either', async () => {
  const uncaught = vi.fn()
  process.once('uncaughtException', uncaught)
  onError.mockImplementationOnce(() => {
    throw new Error('Broken handler')
  })
  await showPage(() => {
    throw new Error('Broken sound')
  })
  await vi.waitFor(() => expect(onError).toHaveBeenCalledOnce())

  await expectPageGoesOn()
})

it.each([
  ['with LazyAudio', showPage],
  ['without LazyAudio', showBarePage],
])('goes on when a node is broken, %s', async (_, show) => {
  for (const method of ['connect', 'disconnect', 'dispose'] as const) {
    vi.spyOn(Tone.Synth.prototype, method).mockImplementation(() => {
      throw new Error(`Cannot ${method}`)
    })
  }
  await show(() => (
    <Show when={score() < 100}>
      <Sound id="zap">{() => <Synth />}</Sound>
    </Show>
  ))
  await expectPageGoesOn()

  setScore(100)
  await expectPageGoesOn()
  expect(onError).not.toHaveBeenCalled()
})
