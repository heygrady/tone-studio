#![no_std]

use core::panic::PanicInfo;
use core::ptr::addr_of;
use core::ptr::addr_of_mut;

#[panic_handler]
fn panic(_info: &PanicInfo) -> ! {
    loop {}
}

pub const MAX_VOICES: usize = 16;
pub const MAX_BLOCK_FRAMES: usize = 128;
pub const SUPERSAW_OSCS: usize = 7;
pub const PLUCK_MAX_VOICES: usize = 6;
pub const PLUCK_BUF_LEN: usize = 1024;
const PLUCK_BUF_MASK: usize = PLUCK_BUF_LEN - 1;

const CORE_VA_SUPERSAW: u32 = 0;
const CORE_FM_DX: u32 = 1;
const CORE_WAVETABLE: u32 = 2;
const CORE_MONO_BASS: u32 = 3;
const CORE_MONO_LEAD: u32 = 4;
const CORE_PLUCKED_STRING: u32 = 5;
const CORE_DRAWBAR_ORGAN: u32 = 6;

const DRAWBAR_COUNT: usize = 9;
// Harmonics expressed as integer multiples of the 0.5x sub-octave phase accumulator:
// 16' (1x), 5 1/3' (3x), 8' (2x), 4' (4x), 2 2/3' (6x), 2' (8x), 1 3/5' (10x), 1 1/3' (12x), 1' (16x)
const DRAWBAR_SUB_MULTS: [f32; DRAWBAR_COUNT] = [1.0, 3.0, 2.0, 4.0, 6.0, 8.0, 10.0, 12.0, 16.0];
// 5 curated registrations interpolated smoothly by `color`:
// 0.00 = Jazz/Warm (88 8000 000)
// 0.25 = Pink Floyd Ballad/Breathe (88 8400 000)
// 0.50 = Full Rock B3 (88 8864 200)
// 0.75 = Disco Gospel Stab (88 8888 888)
// 1.00 = Farfisa Combo Reed (00 8486 468)
const DRAWBAR_PRESETS: [[f32; DRAWBAR_COUNT]; 5] = [
    [1.00, 1.00, 1.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00],
    [1.00, 1.00, 1.00, 0.50, 0.00, 0.00, 0.00, 0.00, 0.00],
    [1.00, 1.00, 1.00, 1.00, 0.75, 0.50, 0.25, 0.00, 0.00],
    [1.00, 1.00, 1.00, 1.00, 1.00, 1.00, 1.00, 1.00, 1.00],
    [0.00, 0.00, 1.00, 0.50, 1.00, 0.75, 0.50, 0.75, 1.00],
];

const PARAM_TONE: u32 = 0;
const PARAM_DECAY: u32 = 1;
const PARAM_COLOR: u32 = 2;
const PARAM_SPACE: u32 = 3;
const PARAM_RESONANCE: u32 = 4;
const PARAM_ATTACK: u32 = 5;
const PARAM_SUSTAIN: u32 = 6;
const PARAM_FILTER_ENV: u32 = 7;
const PARAM_GLIDE: u32 = 8;
const PARAM_VIBRATO: u32 = 9;
const PARAM_VIBRATO_DELAY: u32 = 10;
const PARAM_VELOCITY_FILTER: u32 = 11;
const PARAM_PITCH_ENV: u32 = 12;
const PARAM_DRIFT: u32 = 13;
const PARAM_HIGHPASS: u32 = 14;
const PARAM_SUB: u32 = 15;
const PARAM_COUNT: usize = 16;

const MONO_STACK_CAP: usize = 8;

const SUPERSAW_DETUNE: [f32; SUPERSAW_OSCS] = [
    -0.11002313,
    -0.06288439,
    -0.01952356,
    0.0,
    0.01991221,
    0.06216538,
    0.10745242,
];

const SUPERSAW_PAN: [f32; SUPERSAW_OSCS] = [-0.95, -0.6, -0.25, 0.0, 0.25, 0.6, 0.95];

const SUPERSAW_GAIN: [f32; SUPERSAW_OSCS] = [0.42, 0.55, 0.68, 0.95, 0.68, 0.55, 0.42];

const STAGE_IDLE: u8 = 0;
const STAGE_ATTACK: u8 = 1;
const STAGE_DECAY: u8 = 2;
const STAGE_SUSTAIN: u8 = 3;
const STAGE_RELEASE: u8 = 4;

#[inline(always)]
fn clamp(x: f32, lo: f32, hi: f32) -> f32 {
    if x < lo {
        lo
    } else if x > hi {
        hi
    } else {
        x
    }
}

#[inline(always)]
fn wrap01(x: f32) -> f32 {
    let f = x - (x as i32 as f32);
    if f < 0.0 {
        f + 1.0
    } else {
        f
    }
}

/// Fast sine approximation over phase in `[0, 1)` turns (~0.001 max error).
#[inline(always)]
fn fast_sin_turns(turns: f32) -> f32 {
    let t = wrap01(turns);
    let x = if t < 0.5 { t * 2.0 } else { (t - 0.5) * 2.0 };
    // Parabolic sine with precision correction on [0, 1] -> [0, pi].
    let y = 4.0 * x * (1.0 - x);
    let y_abs = if y < 0.0 { -y } else { y };
    let refined = 0.225 * (y * y_abs - y) + y;
    if t < 0.5 {
        refined
    } else {
        -refined
    }
}

#[inline(always)]
fn fast_tanh(x: f32) -> f32 {
    if x <= -3.0 {
        -1.0
    } else if x >= 3.0 {
        1.0
    } else {
        let x2 = x * x;
        x * (27.0 + x2) / (27.0 + 9.0 * x2)
    }
}

/// Fast 2^x approximation for pitch calculation (`midi_to_hz`).
#[inline(always)]
fn fast_pow2(x: f32) -> f32 {
    let i = if x >= 0.0 {
        x as i32
    } else {
        let t = x as i32;
        if (t as f32) == x {
            t
        } else {
            t - 1
        }
    };
    let f = x - (i as f32);
    // Cubic minimax approximation of 2^f on [0, 1].
    let poly = 1.0 + f * (0.6931472 + f * (0.2402265 + f * 0.0558011));
    let bits = (((i + 127).clamp(1, 254)) as u32) << 23;
    poly * f32::from_bits(bits)
}

#[inline(always)]
fn midi_to_hz(midi: u32) -> f32 {
    let note = clamp(midi as f32, 0.0, 127.0);
    440.0 * fast_pow2((note - 69.0) * (1.0 / 12.0))
}

#[inline(always)]
fn poly_blep(t: f32, dt: f32) -> f32 {
    if t < dt {
        let x = t / dt;
        x + x - x * x - 1.0
    } else if t > 1.0 - dt {
        let x = (t - 1.0) / dt;
        x * x + x + x + 1.0
    } else {
        0.0
    }
}

/// 4-frame band-limited wavetable morph (sine -> triangle -> saw -> pulse).
#[inline(always)]
fn wavetable_sample(phase: f32, dt: f32, morph: f32) -> f32 {
    let s = fast_sin_turns(phase);
    let tri = if phase < 0.25 {
        phase * 4.0
    } else if phase < 0.75 {
        2.0 - phase * 4.0
    } else {
        phase * 4.0 - 4.0
    };
    let saw = 2.0 * phase - 1.0 - poly_blep(phase, dt);
    let pulse = (if phase < 0.35 { 0.85 } else { -0.85 })
        + poly_blep(phase, dt)
        - poly_blep(wrap01(phase + 0.65), dt);

    let m = clamp(morph, 0.0, 1.0) * 3.0;
    if m < 1.0 {
        s + (tri - s) * m
    } else if m < 2.0 {
        let u = m - 1.0;
        tri + (saw - tri) * u
    } else {
        let u = m - 2.0;
        saw + (pulse - saw) * u
    }
}

