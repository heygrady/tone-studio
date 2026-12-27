// @vitest-environment jsdom
import type { Midi } from '@heygrady/tone-midi'
import { createSignal, flush } from 'solid-js'
import { getContext } from 'tone'
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test'
import { mount } from '../../../test/mount.ts'
import {
  createKeyboard,
  createPatchBay,
  type Keyboard,
  useComputerKeys,
} from '../src/index.js'

vi.mock('tone', async (original) => ({
  ...(await original()),
  immediate: () => 1.5,
}))
/** What the browser does with the audio of the page. */
const setAudio = (state: AudioContextState) => {
  const context = getContext()
  vi.spyOn(context, 'state', 'get').mockReturnValue(state)
  context.rawContext.dispatchEvent(new Event('statechange'))
}

let sent: Midi[]
let keyboard: Keyboard
let unmount: () => void
const [lowest, setLowest] = createSignal(36)

beforeEach(() => {
  sent = []
  setAudio('running')
  setLowest(36)
  unmount = mount(() => {
    keyboard = createKeyboard({ play: (midi) => sent.push(midi) }, () => 'bass')
    useComputerKeys(keyboard, lowest)
  })
})
afterEach(() => unmount())

const key = (type: 'keydown' | 'keyup', code: string, more = {}) =>
  window.dispatchEvent(new KeyboardEvent(type, { code, ...more }))
const short = () => sent.map(({ kind, note }) => [kind, note])

it('plays the bass while a key is down', () => {
  key('keydown', 'KeyD')
  key('keydown', 'KeyD', { repeat: true })
  flush()
  expect(sent).toEqual([
    { kind: 'on', part: 'bass', at: 1.5, note: 40, loudness: 100 },
  ])
  expect([...keyboard.held()]).toEqual([40])

  key('keyup', 'KeyD')
  flush()
  expect(sent.at(-1)).toEqual({ kind: 'off', part: 'bass', at: 1.5, note: 40 })
  expect([...keyboard.held()]).toEqual([])
})

it('ends the note that a key began, also in another octave', () => {
  key('keydown', 'KeyA')
  setLowest(48)
  flush()
  key('keyup', 'KeyA')

  expect(short()).toEqual([
    ['on', 36],
    ['off', 36],
  ])
})

it('waits with a key until the browser has started audio', () => {
  setAudio('suspended')
  key('keydown', 'KeyA')
  key('keydown', 'KeyG')
  key('keyup', 'KeyG')
  expect(sent).toEqual([])

  setAudio('running')
  expect(short()).toEqual([['on', 36]])
  key('keyup', 'KeyA')
  expect(short()).toEqual([
    ['on', 36],
    ['off', 36],
  ])
})

it.each([
  [
    'the window loses the keyboard',
    () => window.dispatchEvent(new Event('blur')),
  ],
  ['Command is pressed', () => key('keydown', 'MetaLeft', { metaKey: true })],
  ['it goes away', () => unmount()],
])('ends every note when %s', (_, happen) => {
  key('keydown', 'KeyA')
  key('keydown', 'KeyG')
  happen()

  expect(short()).toEqual([
    ['on', 36],
    ['on', 43],
    ['off', 36],
    ['off', 43],
  ])
})

it('sends each part to its own instrument, and survives a broken one', () => {
  const failure = vi.spyOn(console, 'error').mockImplementation(() => {})
  const heard: Midi[] = []
  const patchBay = createPatchBay()
  const unplug = patchBay.plug('bass', { play: (midi) => heard.push(midi) })
  patchBay.plug('lead', {
    play: () => {
      throw new Error('broken')
    },
  })
  const on = { kind: 'on', at: 0, note: 40, loudness: 100 } as const

  for (const part of ['bass', 'lead', 'lead', 'arp'] as const) {
    patchBay.play({ ...on, part })
  }
  expect(heard).toEqual([{ ...on, part: 'bass' }])
  expect(failure).toHaveBeenCalledOnce()

  unplug()
  patchBay.play({ ...on, part: 'bass' })
  expect(heard).toHaveLength(1)
})
