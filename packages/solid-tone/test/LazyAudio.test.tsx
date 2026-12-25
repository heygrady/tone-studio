// @vitest-environment jsdom
import { type AudioSession, registerPlayer } from '@heygrady/tone-core'
import { type JSX, render } from '@solidjs/web'
import {
  children,
  type Component,
  createEffect,
  createSignal,
  flush,
  onSettled,
} from 'solid-js'
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test'
import { hold, LazyAudio, play, release } from '../src/index.js'

/** Stands in for the browser's audio, which needs speakers and a real gesture. */
const browser = vi.hoisted(() => ({
  session: undefined as AudioSession | undefined,
  allows: true,
  starts: 0,
}))
vi.mock('../src/sound/LiveAudio.js', () => ({
  LiveAudio: (props: { session: AudioSession; children: JSX.Element }) => {
    const sounds = children(() => props.children)
    createEffect(
      () => {
        sounds()
        return props.session
      },
      (session) => {
        browser.session = session
        session.attach(async () => {
          browser.starts++
          if (!browser.allows) throw new Error('Not allowed')
          session.setRunning(true)
        })
      }
    )
    return <>{sounds()}</>
  },
}))

const player = { play: vi.fn(), start: vi.fn(), stop: vi.fn() }
const Sounds: Component = () => {
  onSettled(() => registerPlayer('beep', player))
  return null
}
const load = vi.fn(async () => ({ default: Sounds }))
const [muted, setMuted] = createSignal(false)
const mute = (next: boolean) => {
  setMuted(next)
  flush()
}
const onError = vi.fn()
let unmount = () => {}

const press = () => window.dispatchEvent(new KeyboardEvent('keydown'))
const started = () =>
  vi.waitFor(() => expect(browser.starts).toBeGreaterThan(0))
const setHidden = (hidden: boolean) => {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden)
  document.dispatchEvent(new Event('visibilitychange'))
}

beforeEach(() => {
  browser.allows = true
  browser.starts = 0
  mute(false)
  unmount = render(
    () => <LazyAudio load={load} muted={muted()} onError={onError} />,
    document.createElement('div')
  )
})
afterEach(() => {
  unmount()
  release('beep')
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

it('loads nothing before the first gesture, and loads once after it', async () => {
  play('beep')
  expect(load).not.toHaveBeenCalled()

  press()
  press()
  await started()
  play('beep')
  expect(load).toHaveBeenCalledOnce()
  expect(player.play).toHaveBeenCalledOnce()
})

it('starts even if the page stops the key event', async () => {
  const input = document.body.appendChild(document.createElement('input'))
  input.addEventListener('keydown', (event) => event.stopPropagation())
  input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }))

  await started()
  expect(load).toHaveBeenCalledOnce()
  input.remove()
})

it('tries again on the next gesture when the browser refuses', async () => {
  browser.allows = false
  press()
  await started()
  play('beep')
  expect(player.play).not.toHaveBeenCalled()

  browser.allows = true
  press()
  play('beep')
  expect(player.play).toHaveBeenCalledOnce()
  expect(onError).not.toHaveBeenCalled()
})

it('starts a sound that was held before audio was ready', async () => {
  hold('beep')
  press()
  await started()

  expect(player.start).toHaveBeenCalledOnce()
  expect(player.play).not.toHaveBeenCalled()
})

it('downloads nothing while muted, and starts when unmuted', async () => {
  mute(true)
  press()
  expect(load).not.toHaveBeenCalled()

  mute(false)
  await started()
  play('beep')
  expect(player.play).toHaveBeenCalledOnce()
})

it.each([
  ['the tab is hidden', () => setHidden(true), () => setHidden(false)],
  ['sound is muted', () => mute(true), () => mute(false)],
  [
    'the browser suspends audio',
    () => browser.session?.setRunning(false),
    () => browser.session?.setRunning(true),
  ],
])('goes quiet while %s, then resumes held sounds', async (_, off, on) => {
  press()
  await started()
  hold('beep')
  off()
  play('beep')
  expect(player.stop).toHaveBeenCalledOnce()
  expect(player.play).not.toHaveBeenCalled()

  on()
  expect(player.start).toHaveBeenCalledTimes(2)
})

it('stays quiet and reports once when the sounds cannot load', async () => {
  load.mockRejectedValueOnce(new Error('Offline'))
  press()
  await vi.waitFor(() => expect(onError).toHaveBeenCalledOnce())

  press()
  play('beep')
  expect(load).toHaveBeenCalledOnce()
  expect(player.play).not.toHaveBeenCalled()
})

it('stays quiet and reports once when the sounds cannot mount', async () => {
  load.mockResolvedValueOnce({
    default: () => {
      throw new Error('No Web Audio')
    },
  })
  press()
  await vi.waitFor(() => expect(onError).toHaveBeenCalledOnce())

  expect(() => play('beep')).not.toThrow()
})