#[derive(Copy, Clone)]
struct Voice {
    stage: u8,
    note: u32,
    velocity: f32,
    freq: f32,
    current_freq: f32,
    env: f32,
    mod_env1: f32,
    mod_env2: f32,
    note_age: f32,
    lfo_phase: f32,
    drift_phase: f32,
    pitch_env: f32,
    trigger_seq: u32,
    phases: [f32; SUPERSAW_OSCS],
    sub_phase: f32,
    fm_feedback: f32,
    // 2 cascaded 2-pole ZDF/TPT lowpass states per channel (24dB/oct).
    lp_l: [f32; 4],
    lp_r: [f32; 4],
}

impl Voice {
    const fn new() -> Self {
        Self {
            stage: STAGE_IDLE,
            note: 0,
            velocity: 0.0,
            freq: 220.0,
            current_freq: 220.0,
            env: 0.0,
            mod_env1: 0.0,
            mod_env2: 0.0,
            note_age: 0.0,
            lfo_phase: 0.0,
            drift_phase: 0.0,
            pitch_env: 0.0,
            trigger_seq: 0,
            phases: [0.0; SUPERSAW_OSCS],
            sub_phase: 0.0,
            fm_feedback: 0.0,
            lp_l: [0.0; 4],
            lp_r: [0.0; 4],
        }
    }
}

#[derive(Copy, Clone)]
struct PluckVoiceState {
    write_idx: usize,
    lp_state: f32,
    ap_x1: f32,
    ap_y1: f32,
    dc_x1: f32,
    dc_y1: f32,
    eq_ic1: f32,
    eq_ic2: f32,
    exc_lp: f32,
    excite_pos: usize,
    excite_len: usize,
    excite_gain: f32,
    rng: u32,
}

impl PluckVoiceState {
    const fn new() -> Self {
        Self {
            write_idx: 0,
            lp_state: 0.0,
            ap_x1: 0.0,
            ap_y1: 0.0,
            dc_x1: 0.0,
            dc_y1: 0.0,
            eq_ic1: 0.0,
            eq_ic2: 0.0,
            exc_lp: 0.0,
            excite_pos: 0,
            excite_len: 0,
            excite_gain: 1.0,
            rng: 0x9E37_79B9,
        }
    }

    #[inline(always)]
    fn next_noise(&mut self) -> f32 {
        let mut x = self.rng;
        x ^= x << 13;
        x ^= x >> 17;
        x ^= x << 5;
        if x == 0 {
            x = 0x6D2B_79F5;
        }
        self.rng = x;
        ((x as i32) as f32) * (1.0 / 2147483648.0)
    }
}

static mut PLUCK_BUFS: [[f32; PLUCK_BUF_LEN]; PLUCK_MAX_VOICES] =
    [[0.0; PLUCK_BUF_LEN]; PLUCK_MAX_VOICES];
static mut PLUCK_STATE: [PluckVoiceState; PLUCK_MAX_VOICES] =
    [PluckVoiceState::new(); PLUCK_MAX_VOICES];

struct SynthState {
    sample_rate: f32,
    inv_sample_rate: f32,
    core_id: u32,
    max_voices: usize,
    seq: u32,
    organ_perc_arm: bool,
    // Parameters in [0, 1] with per-parameter linear ramp smoothing.
    params: [f32; PARAM_COUNT],
    param_targets: [f32; PARAM_COUNT],
    param_steps: [f32; PARAM_COUNT],
    param_ramp_frames: [u32; PARAM_COUNT],
    // Cascaded 2-pole master highpass states per channel (12dB/oct, bypassed when highpass == 0).
    hp_l: [f32; 2],
    hp_r: [f32; 2],
    mono_stack: [u32; MONO_STACK_CAP],
    mono_stack_len: usize,
    voices: [Voice; MAX_VOICES],
}

const DEFAULT_PARAMS: [f32; PARAM_COUNT] = [
    0.65, // PARAM_TONE
    0.45, // PARAM_DECAY
    0.55, // PARAM_COLOR
    0.70, // PARAM_SPACE
    0.25, // PARAM_RESONANCE
    0.15, // PARAM_ATTACK
    0.62, // PARAM_SUSTAIN
    0.45, // PARAM_FILTER_ENV
    0.00, // PARAM_GLIDE
    0.00, // PARAM_VIBRATO
    0.35, // PARAM_VIBRATO_DELAY
    0.40, // PARAM_VELOCITY_FILTER
    0.00, // PARAM_PITCH_ENV
    0.00, // PARAM_DRIFT
    0.00, // PARAM_HIGHPASS (0 = bypassed)
    0.00, // PARAM_SUB (0 = disabled)
];

impl SynthState {
    const fn new() -> Self {
        Self {
            sample_rate: 44100.0,
            inv_sample_rate: 1.0 / 44100.0,
            core_id: CORE_VA_SUPERSAW,
            max_voices: 8,
            seq: 0,
            organ_perc_arm: true,
            params: DEFAULT_PARAMS,
            param_targets: DEFAULT_PARAMS,
            param_steps: [0.0; PARAM_COUNT],
            param_ramp_frames: [0; PARAM_COUNT],
            hp_l: [0.0; 2],
            hp_r: [0.0; 2],
            mono_stack: [0; MONO_STACK_CAP],
            mono_stack_len: 0,
            voices: [Voice::new(); MAX_VOICES],
        }
    }

    #[inline(always)]
    fn param(&self, id: u32) -> f32 {
        self.params[id as usize]
    }

    fn init(&mut self, sample_rate: f32, core_id: u32, max_voices: u32) {
        let sr = if sample_rate >= 8000.0 && sample_rate <= 192000.0 {
            sample_rate
        } else {
            44100.0
        };
        self.sample_rate = sr;
        self.inv_sample_rate = 1.0 / sr;
        self.core_id = if core_id <= CORE_DRAWBAR_ORGAN {
            core_id
        } else {
            CORE_VA_SUPERSAW
        };
        self.max_voices = if self.core_id == CORE_PLUCKED_STRING {
            (max_voices as usize).clamp(1, PLUCK_MAX_VOICES)
        } else {
            (max_voices as usize).clamp(1, MAX_VOICES)
        };
        self.seq = 0;
        self.organ_perc_arm = true;
        self.param_targets = self.params;
        self.param_steps = [0.0; PARAM_COUNT];
        self.param_ramp_frames = [0; PARAM_COUNT];
        self.hp_l = [0.0; 2];
        self.hp_r = [0.0; 2];
        self.mono_stack = [0; MONO_STACK_CAP];
        self.mono_stack_len = 0;
        for v in self.voices.iter_mut() {
            *v = Voice::new();
        }
        unsafe {
            let bufs = &mut *addr_of_mut!(PLUCK_BUFS);
            let states = &mut *addr_of_mut!(PLUCK_STATE);
            for i in 0..PLUCK_MAX_VOICES {
                bufs[i] = [0.0; PLUCK_BUF_LEN];
                states[i] = PluckVoiceState::new();
            }
        }
    }

