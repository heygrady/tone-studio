// @vitest-environment jsdom
import * as Tone from 'tone'
import { afterEach, expect, it, vi } from 'vite-plus/test'
import { pitchAt } from '../../../test/levels.ts'
import {
  AudioSession,
  hold,
  play,
  registerPlayer,
  release,
} from '../src/index.js'
import { connectSession, watchAudio } from '../src/nodes/index.js'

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

it('starts a held sound only when Tone.js is ready for it', async () => {
  // Many browsers say that audio runs a moment before the event, on which
  // Tone.js replaces every signal. A note planned in between could go wrong.
  const context = Tone.getContext()
  vi.spyOn(context, 'state', 'get').mockReturnValue('suspended')
  const player = { play: vi.fn(), start: vi.fn(), stop: vi.fn() }
  const forget = registerPlayer('engine', player)
  const session = new AudioSession({ load: async () => {}, onError: vi.fn() })
  const disconnect = connectSession(session)
  const resume = vi.spyOn(context, 'resume').mockImplementation(async () => {
    vi.spyOn(context, 'state', 'get').mockReturnValue('running')
  })

  hold('engine')
  window.dispatchEvent(new KeyboardEvent('keydown'))
  await resume.mock.results[0]?.value
  await Promise.resolve()
  expect(player.start).not.toHaveBeenCalled()

  setState('running')
  expect(player.start).toHaveBeenCalledOnce()

  release('engine')
  disconnect()
  session.dispose()
  forget()
})

it('sounds the same after audio was interrupted', async () => {
  const context = new Tone.Context()
  const before = Tone.getContext()
  Tone.setContext(context)
  const raw = context.rawContext as unknown as AudioContext
  await raw.suspend()
  const engine = new Tone.Oscillator(220, 'sine').start()
  const ear = raw.createAnalyser()
  ear.fftSize = 4096
  Tone.connect(engine, ear)
  const pitch = async () => {
    await new Promise((resolve) => setTimeout(resolve, 200))
    const samples = new Float32Array(ear.fftSize)
    ear.getFloatTimeDomainData(samples)
    return pitchAt(samples, 0, raw.sampleRate)
  }

  const audio = watchAudio(() => {})
  await audio.start()
  expect(await pitch()).toBeCloseTo(220, 0)

  for (let call = 0; call < 4; call++) {
    await raw.suspend()
    await raw.resume()
  }
  expect(await pitch()).toBeCloseTo(220, 0)

  audio.stop()
  Tone.setContext(before)
  await context.close()
})
