/**
 * The console of the studio: channels, groups, returns, master, game bus,
 * and adaptive DSP control primitives.
 *
 * @packageDocumentation
 */

export {
  computeDuganGains,
  createStemRider,
  type Iso226Contour,
  iso226ContourDb,
  type StemRider,
  type StemRiderOptions,
} from './adaptive/index.js'
export {
  Channel,
  type ChannelProps,
  Console,
  ConsoleEq,
  type ConsoleEqProps,
  type ConsoleEqSettings,
  type ConsoleValue,
  createMeter,
  Ducker,
  type DuckerProps,
  GameMixBus,
  type GameMixBusProps,
  Group,
  type GroupProps,
  MASTER,
  Master,
  type MasterProps,
  type Meter,
  ParallelCrush,
  type ParallelCrushProps,
  ParallelGrit,
  type ParallelGritProps,
  PauseMuffle,
  type PauseMuffleProps,
  PreDelay,
  type PreDelayProps,
  type Reading,
  Return,
  type ReturnProps,
  type StripProps,
  useConsole,
} from './console/index.js'