    fn alloc_voice(&mut self) -> usize {
        // 1. Idle voice
        for i in 0..self.max_voices {
            if self.voices[i].stage == STAGE_IDLE {
                return i;
            }
        }
        // 2. Oldest released voice
        let mut best_idx = 0;
        let mut best_seq = u32::MAX;
        let mut found_released = false;
        for i in 0..self.max_voices {
            if self.voices[i].stage == STAGE_RELEASE && self.voices[i].trigger_seq < best_seq {
                best_seq = self.voices[i].trigger_seq;
                best_idx = i;
                found_released = true;
            }
        }
        if found_released {
            return best_idx;
        }
        // 3. Quietest active voice
        let mut quiet_idx = 0;
        let mut quiet_env = f32::MAX;
        for i in 0..self.max_voices {
            if self.voices[i].env < quiet_env {
                quiet_env = self.voices[i].env;
                quiet_idx = i;
            }
        }
        if quiet_env < 0.08 {
            return quiet_idx;
        }
        // 4. Oldest active voice
        let mut old_idx = 0;
        let mut old_seq = u32::MAX;
        for i in 0..self.max_voices {
            if self.voices[i].trigger_seq < old_seq {
                old_seq = self.voices[i].trigger_seq;
                old_idx = i;
            }
        }
        old_idx
    }

    fn mono_stack_remove(&mut self, note: u32) {
        let mut write = 0usize;
        for read in 0..self.mono_stack_len {
            if self.mono_stack[read] != note {
                self.mono_stack[write] = self.mono_stack[read];
                write += 1;
            }
        }
        self.mono_stack_len = write;
    }

    fn mono_stack_push(&mut self, note: u32) {
        self.mono_stack_remove(note);
        if self.mono_stack_len >= MONO_STACK_CAP {
            for i in 1..MONO_STACK_CAP {
                self.mono_stack[i - 1] = self.mono_stack[i];
            }
            self.mono_stack_len = MONO_STACK_CAP - 1;
        }
        self.mono_stack[self.mono_stack_len] = note;
        self.mono_stack_len += 1;
    }

    fn note_on(&mut self, midi_note: u32, velocity: f32) {
        let note = midi_note.min(127);
        let vel = clamp(velocity, 0.01, 1.0);
        self.seq = self.seq.wrapping_add(1);

        if self.core_id == CORE_MONO_LEAD || self.core_id == CORE_MONO_BASS {
            self.mono_stack_push(note);
            let use_glide = self.param(PARAM_GLIDE) > 0.0;
            let v = &mut self.voices[0];
            let legato_overlap = v.stage != STAGE_IDLE && v.stage != STAGE_RELEASE;
            v.note = note;
            v.velocity = vel;
            v.freq = midi_to_hz(note);
            v.trigger_seq = self.seq;
            if legato_overlap {
                // Fingered legato: glide pitch without retriggering amp/filter envelopes.
                if !use_glide {
                    v.current_freq = v.freq;
                }
            } else {
                // Detached attack: snap pitch cleanly and retrigger envelopes.
                v.current_freq = v.freq;
                if v.stage == STAGE_IDLE {
                    v.env = 0.0;
                }
                v.stage = STAGE_ATTACK;
                v.mod_env1 = 1.0;
                v.mod_env2 = 1.0;
                v.note_age = 0.0;
                v.lfo_phase = 0.0;
                v.pitch_env = 1.0;
                let seed_phase = ((self.seq.wrapping_mul(2654435761)) as f32) * (1.0 / 4294967296.0);
                v.drift_phase = seed_phase;
                v.sub_phase = seed_phase;
                for osc in 0..SUPERSAW_OSCS {
                    v.phases[osc] = wrap01(seed_phase + (osc as f32) * 0.142857);
                }
                v.lp_l = [0.0; 4];
                v.lp_r = [0.0; 4];
            }
            return;
        }

        if self.core_id == CORE_PLUCKED_STRING {
            // For sustained legato lead (glide > 0 & sustain > 0.65), reuse an active held voice
            // ONLY if it has already completed its initial exciter burst (i.e. string is ringing,
            // not a simultaneous chord hit on the same tick).
            let mut legato_idx: Option<usize> = None;
            if self.param(PARAM_GLIDE) > 0.0 && self.param(PARAM_SUSTAIN) > 0.65 {
                let mut best_seq = 0u32;
                for i in 0..self.max_voices {
                    let stg = self.voices[i].stage;
                    let already_ringing = unsafe {
                        let st = &(*addr_of!(PLUCK_STATE))[i];
                        st.excite_pos >= st.excite_len && st.excite_len > 0
                    };
                    if already_ringing
                        && stg != STAGE_IDLE
                        && stg != STAGE_RELEASE
                        && self.voices[i].trigger_seq >= best_seq
                    {
                        best_seq = self.voices[i].trigger_seq;
                        legato_idx = Some(i);
                    }
                }
            }
            let (idx, is_legato) = match legato_idx {
                Some(i) => (i, true),
                None => (self.alloc_voice().min(PLUCK_MAX_VOICES - 1), false),
            };
            let v = &mut self.voices[idx];
            v.note = note;
            v.velocity = vel;
            v.freq = midi_to_hz(note);
            v.trigger_seq = self.seq;
            if !is_legato {
                v.stage = STAGE_ATTACK;
                v.env = 0.0;
                v.current_freq = v.freq;
                v.mod_env1 = 1.0;
                v.mod_env2 = 1.0;
                v.note_age = 0.0;
                v.lfo_phase = 0.0;
                v.pitch_env = 1.0;
                let seed = self.seq.wrapping_mul(2654435761) ^ note.wrapping_mul(40503) | 1;
                v.drift_phase = (seed as f32) * (1.0 / 4294967296.0);
                v.sub_phase = v.drift_phase;
                let period = clamp(self.sample_rate / v.freq.max(30.0), 12.0, (PLUCK_BUF_LEN - 6) as f32);
                let excite_len = clamp(period * (0.45 + 0.45 * (1.0 - self.params[PARAM_TONE as usize])), 16.0, 180.0) as usize;
                unsafe {
                    let buf = &mut (*addr_of_mut!(PLUCK_BUFS))[idx];
                    for s in buf.iter_mut() {
                        *s = 0.0;
                    }
                    let st = &mut (*addr_of_mut!(PLUCK_STATE))[idx];
                    *st = PluckVoiceState::new();
                    st.excite_len = excite_len;
                    st.excite_gain = 1.65;
                    st.rng = seed;
                }
            } else {
                // Fingered hammer-on / pull-off: keep waveguide ringing, inject tiny soft thump.
                v.pitch_env = 0.25;
                unsafe {
                    let st = &mut (*addr_of_mut!(PLUCK_STATE))[idx];
                    st.excite_pos = 0;
                    st.excite_len = 24;
                    st.excite_gain = 0.16;
                }
            }
            return;
        }

        let organ_fire_perc = if self.core_id == CORE_DRAWBAR_ORGAN {
            let fire = self.organ_perc_arm;
            self.organ_perc_arm = false;
            fire
        } else {
            false
        };

        let idx = self.alloc_voice();
        let use_glide = self.param(PARAM_GLIDE) > 0.0;
        let v = &mut self.voices[idx];
        let was_active = v.stage != STAGE_IDLE;
        v.stage = STAGE_ATTACK;
        v.note = note;
        v.velocity = vel;
        v.freq = midi_to_hz(v.note);
        if !use_glide || !was_active {
            v.current_freq = v.freq;
        }
        v.mod_env1 = 1.0;
        v.mod_env2 = 1.0;
        v.note_age = 0.0;
        v.lfo_phase = 0.0;
        v.pitch_env = 1.0;
        v.trigger_seq = self.seq;
        // Scatter initial oscillator phases deterministically to avoid sharp DC clicks.
        if !use_glide || !was_active {
            let seed_phase = ((self.seq.wrapping_mul(2654435761)) as f32) * (1.0 / 4294967296.0);
            v.drift_phase = wrap01(seed_phase + (idx as f32) * 0.173);
            v.sub_phase = v.drift_phase;
            for osc in 0..SUPERSAW_OSCS {
                v.phases[osc] = wrap01(seed_phase + (osc as f32) * 0.142857);
            }
            v.fm_feedback = if self.core_id == CORE_DRAWBAR_ORGAN {
                if organ_fire_perc { 1.0 } else { 0.0 }
            } else {
                0.0
            };
            v.lp_l = [0.0; 4];
            v.lp_r = [0.0; 4];
        } else if self.core_id == CORE_DRAWBAR_ORGAN {
            v.fm_feedback = if organ_fire_perc { 1.0 } else { 0.0 };
        }
    }

