/**
 * Everything you put in JSX, and the hooks that go with it. This entry loads
 * Tone.js. In a page that has to appear quickly, import it only from the file
 * that `LazyAudio` loads.
 *
 * @packageDocumentation
 */

export * from './analysis/index.js'
export {
  useAudioStarted,
  useMasterVolume,
  useSetMasterVolume,
  useStartAudio,
} from './context/CoreContext.js'
export * from './core/AudioRoot.js'
export * from './core/Channel.js'
export * from './core/Destination.js'
export * from './core/Gain.js'
export * from './effect/index.js'
export * from './hooks/useInstrumentControl.js'
export * from './hooks/useSourceControl.js'
export * from './instrument/index.js'
export * from './sound/renderOffline.js'
export * from './sound/SafeOutput.js'
export * from './sound/Sound.js'
export * from './source/index.js'
