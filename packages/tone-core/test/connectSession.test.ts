// @vitest-environment jsdom
import * as Tone from 'tone'
import { afterEach, expect, it, vi } from 'vite-plus/test'
import { AudioSession, play, registerPlayer } from '../src/index.js'
import { connectSession } from '../src/nodes/index.js'

const setState = (state: AudioContextState) => {
  const context = Tone.getContext()
  vi.spyOn(context, 'state', 'get').mockReturnValue(state)
  context.rawContext.dispatchEvent(new Event('statechange'))
}

afterEach(() => vi.restoreAllMocks())

it('starts audio on a gesture, and follows what the browser does with it', async () => {
  const resume = vi
    .spyOn(Tone.getContext(), 'resume')
    .mockImplementation(async () => setState('running'))
  const player = { play: vi.fn(), start: vi.fn(), stop: vi.fn() }
  const forget = registerPlayer('beep', player)
  let disconnect = () => {}
  const session = new AudioSession({
    load: async () => {
      disconnect = connectSession(session)
    },
    onError: vi.fn(),
  })

  play('beep')
  expect(player.play).not.toHaveBeenCalled()

  window.dispatchEvent(new KeyboardEvent('keydown'))
  await vi.waitFor(() => expect(resume).toHaveBeenCalled())
  await vi.waitFor(() => {
    play('beep')
    expect(player.play).toHaveBeenCalledOnce()
  })

  setState('suspended')
  play('beep')
  expect(player.play).toHaveBeenCalledOnce()

  setState('running')
  play('beep')
  expect(player.play).toHaveBeenCalledTimes(2)

  disconnect()
  play('beep')
  expect(player.play).toHaveBeenCalledTimes(2)
  session.dispose()
  forget()
})