    fn note_off(&mut self, midi_note: u32) {
        let note = midi_note.min(127);
        if self.core_id == CORE_MONO_LEAD || self.core_id == CORE_MONO_BASS {
            self.mono_stack_remove(note);
            if self.mono_stack_len > 0 {
                let prev_note = self.mono_stack[self.mono_stack_len - 1];
                let use_glide = self.param(PARAM_GLIDE) > 0.0;
                let v = &mut self.voices[0];
                v.note = prev_note;
                v.freq = midi_to_hz(prev_note);
                if !use_glide {
                    v.current_freq = v.freq;
                }
            } else {
                let v = &mut self.voices[0];
                if v.stage != STAGE_IDLE {
                    v.stage = STAGE_RELEASE;
                }
            }
            return;
        }
        for i in 0..self.max_voices {
            let v = &mut self.voices[i];
            if v.stage != STAGE_IDLE && v.stage != STAGE_RELEASE && v.note == note {
                v.stage = STAGE_RELEASE;
            }
        }
    }

    fn all_notes_off(&mut self) {
        self.mono_stack_len = 0;
        self.organ_perc_arm = true;
        for i in 0..self.max_voices {
            if self.voices[i].stage != STAGE_IDLE {
                self.voices[i].stage = STAGE_RELEASE;
            }
        }
    }

    fn set_param(&mut self, param_id: u32, value: f32) {
        let idx = param_id as usize;
        if idx >= PARAM_COUNT {
            return;
        }
        let v = clamp(value, 0.0, 1.0);
        self.params[idx] = v;
        self.param_targets[idx] = v;
        self.param_steps[idx] = 0.0;
        self.param_ramp_frames[idx] = 0;
    }

    fn set_param_ramp(&mut self, param_id: u32, value: f32, duration_sec: f32) {
        let idx = param_id as usize;
        if idx >= PARAM_COUNT {
            return;
        }
        let target = clamp(value, 0.0, 1.0);
        if !(duration_sec > 0.0001) {
            self.set_param(param_id, target);
            return;
        }
        let frames = (duration_sec * self.sample_rate) as u32;
        if frames <= 1 {
            self.set_param(param_id, target);
            return;
        }
        let cur = self.params[idx];
        self.param_targets[idx] = target;
        self.param_steps[idx] = (target - cur) / (frames as f32);
        self.param_ramp_frames[idx] = frames;
    }

    fn get_param(&self, param_id: u32) -> f32 {
        let idx = param_id as usize;
        if idx < PARAM_COUNT {
            self.params[idx]
        } else {
            0.0
        }
    }

    fn advance_param_ramps(&mut self, frames: usize) {
        let step_u32 = frames as u32;
        for idx in 0..PARAM_COUNT {
            let rem = self.param_ramp_frames[idx];
            if rem == 0 {
                continue;
            }
            if step_u32 >= rem {
                self.params[idx] = self.param_targets[idx];
                self.param_steps[idx] = 0.0;
                self.param_ramp_frames[idx] = 0;
            } else {
                self.params[idx] = clamp(
                    self.params[idx] + self.param_steps[idx] * (step_u32 as f32),
                    0.0,
                    1.0,
                );
                self.param_ramp_frames[idx] = rem - step_u32;
            }
        }
    }

    fn active_voices(&self) -> u32 {
        let mut count = 0u32;
        for i in 0..self.max_voices {
            if self.voices[i].stage != STAGE_IDLE {
                count += 1;
            }
        }
        count
    }

    #[inline(always)]
    fn ladder_filter(states: &mut [f32; 4], input: f32, g: f32, k: f32) -> f32 {
        let fb = k * states[3];
        let x = fast_tanh(input - fb);
        let mut s = x;
        for stage in states.iter_mut() {
            let v = (s - *stage) * g;
            let y = v + *stage;
            *stage = y + v;
            s = y;
        }
        s
    }

