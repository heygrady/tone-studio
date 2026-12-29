/**
 * Zero-dependency Rust/WASM polyphonic synthesizer cores for Node, browsers,
 * and `AudioWorkletGlobalScope`, plus the Tone.js `Instrument` adapter.
 *
 * Inside an `AudioWorkletProcessor`, import from
 * `@heygrady/tone-rack-wasm/worklet` so `tone` is never pulled into
 * `AudioWorkletGlobalScope`.
 *
 * @packageDocumentation
 */

export {
  computeWasmVoiceNormDb,
  type CreateWasmSynthOptions,
  createWasmSynth,
  isMonoWasmCore,
  prepareWasmSynthEngine,
  type PrepareWasmSynthEngineOptions,
  resolveWasmKnobValue,
  resolveWasmMaxVoices,
  selectWasmCore,
  WASM_CORE_GAIN_OFFSET_DB,
  WASM_CORE_PROFILE_MAP,
  WASM_PROFILE_PRESETS,
  WASM_SYNTH_BUNDLE_BYTES,
  WASM_SYNTH_BUNDLE_LABEL,
  type WasmInstrument,
  type WasmKnob,
  type WasmMidiEvent,
  type WasmProfilePreset,
  type WasmSynthFactory,
  type WasmSynthProfileLike,
  type WorkletNodeLike,
} from './createWasmSynth.js'
export {
  createToneSynthWorkletClass,
  loadWasmSynth,
  type LoadWasmSynthOptions,
  WASM_SYNTH_CORE_ID,
  WASM_SYNTH_CORES,
  WASM_SYNTH_EXTRA_PARAMS,
  WASM_SYNTH_PARAM_ID,
  WASM_SYNTH_PARAMS,
  type WasmSynthAnyParam,
  type WasmSynthCore,
  type WasmSynthCoreName,
  type WasmSynthExports,
  type WasmSynthExtraParam,
  type WasmSynthParam,
  type WorkletMessage,
  type WorkletProcessorLike,
} from './worklet.js'
