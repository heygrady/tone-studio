/**
 * MIDI Controller (CC) numbers
 *
 * Standard MIDI Control Change (CC) controller numbers as defined in the MIDI specification.
 * Reference: https://www.midi.org/specifications-old/item/table-3-control-change-messages-data-bytes-2
 */

/**
 * Standard MIDI CC (Control Change) numbers
 *
 * Enum of standard MIDI controller numbers for Control Change messages.
 * Values range from 0-127, though not all are assigned.
 *
 * @example
 * ```typescript
 * import { MidiCC } from '@heygrady/tone-midi'
 *
 * // Modulation wheel
 * const modWheelCC = MidiCC.ModWheel  // 1
 *
 * // Volume
 * const volumeCC = MidiCC.Volume  // 7
 *
 * // Sustain pedal
 * const sustainCC = MidiCC.Sustain  // 64
 * ```
 */
export enum MidiCC {
  // ===== 0-31: MSB (Most Significant Byte) for 14-bit controllers =====

  /** Bank Select (MSB) - Selects sound bank */
  BankSelect = 0,

  /** Modulation Wheel (MSB) - Vibrato/tremolo depth */
  ModWheel = 1,

  /** Breath Controller (MSB) - Breath pressure for wind controllers */
  BreathController = 2,

  /** Undefined CC 3 */
  Undefined3 = 3,

  /** Foot Controller (MSB) - Foot pedal controller */
  FootController = 4,

  /** Portamento Time (MSB) - Time for pitch glide between notes */
  PortamentoTime = 5,

  /** Data Entry (MSB) - For RPN/NRPN parameter editing */
  DataEntry = 6,

  /** Channel Volume (MSB) - Main volume control */
  Volume = 7,

  /** Balance (MSB) - Stereo balance */
  Balance = 8,

  /** Undefined CC 9 */
  Undefined9 = 9,

  /** Pan (MSB) - Stereo pan position */
  Pan = 10,

  /** Expression (MSB) - Secondary volume control */
  Expression = 11,

  /** Effect Control 1 (MSB) - General purpose effect */
  EffectControl1 = 12,

  /** Effect Control 2 (MSB) - General purpose effect */
  EffectControl2 = 13,

  /** Undefined CC 14 */
  Undefined14 = 14,

  /** Undefined CC 15 */
  Undefined15 = 15,

  /** General Purpose Controller 1 (MSB) */
  GeneralPurpose1 = 16,

  /** General Purpose Controller 2 (MSB) */
  GeneralPurpose2 = 17,

  /** General Purpose Controller 3 (MSB) */
  GeneralPurpose3 = 18,

  /** General Purpose Controller 4 (MSB) */
  GeneralPurpose4 = 19,

  // CC 20-31: Undefined or less commonly used MSB controllers

  // ===== 32-63: LSB (Least Significant Byte) for 14-bit controllers =====
  // These provide fine resolution when paired with CC 0-31
  // Not individually enumerated as they mirror 0-31

  /** Bank Select (LSB) */
  BankSelectLSB = 32,

  /** Modulation Wheel (LSB) */
  ModWheelLSB = 33,

  /** Volume (LSB) */
  VolumeLSB = 39,

  /** Pan (LSB) */
  PanLSB = 42,

  // ===== 64-69: Switches (On/Off) =====

  /** Sustain Pedal (Damper) - 0-63=Off, 64-127=On */
  Sustain = 64,

  /** Portamento On/Off - 0-63=Off, 64-127=On */
  Portamento = 65,

  /** Sostenuto Pedal - 0-63=Off, 64-127=On */
  Sostenuto = 66,

  /** Soft Pedal - 0-63=Off, 64-127=On */
  SoftPedal = 67,

  /** Legato Footswitch - 0-63=Off, 64-127=On */
  Legato = 68,

  /** Hold 2 - 0-63=Off, 64-127=On */
  Hold2 = 69,

  // ===== 70-79: Sound Controllers =====

  /** Sound Variation / Sound Controller 1 */
  SoundVariation = 70,

  /** Timbre / Harmonic Content / Sound Controller 2 */
  Timbre = 71,

  /** Release Time / Sound Controller 3 */
  ReleaseTime = 72,

  /** Attack Time / Sound Controller 4 */
  AttackTime = 73,

  /** Brightness / Sound Controller 5 */
  Brightness = 74,

  /** Decay Time / Sound Controller 6 */
  DecayTime = 75,

  /** Vibrato Rate / Sound Controller 7 */
  VibratoRate = 76,

  /** Vibrato Depth / Sound Controller 8 */
  VibratoDepth = 77,

  /** Vibrato Delay / Sound Controller 9 */
  VibratoDelay = 78,

  /** Sound Controller 10 */
  SoundController10 = 79,

  // ===== 80-83: General Purpose Controllers =====

  /** General Purpose Controller 5 */
  GeneralPurpose5 = 80,

  /** General Purpose Controller 6 */
  GeneralPurpose6 = 81,

  /** General Purpose Controller 7 */
  GeneralPurpose7 = 82,

  /** General Purpose Controller 8 */
  GeneralPurpose8 = 83,

  /** Portamento Control - Source note for portamento */
  PortamentoControl = 84,

  // CC 85-90: Undefined

  // ===== 91-95: Effect Depth =====

  /** Effects 1 Depth (Reverb Send Level) */
  ReverbLevel = 91,

  /** Effects 2 Depth (Tremolo Level) */
  TremoloLevel = 92,

  /** Effects 3 Depth (Chorus Level) */
  ChorusLevel = 93,

  /** Effects 4 Depth (Detune Level) */
  DetuneLevel = 94,

  /** Effects 5 Depth (Phaser Level) */
  PhaserLevel = 95,

  // ===== 96-97: Data Increment/Decrement =====

  /** Data Increment - Increment RPN/NRPN value */
  DataIncrement = 96,

  /** Data Decrement - Decrement RPN/NRPN value */
  DataDecrement = 97,

  // ===== 98-101: NRPN/RPN (Registered/Non-Registered Parameters) =====

  /** Non-Registered Parameter Number (LSB) */
  NRPN_LSB = 98,

  /** Non-Registered Parameter Number (MSB) */
  NRPN_MSB = 99,

  /** Registered Parameter Number (LSB) */
  RPN_LSB = 100,

  /** Registered Parameter Number (MSB) */
  RPN_MSB = 101,

  // CC 102-119: Undefined

  // ===== 120-127: Channel Mode Messages =====

  /** All Sound Off - Immediately silence all sound */
  AllSoundOff = 120,

  /** Reset All Controllers - Reset all controllers to default */
  ResetAllControllers = 121,

  /** Local Control On/Off - 0=Off, 127=On */
  LocalControl = 122,

  /** All Notes Off - Release all notes (respects sustain) */
  AllNotesOff = 123,

  /** Omni Mode Off (+ All Notes Off) */
  OmniModeOff = 124,

  /** Omni Mode On (+ All Notes Off) */
  OmniModeOn = 125,

  /** Mono Mode On (Poly Mode Off) - Value = number of channels */
  MonoModeOn = 126,

  /** Poly Mode On (Mono Mode Off) */
  PolyModeOn = 127,
}