    fn render(&mut self, frames: usize, out_l: &mut [f32; MAX_BLOCK_FRAMES], out_r: &mut [f32; MAX_BLOCK_FRAMES]) {
        let n = frames.min(MAX_BLOCK_FRAMES);
        if n > 0 {
            self.advance_param_ramps(n);
        }
        let inv_sr = self.inv_sample_rate;
        let core_id = self.core_id;

        let tone = self.param(PARAM_TONE);
        let decay = self.param(PARAM_DECAY);
        let color = self.param(PARAM_COLOR);
        let spread = self.param(PARAM_SPACE);
        let resonance = self.param(PARAM_RESONANCE);
        let attack = self.param(PARAM_ATTACK);
        let sustain_level = self.param(PARAM_SUSTAIN);
        let filter_env = self.param(PARAM_FILTER_ENV);
        let glide = self.param(PARAM_GLIDE);
        let vibrato = self.param(PARAM_VIBRATO);
        let vibrato_delay = self.param(PARAM_VIBRATO_DELAY);
        let vel_filter_amt = self.param(PARAM_VELOCITY_FILTER);
        let pitch_env = self.param(PARAM_PITCH_ENV);
        let drift = self.param(PARAM_DRIFT);
        let highpass = self.param(PARAM_HIGHPASS);
        let sub_level = self.param(PARAM_SUB);

        // Envelope rates derived from attack, decay, and sustain params.
        // Attack maps exponentially from 2ms (0.0) to ~750ms (1.0).
        let attack_sec = 0.002 * fast_pow2(attack * 8.55);
        let attack_inc = inv_sr / attack_sec;
        let decay_sec = 0.08 + decay * 1.4;
        let release_sec = 0.06 + decay * 1.2;
        let decay_coeff = 1.0 - (inv_sr / decay_sec).min(0.5);
        let release_inc = inv_sr / release_sec;
        let filter_env_depth = filter_env * 1.8;
        let use_glide = glide > 0.0;
        let glide_sec = 0.005 + glide * 0.175;
        let glide_coeff = (inv_sr / glide_sec).min(1.0);

        // Cutoff frequency (160 Hz -> 14 kHz exponential feel).
        let cutoff_hz = 160.0 * fast_pow2(tone * 6.45);
        let g_base = clamp(cutoff_hz * 3.14159265 * inv_sr, 0.005, 0.48);
        let k = resonance * 2.8;

        let detune_amt = 0.03 + color * 0.22;
        let vib_depth = vibrato * 0.28; // up to ~28 cents (0.28 semitones)
        let vib_delay_sec = 0.04 + vibrato_delay * 0.51; // 40ms..550ms
        let drift_depth = drift * 0.08; // up to ±8 cents
        let pitch_env_depth = pitch_env * 2.0; // up to +2 semitones lip-bite/zap
        let block_sec = (n as f32) * inv_sr;
        let vib_lfo_block_inc = 5.4 * block_sec;
        let drift_lfo_block_inc = 0.41 * block_sec;
        let pitch_env_block_decay = fast_pow2(-block_sec * (1.0 / (0.035 * 0.6931472)));
        let pitch_mod_active =
            vib_depth > 0.0001 || drift_depth > 0.0001 || pitch_env_depth > 0.0001;

        for i in 0..n {
            out_l[i] = 0.0;
            out_r[i] = 0.0;
        }

        let is_mono = core_id == CORE_MONO_LEAD || core_id == CORE_MONO_BASS;
        let norm = if is_mono {
            0.95
        } else {
            1.0 / ((self.max_voices as f32 * 0.45).max(1.0))
        };
        let voice_limit = if is_mono { 1 } else { self.max_voices };

        // Precompute interpolated 9-drawbar registration once per block for drawbar-organ.
        let mut drawbar_gains = [0.0f32; DRAWBAR_COUNT];
        if core_id == CORE_DRAWBAR_ORGAN {
            let pos = color * 4.0;
            let idx0 = (pos as usize).min(3);
            let frac = pos - (idx0 as f32);
            let p0 = &DRAWBAR_PRESETS[idx0];
            let p1 = &DRAWBAR_PRESETS[idx0 + 1];
            let mut sum_w = 0.0f32;
            for d in 0..DRAWBAR_COUNT {
                let w = p0[d] + (p1[d] - p0[d]) * frac;
                drawbar_gains[d] = w;
                sum_w += w;
            }
            let inv_norm = if sum_w > 0.01 {
                1.0 / (sum_w * 0.55 + 0.85)
            } else {
                0.5
            };
            for d in 0..DRAWBAR_COUNT {
                drawbar_gains[d] *= inv_norm;
            }
        }

        for vi in 0..voice_limit {
            let v = &mut self.voices[vi];
            if v.stage == STAGE_IDLE {
                continue;
            }
            let target_freq = v.freq;
            let vel = v.velocity;
            let vel_filt_mult = clamp(1.0 + (vel - 0.5) * 1.4 * vel_filter_amt, 0.45, 1.9);

            // Control-rate pitch modulation (once per 128-frame block = ~2.7ms, zero per-sample cost).
            let pitch_mult = if pitch_mod_active {
                let mut semis = 0.0;
                if vib_depth > 0.0001 && v.note_age > vib_delay_sec {
                    let t = clamp((v.note_age - vib_delay_sec) * (1.0 / 0.30), 0.0, 1.0);
                    let onset = t * t * (3.0 - 2.0 * t);
                    semis += vib_depth * onset * fast_sin_turns(v.lfo_phase);
                }
                if drift_depth > 0.0001 {
                    semis += drift_depth * fast_sin_turns(v.drift_phase);
                }
                if pitch_env_depth > 0.0001 && v.pitch_env > 0.001 {
                    semis += pitch_env_depth * v.pitch_env;
                }
                v.note_age += block_sec;
                v.lfo_phase = wrap01(v.lfo_phase + vib_lfo_block_inc);
                v.drift_phase = wrap01(v.drift_phase + drift_lfo_block_inc);
                v.pitch_env *= pitch_env_block_decay;
                if semis != 0.0 {
                    fast_pow2(semis * (1.0 / 12.0))
                } else {
                    1.0
                }
            } else {
                1.0
            };

            for i in 0..n {
                let raw_freq = if use_glide {
                    v.current_freq += (target_freq - v.current_freq) * glide_coeff;
                    v.current_freq
                } else {
                    target_freq
                };
                let base_freq = raw_freq * pitch_mult;

                // Advance ADSR.
                match v.stage {
                    STAGE_ATTACK => {
                        v.env += attack_inc;
                        if v.env >= 1.0 {
                            v.env = 1.0;
                            v.stage = STAGE_DECAY;
                        }
                    }
                    STAGE_DECAY => {
                        v.env = sustain_level + (v.env - sustain_level) * decay_coeff;
                        if v.env <= sustain_level + 0.002 {
                            v.env = sustain_level;
                            v.stage = STAGE_SUSTAIN;
                        }
                    }
                    STAGE_SUSTAIN => {}
                    STAGE_RELEASE => {
                        v.env -= release_inc;
                        if v.env <= 0.0005 {
                            v.env = 0.0;
                            v.stage = STAGE_IDLE;
                            break;
                        }
                    }
                    _ => break,
                }

                v.mod_env1 *= 0.9994;
                v.mod_env2 *= 0.9985;

                let (raw_l, raw_r) = match core_id {
                    CORE_VA_SUPERSAW => {
                        let mut sum_l = 0.0;
                        let mut sum_r = 0.0;
                        for osc in 0..SUPERSAW_OSCS {
                            let ratio = 1.0 + SUPERSAW_DETUNE[osc] * detune_amt;
                            let dt = clamp(base_freq * ratio * inv_sr, 0.00001, 0.45);
                            let p = wrap01(v.phases[osc] + dt);
                            v.phases[osc] = p;
                            let sig = (2.0 * p - 1.0 - poly_blep(p, dt)) * SUPERSAW_GAIN[osc];
                            let pan = SUPERSAW_PAN[osc] * spread;
                            let gl = 0.5 * (1.0 - pan);
                            let gr = 0.5 * (1.0 + pan);
                            sum_l += sig * gl;
                            sum_r += sig * gr;
                        }
                        let g = clamp(
                            g_base * (0.55 + filter_env_depth * v.env) * vel_filt_mult,
                            0.005,
                            0.48,
                        );
                        (
                            Self::ladder_filter(&mut v.lp_l, sum_l * 0.48, g, k),
                            Self::ladder_filter(&mut v.lp_r, sum_r * 0.48, g, k),
                        )
                    }
                    CORE_FM_DX => {
                        // 4-op DX-style FM: op4 -> op3 -> op1 (carrier), op2 -> op1 (bell)
                        // with DX7 Keyboard Level Scaling (KLS), Nyquist-safe operator fade,
                        // and gentle tone-controlled 1-pole warmth lowpass.
                        let raw_dt2 = base_freq * 3.0 * inv_sr;
                        let raw_dt4 = base_freq * 7.0 * inv_sr;
                        let dt1 = clamp(base_freq * inv_sr, 0.00001, 0.45);
                        let dt2 = clamp(raw_dt2, 0.00001, 0.45);
                        let dt3 = clamp(base_freq * 2.0 * inv_sr, 0.00001, 0.45);
                        let dt4 = clamp(raw_dt4, 0.00001, 0.45);
                        v.phases[0] = wrap01(v.phases[0] + dt1);
                        v.phases[1] = wrap01(v.phases[1] + dt2);
                        v.phases[2] = wrap01(v.phases[2] + dt3);
                        v.phases[3] = wrap01(v.phases[3] + dt4);

                        // DX7 Keyboard Level Scaling: smoothly attenuate mod_index above C5 (523.25 Hz)
                        // so high notes stay crystalline without harsh FM sideband foldover.
                        let kls = if base_freq > 523.25 {
                            clamp(523.25 / base_freq, 0.18, 1.0)
                        } else {
                            1.0
                        };
                        let op4_fade = clamp((0.32 - raw_dt4) * (1.0 / 0.14), 0.0, 1.0);
                        let op2_fade = clamp((0.38 - raw_dt2) * (1.0 / 0.14), 0.0, 1.0);

                        let mod_index = (0.3 + color * 2.2) * vel * kls;
                        let op4 = fast_sin_turns(v.phases[3] + v.fm_feedback * 0.08)
                            * v.mod_env2
                            * op4_fade;
                        v.fm_feedback = op4;
                        let op3 = fast_sin_turns(v.phases[2] + op4 * 0.25 * mod_index) * v.mod_env1;
                        let op2 =
                            fast_sin_turns(v.phases[1]) * v.mod_env2 * 0.32 * mod_index * op2_fade;
                        let op1_l = fast_sin_turns(v.phases[0] + (op3 * 0.38 + op2) * mod_index);
                        let op1_r = fast_sin_turns(
                            v.phases[0] + 0.006 * spread + (op3 * 0.38 - op2 * spread * 0.45) * mod_index,
                        );

                        // Gentle tone-controlled 1-pole warmth lowpass (1.6 kHz .. 13.0 kHz).
                        let fm_cut_hz = 1600.0 + tone * 11400.0;
                        let fm_g = clamp(fm_cut_hz * 3.14159265 * inv_sr, 0.02, 0.65);
                        v.lp_l[0] += (op1_l * 0.72 - v.lp_l[0]) * fm_g;
                        v.lp_r[0] += (op1_r * 0.72 - v.lp_r[0]) * fm_g;
                        (v.lp_l[0], v.lp_r[0])
                    }
                    CORE_MONO_BASS => {
                        // Punchy analog ladder bass: 2 detuned PolyBLEP saws + tight mono sub-octave.
                        let det = 0.0015 + color * 0.006;
                        let dt_a = clamp(base_freq * (1.0 - det) * inv_sr, 0.00001, 0.45);
                        let dt_b = clamp(base_freq * (1.0 + det) * inv_sr, 0.00001, 0.45);
                        let dt_sub = clamp(base_freq * 0.5 * inv_sr, 0.00001, 0.45);
                        v.phases[0] = wrap01(v.phases[0] + dt_a);
                        v.phases[1] = wrap01(v.phases[1] + dt_b);
                        v.phases[2] = wrap01(v.phases[2] + dt_sub);
                        let saw_a = 2.0 * v.phases[0] - 1.0 - poly_blep(v.phases[0], dt_a);
                        let saw_b = 2.0 * v.phases[1] - 1.0 - poly_blep(v.phases[1], dt_b);
                        let sub = fast_sin_turns(v.phases[2]) * 0.65
                            + (if v.phases[2] < 0.5 { 0.35 } else { -0.35 }) * color;
                        let body = fast_tanh(((saw_a + saw_b) * 0.48 + sub * (0.45 + 0.35 * color)) * (1.1 + color * 0.9));
                        let env_sweep = 0.3 + filter_env_depth * (v.mod_env1 * 0.7 + v.env * 0.6);
                        let g = clamp(g_base * env_sweep * vel_filt_mult, 0.005, 0.48);
                        let bass_k = (resonance * 3.5).min(3.3);
                        let mono = Self::ladder_filter(&mut v.lp_l, body * 0.78, g, bass_k);
                        // Keep sub/fundamental strictly mono (l = r); apply gentle stereo width
                        // only to high-passed detune harmonics (> ~240 Hz) with spread clamped <= 0.25.
                        let diff_raw = saw_a - saw_b;
                        let hp_g = clamp(240.0 * 3.14159265 * inv_sr, 0.005, 0.48);
                        v.lp_r[0] += (diff_raw - v.lp_r[0]) * hp_g;
                        let diff_hi = diff_raw - v.lp_r[0];
                        let width = spread.min(0.25) * 0.06 * diff_hi;
                        (mono + width, mono - width)
                    }
                    CORE_MONO_LEAD => {
                        // Expressive mono lead:
                        //   low color  -> PWM / triangle-sine flute
                        //   mid color  -> dual detuned PolyBLEP saws + sub
                        //   high color -> oscillator hard-sync scream
                        let dt_m = clamp(base_freq * inv_sr, 0.00001, 0.45);
                        let dt_sub = clamp(base_freq * 0.5 * inv_sr, 0.00001, 0.45);
                        let prev_m = v.phases[0];
                        v.phases[0] = wrap01(prev_m + dt_m);
                        v.phases[2] = wrap01(v.phases[2] + dt_sub);
                        let sub = fast_sin_turns(v.phases[2]) * 0.25;

                        let body = if color < 0.35 {
                            let pw = clamp(0.5 + 0.24 * fast_sin_turns(v.lfo_phase * 0.37), 0.2, 0.8);
                            let pulse = (if v.phases[0] < pw { 0.8 } else { -0.8 })
                                + poly_blep(v.phases[0], dt_m)
                                - poly_blep(wrap01(v.phases[0] + (1.0 - pw)), dt_m);
                            let tri = if v.phases[0] < 0.25 {
                                v.phases[0] * 4.0
                            } else if v.phases[0] < 0.75 {
                                2.0 - v.phases[0] * 4.0
                            } else {
                                v.phases[0] * 4.0 - 4.0
                            };
                            let blend = color * (1.0 / 0.35);
                            tri * (1.0 - blend * 0.55) + pulse * (0.25 + blend * 0.45) + sub * 0.5
                        } else if color < 0.72 {
                            let det = 0.002 + (color - 0.35) * 0.022;
                            let dt_b = clamp(base_freq * (1.0 + det) * inv_sr, 0.00001, 0.45);
                            v.phases[1] = wrap01(v.phases[1] + dt_b);
                            let saw_a = 2.0 * v.phases[0] - 1.0 - poly_blep(v.phases[0], dt_m);
                            let saw_b = 2.0 * v.phases[1] - 1.0 - poly_blep(v.phases[1], dt_b);
                            (saw_a + saw_b) * 0.48 + sub
                        } else {
                            // Hard-sync slave ratio swept by mod_env1 + color.
                            let sync_amt = (color - 0.72) * (1.0 / 0.28);
                            let ratio = 1.4 + sync_amt * 2.4 + v.mod_env1 * (1.2 + sync_amt * 2.2);
                            let dt_s = clamp(base_freq * ratio * inv_sr, 0.00001, 0.48);
                            if v.phases[0] < prev_m {
                                v.phases[1] = v.phases[0] * ratio;
                            } else {
                                v.phases[1] = wrap01(v.phases[1] + dt_s);
                            }
                            let slave = 2.0 * v.phases[1] - 1.0 - poly_blep(v.phases[1], dt_s);
                            let master = 2.0 * v.phases[0] - 1.0 - poly_blep(v.phases[0], dt_m);
                            fast_tanh((slave * 0.78 + master * 0.28 + sub) * (1.15 + sync_amt * 0.55))
                        };

                        let env_sweep = 0.48 + filter_env_depth * (v.env * 0.65 + v.mod_env1 * 0.45);
                        let g = clamp(g_base * env_sweep * vel_filt_mult, 0.005, 0.48);
                        let sig_l = Self::ladder_filter(&mut v.lp_l, body * 0.52, g, k);
                        let width = spread * 0.08 * (2.0 * v.phases[1] - 1.0 - (2.0 * v.phases[0] - 1.0));
                        let sig_r = Self::ladder_filter(&mut v.lp_r, (body + width) * 0.52, g, k);
                        (sig_l, sig_r)
                    }
                    CORE_PLUCKED_STRING => {
                        let p_idx = vi.min(PLUCK_MAX_VOICES - 1);
                        let (sig_l, sig_r) = unsafe {
                            let buf = &mut (*addr_of_mut!(PLUCK_BUFS))[p_idx];
                            let st = &mut (*addr_of_mut!(PLUCK_STATE))[p_idx];

                            // Loop damping: release simulates palm/finger-lift muting.
                            let damp = if v.stage == STAGE_RELEASE {
                                0.80
                            } else {
                                clamp(0.56 - tone * 0.48, 0.06, 0.72)
                            };
                            // 1-pole LPF phase delay at DC: d_lp = damp / (1 - damp).
                            let d_lp = damp / (1.0 - damp);
                            let min_freq = self.sample_rate * (1.0 / ((PLUCK_BUF_LEN - 8) as f32));
                            let safe_freq = base_freq.max(min_freq);
                            let delay = clamp(
                                self.sample_rate / safe_freq - d_lp,
                                2.0,
                                (PLUCK_BUF_LEN - 6) as f32,
                            );

                            // 1st-order Thiran allpass fractional delay (flat magnitude response).
                            let d_int = (delay - 0.2) as usize;
                            let frac = delay - (d_int as f32);
                            let eta = (1.0 - frac) / (1.0 + frac);
                            let w = st.write_idx;
                            let read_idx = (w + PLUCK_BUF_LEN - d_int) & PLUCK_BUF_MASK;
                            let x_del = buf[read_idx];
                            let y_ap = eta * x_del + st.ap_x1 - eta * st.ap_y1;
                            st.ap_x1 = x_del;
                            st.ap_y1 = y_ap;

                            // 1-pole loop damping filter.
                            st.lp_state = y_ap + (st.lp_state - y_ap) * damp;

                            // Pitch-compensated T60 feedback gain (0.16s..5.96s).
                            let t60 = 0.16 + decay * 5.8;
                            let g_target = fast_pow2(-9.966 * (delay * inv_sr) / t60);
                            let mut g_fb = clamp(g_target, 0.72, 0.9992);
                            if v.stage == STAGE_RELEASE {
                                g_fb *= 0.94;
                            } else if sustain_level > 0.70 {
                                let sing = (sustain_level - 0.70) * (1.0 / 0.30);
                                g_fb = g_fb + (0.99985 - g_fb) * sing * 0.85;
                            }

                            let fb = st.lp_state * g_fb;

                            // DC blocker (R = 0.995).
                            let dc_out = fb - st.dc_x1 + 0.995 * st.dc_y1;
                            st.dc_x1 = fb;
                            st.dc_y1 = dc_out;

                            // Deterministic pick/hammer exciter burst with pick-position comb.
                            let mut exc = 0.0f32;
                            if st.excite_pos < st.excite_len {
                                let t_norm = (st.excite_pos as f32) / (st.excite_len as f32);
                                let win = fast_sin_turns(t_norm * 0.5);
                                let raw_n = st.next_noise();
                                // Color & velocity shape exciter brightness (thumb/nylon -> Strat -> clav).
                                let exc_g = clamp(
                                    (0.18 + color * 0.62 + filter_env * 0.18) * vel_filt_mult,
                                    0.12,
                                    0.95,
                                );
                                st.exc_lp += (raw_n - st.exc_lp) * exc_g;
                                // Raised-cosine pick impulse + filtered scratch noise.
                                let impulse = if t_norm < 0.35 {
                                    fast_sin_turns((t_norm / 0.35) * 0.5) * (0.45 + 0.35 * (1.0 - color))
                                } else {
                                    0.0
                                };
                                let raw_exc = (st.exc_lp * (0.55 + 0.45 * color) + impulse)
                                    * win
                                    * st.excite_gain;
                                // Pick-position comb filter (beta: 0.08 bridge -> 0.45 neck).
                                let beta = 0.08 + 0.37 * (1.0 - color);
                                let comb_d = ((delay * beta) as usize).clamp(1, PLUCK_BUF_LEN - 2);
                                let comb_tap = buf[(w + PLUCK_BUF_LEN - comb_d) & PLUCK_BUF_MASK];
                                exc = raw_exc - 0.68 * comb_tap;
                                st.excite_pos += 1;
                            }

                            buf[w] = clamp(dc_out + exc, -2.5, 2.5);
                            st.write_idx = (w + 1) & PLUCK_BUF_MASK;

                            // 2-pole TPT SVF magnetic pickup / body resonance EQ.
                            let f_pk = clamp(
                                (1600.0 + tone * 2800.0) * vel_filt_mult,
                                600.0,
                                9000.0,
                            );
                            let g_eq = clamp(f_pk * 3.14159265 * inv_sr, 0.02, 0.55);
                            let k_eq = 1.0 / (0.65 + resonance * 1.6);
                            let a1 = 1.0 / (1.0 + g_eq * (g_eq + k_eq));
                            let a2 = g_eq * a1;
                            let a3 = g_eq * a2;
                            let v3 = dc_out - st.eq_ic2;
                            let v1 = a1 * st.eq_ic1 + a2 * v3;
                            let v2 = st.eq_ic2 + a2 * st.eq_ic1 + a3 * v3;
                            st.eq_ic1 = 2.0 * v1 - st.eq_ic1;
                            st.eq_ic2 = 2.0 * v2 - st.eq_ic2;

                            let body = dc_out * 0.58 + v1 * (0.45 + 0.45 * resonance) + v2 * 0.25;
                            let pan = ((p_idx as f32) - 2.5) * 0.16 * spread;
                            let gl = 0.5 * (1.0 - pan);
                            let gr = 0.5 * (1.0 + pan);
                            // Soft-clip the voice (tames pick-transient spikes, keeps RMS punch).
                            let sl = fast_tanh(body * gl * 1.45 * 5.0) * 0.26;
                            let sr = fast_tanh(body * gr * 1.45 * 5.0) * 0.26;
                            (sl, sr)
                        };
                        (sig_l, sig_r)
                    }
                    CORE_DRAWBAR_ORGAN => {
                        // 9-drawbar Hammond B3 / Farfisa additive bank phase-locked to 0.5x sub phase.
                        let dt_sub = clamp(base_freq * 0.5 * inv_sr, 0.00001, 0.44);
                        let p_sub = wrap01(v.phases[0] + dt_sub);
                        v.phases[0] = p_sub;

                        // Scanner vibrato / chorus LFO (~6.8 Hz) in phases[1].
                        let p_scan = wrap01(v.phases[1] + 6.8 * inv_sr);
                        v.phases[1] = p_scan;
                        let scan = fast_sin_turns(p_scan) * spread * 0.004;

                        let mut sum_l = 0.0f32;
                        let mut sum_r = 0.0f32;
                        for d in 0..DRAWBAR_COUNT {
                            let w = drawbar_gains[d];
                            if w <= 0.0005 {
                                continue;
                            }
                            let mut mult = DRAWBAR_SUB_MULTS[d];
                            // Authentic Hammond top-octave foldback so high notes never alias.
                            if dt_sub * mult > 0.38 {
                                mult *= 0.5;
                            }
                            if dt_sub * mult > 0.38 {
                                mult *= 0.5;
                            }
                            let nyq_fade = clamp((0.46 - dt_sub * mult) * (1.0 / 0.08), 0.0, 1.0);
                            if nyq_fade <= 0.0005 {
                                continue;
                            }
                            let g = w * nyq_fade;
                            sum_l += fast_sin_turns(p_sub * mult + scan) * g;
                            sum_r += fast_sin_turns(p_sub * mult - scan) * g;
                        }

                        // Single-trigger 2nd (4', mult 4) or 3rd (2 2/3', mult 6) harmonic percussion.
                        if v.fm_feedback > 0.5 && filter_env > 0.01 && v.mod_env2 > 0.002 {
                            let mut p_mult = if resonance < 0.5 { 4.0 } else { 6.0 };
                            if dt_sub * p_mult > 0.38 {
                                p_mult *= 0.5;
                            }
                            let p_fade = clamp((0.46 - dt_sub * p_mult) * (1.0 / 0.08), 0.0, 1.0);
                            let perc = fast_sin_turns(p_sub * p_mult)
                                * v.mod_env2
                                * filter_env
                                * 0.52
                                * p_fade;
                            sum_l += perc;
                            sum_r += perc;
                        }

                        // Subtle mechanical key-click transient (~5 ms) from mod_env1.
                        if v.mod_env1 > 0.85 {
                            let click_amt = (v.mod_env1 - 0.85) * (1.0 / 0.15);
                            let click_sig = fast_sin_turns(p_sub * 19.0 + v.drift_phase)
                                * click_amt
                                * 0.16
                                * (0.25 + 0.75 * vel_filt_mult);
                            sum_l += click_sig;
                            sum_r -= click_sig * 0.6;
                        }

                        // Internal tube preamp warmth + 1-pole tone lowpass (1.4 kHz .. 12.0 kHz).
                        let drive = 1.0 + tone * 0.85;
                        let warm_l = fast_tanh((sum_l + 0.06 * sum_l * sum_l) * drive);
                        let warm_r = fast_tanh((sum_r + 0.06 * sum_r * sum_r) * drive);
                        let org_cut_hz = 1400.0 + tone * 10600.0;
                        let org_g = clamp(org_cut_hz * 3.14159265 * inv_sr, 0.02, 0.65);
                        v.lp_l[0] += (warm_l * 0.72 - v.lp_l[0]) * org_g;
                        v.lp_r[0] += (warm_r * 0.72 - v.lp_r[0]) * org_g;
                        (v.lp_l[0], v.lp_r[0])
                    }
                    CORE_WAVETABLE | _ => {
                        // CORE_WAVETABLE: stereo unison pair morphing across 4 frames.
                        let det = 0.002 + spread * 0.008;
                        let dt_l = clamp(base_freq * (1.0 - det) * inv_sr, 0.00001, 0.45);
                        let dt_r = clamp(base_freq * (1.0 + det) * inv_sr, 0.00001, 0.45);
                        v.phases[0] = wrap01(v.phases[0] + dt_l);
                        v.phases[1] = wrap01(v.phases[1] + dt_r);
                        let morph = clamp(color * 0.75 + v.mod_env1 * 0.35, 0.0, 1.0);
                        let wt_l = wavetable_sample(v.phases[0], dt_l, morph);
                        let wt_r = wavetable_sample(v.phases[1], dt_r, morph);
                        let g = clamp(
                            g_base * (0.55 + filter_env_depth * v.env) * vel_filt_mult,
                            0.005,
                            0.48,
                        );
                        (
                            Self::ladder_filter(&mut v.lp_l, wt_l * 0.72, g, k * 0.85),
                            Self::ladder_filter(&mut v.lp_r, wt_r * 0.72, g, k * 0.85),
                        )
                    }
                };

                let sub_sig = if sub_level > 0.001 {
                    let dt_sub = clamp(base_freq * 0.5 * inv_sr, 0.00001, 0.45);
                    v.sub_phase = wrap01(v.sub_phase + dt_sub);
                    fast_sin_turns(v.sub_phase) * sub_level * 0.45
                } else {
                    0.0
                };

                let amp = v.env * vel * norm;
                out_l[i] += (raw_l + sub_sig) * amp;
                out_r[i] += (raw_r + sub_sig) * amp;
            }
        }

        // Re-arm single-trigger organ percussion once all voices have returned to idle.
        if core_id == CORE_DRAWBAR_ORGAN && !self.organ_perc_arm && self.active_voices() == 0 {
            self.organ_perc_arm = true;
        }

        // Optional cascaded 2-pole master highpass (0..400 Hz) for Web Audio `highpass` parity.
        if highpass > 0.001 {
            let hp_hz = highpass * 400.0;
            let hp_g = clamp(hp_hz * 6.2831853 * inv_sr, 0.0005, 0.55);
            for i in 0..n {
                let xl = out_l[i];
                self.hp_l[0] += (xl - self.hp_l[0]) * hp_g;
                let h1l = xl - self.hp_l[0];
                self.hp_l[1] += (h1l - self.hp_l[1]) * hp_g;
                out_l[i] = h1l - self.hp_l[1];

                let xr = out_r[i];
                self.hp_r[0] += (xr - self.hp_r[0]) * hp_g;
                let h1r = xr - self.hp_r[0];
                self.hp_r[1] += (h1r - self.hp_r[1]) * hp_g;
                out_r[i] = h1r - self.hp_r[1];
            }
        }

        // Soft limiter at master output so samples always stay bounded in [-1, 1].
        for i in 0..n {
            out_l[i] = fast_tanh(out_l[i]);
            out_r[i] = fast_tanh(out_r[i]);
        }
    }
}

