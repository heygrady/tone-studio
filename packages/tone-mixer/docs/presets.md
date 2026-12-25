# Instrument presets

84 instruments as plain data: 24 drums, 12 basses, 12 leads, 28 pads and 8 arps. Import them from `@heygrady/tone-mixer/presets`. They are not in the main entry, because names such as `MacroName` are too general to share it.

A preset describes a sound and how it sits in a mix. It holds no functions and no timing, so it can be saved as JSON.

## Write a preset

Copy the one that is most like it. Then:

1. **ID**: `category.family.variant` in lowercase, such as `drums.kick.miami`. The first part is the preset's `category`. IDs do not change, because songs refer to them.
2. **Engine and options**: a Tone.js instrument and its constructor options. Drums use a `sustain` of 0, so that they end by themselves.
3. **Voices**: `monophonic` for drums, basses, leads and arps. `polyphonic` with `maxVoices` for pads, which use 4 to 6. Each voice costs CPU. Only `MonoSynth` and `FMSynth` can use `portamento`.
4. **Mix**: a volume, and sends from 0 to 1 for `reverb`, `chorus` and `delay`. Kicks set `sidechain.isSource`, and basses set `sidechain.isTarget`.
5. **Effects**: put space on the sends. `chain` is for effects that are part of the character, such as a filter or distortion.
6. **Macros**: up to six knobs with fixed names: `timbre`, `decay`, `color`, `space`, `expression`, `tension`. Each points at a value, such as `options.envelope.decay` or `chain.0.options.frequency`, and has a `min` and a `max`. Use the `exponential` taper for frequencies.
7. **List it**: export it from its folder's `index.ts`, and add it to `registry.ts`.

## Checking

`validatePreset(input)` takes anything, for example a file that someone wrote by hand. It does not change the input.

- `errors`: the preset cannot be used. A field is missing, or the engine cannot do what is asked.
- `warnings`: a number was out of range, and was moved to the nearest value that is allowed.
- `normalizedPreset`: a clean copy, when there are no errors.

`getInstrumentOptions(preset)` turns a preset into constructor options. `resolveMacro` turns the position of a knob, from 0 to 1, into a value.
