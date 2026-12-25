export type TriggerEvent = {
  type: string
  trackId: string
  note?: number | string | undefined
  velocity?: number | undefined
  duration?: string | number | undefined
  time?: number | undefined
}

// Sequencer harness types
export type SequencerTestControls = {
  startAudio: () => Promise<void>
  enableEffect: () => void
  emit: () => void
  getTriggered: () => TriggerEvent[]
  reset: () => void
}
export type SequencerHarnessWindow = { testControls: SequencerTestControls }