static mut SYNTH: SynthState = SynthState::new();
static mut LEFT_BUF: [f32; MAX_BLOCK_FRAMES] = [0.0; MAX_BLOCK_FRAMES];
static mut RIGHT_BUF: [f32; MAX_BLOCK_FRAMES] = [0.0; MAX_BLOCK_FRAMES];

#[no_mangle]
pub extern "C" fn left_buf_ptr() -> *const f32 {
    addr_of!(LEFT_BUF) as *const f32
}

#[no_mangle]
pub extern "C" fn right_buf_ptr() -> *const f32 {
    addr_of!(RIGHT_BUF) as *const f32
}

#[no_mangle]
pub extern "C" fn max_block_frames() -> u32 {
    MAX_BLOCK_FRAMES as u32
}

#[no_mangle]
pub extern "C" fn synth_init(sample_rate: f32, core_id: u32, max_voices: u32) {
    unsafe {
        (*addr_of_mut!(SYNTH)).init(sample_rate, core_id, max_voices);
    }
}

#[no_mangle]
pub extern "C" fn synth_note_on(midi_note: u32, velocity: f32) {
    unsafe {
        (*addr_of_mut!(SYNTH)).note_on(midi_note, velocity);
    }
}

#[no_mangle]
pub extern "C" fn synth_note_off(midi_note: u32) {
    unsafe {
        (*addr_of_mut!(SYNTH)).note_off(midi_note);
    }
}

#[no_mangle]
pub extern "C" fn synth_all_notes_off() {
    unsafe {
        (*addr_of_mut!(SYNTH)).all_notes_off();
    }
}

#[no_mangle]
pub extern "C" fn synth_set_param(param_id: u32, value: f32) {
    unsafe {
        (*addr_of_mut!(SYNTH)).set_param(param_id, value);
    }
}

#[no_mangle]
pub extern "C" fn synth_set_param_ramp(param_id: u32, value: f32, duration_sec: f32) {
    unsafe {
        (*addr_of_mut!(SYNTH)).set_param_ramp(param_id, value, duration_sec);
    }
}

#[no_mangle]
pub extern "C" fn synth_get_param(param_id: u32) -> f32 {
    unsafe { (*addr_of!(SYNTH)).get_param(param_id) }
}

#[no_mangle]
pub extern "C" fn synth_active_voices() -> u32 {
    unsafe { (*addr_of!(SYNTH)).active_voices() }
}

#[no_mangle]
pub extern "C" fn synth_render(frames: u32) -> u32 {
    let n = (frames as usize).min(MAX_BLOCK_FRAMES);
    unsafe {
        let synth = &mut *addr_of_mut!(SYNTH);
        let left = &mut *addr_of_mut!(LEFT_BUF);
        let right = &mut *addr_of_mut!(RIGHT_BUF);
        synth.render(n, left, right);
    }
    n as u32
}
