# Genre-Native Song Architecture & Richer Section Forms

> Architectural spec (read-only audit against `02d6260`). Defines the expanded `SECTION_ROLES` taxonomy, genre-native form blueprints for **Synthwave**, **French Disco / House**, and **Pink Floyd / Space Prog**, section-level harmonic modulation (`keyShift` / `modeShift`), and a zero-overlap 2-lane implementation checklist.

---

## 1. File-by-File Seam Table

### A. `SectionRole` / `SECTION_ROLES` / `section.role`

| File | Lines | Current Usage | Change Needed |
| --- | --- | --- | --- |
| `packages/tone-song/src/types.ts` | 75, 84, 117 | `SECTION_ROLES`, `SectionRole`, `Section.role` | Expand union to 13 roles; add `keyShift?` and `modeShift?` on `Section`. |
| `packages/tone-song/src/forms.ts` | 3, 27 | `FormSectionSpec.role` | Accepts expanded `SectionRole`; add optional `keyShift?` / `modeShift?`. |
| `packages/tone-song/src/arrangement.ts` | 32, 37, 40, 43, 300–301 | `deriveCueSheet`, `buildArrangement` loop target | Use `sectionRoleCategory(role)` for cue-in/out & loop targets. |
| `packages/tone-song/src/assembleSong.ts` | 577, 641 | `spec.role === 'peak'` (`harmonicPush`), `role: spec.role` | Copy `keyShift`/`modeShift`; gate `harmonicPush` via `isPeakRole(spec.role)`. |
| `packages/tone-song/src/motif.ts` | 373, 375, 414, 418, 986, 990, 992, 1078, 1087–1089, 1099 | Motif assignment & peak/break checks | Route through semantic category helpers so `solo`, `overture`, `reprise`, `vamp`, `coda` receive intentional motifs. |
| `packages/tone-song/src/compose/composeBars.ts` | 109, 127, 133, 158, 249 | `keyOf(sheet)`, pre-drop roll (`'build'`), peak crash (`'peak'`) | Compute effective section key from `keyShift`/`modeShift`; use `isBuildRole` / `isPeakRole`. |
| `packages/tone-song/src/compose/effects.ts` | 29, 47 | `isDropSection` (`'peak'`), `isBreakSection` (`'breakdown'`) | Include `'reprise'`/`'overture'` where appropriate; keep risers strictly tied to drop entries. |
| `packages/tone-song/src/compose/startSong.ts` | 11, 64, 375–382, 407–408 | `BarInspection.sectionRole`, `findKey(bar)` | Apply `keyShift`/`modeShift` in `findKey(bar)` and include `key?`/`keyShift?` on `BarInspection`. |
| `packages/tone-song/src/index.ts` | 153–154 | Re-exports `SECTION_ROLES`, `SectionRole` | Export `sectionRoleCategory` and role predicate helpers. |
| `packages/tone-dj/src/createDj.ts` | 263, 271 | `cueInSheetForTransition` checks `first.role === 'intro'` | Also treat `'overture'` as skippable on energetic `riser-drop`/`bass-swap` entries (never on warmup/cooldown). |
| `packages/tone-session/src/mixEngineer.ts` | 5, 162, 177, 187–188, 293–296 | `MixSpotlight.sectionKind`, `spotlightFromPlan` (`'build'`), `isTensionSection` / `isBloomSection` | Map expanded roles via `sectionRoleCategory` (e.g. `solo` bloom, `vamp` hypnotic hold, `coda` tail fade). |
| `packages/tone-analyst/src/reviewPacket.ts` | 54, 268–269, 387–388 | Serializes `sectionRole` | Pass-through string union; verify no exhaustive switch. |
| `apps/studio/src/dj/partGeneration.ts` | 95, 798, 874, 1349 | Part inspection & generation heuristics | Map new roles cleanly via `sectionRoleCategory`. |
| `apps/studio/src/dj/djAdapter.ts` | 175 | Forwards `sectionRole` | Pass-through; forward effective section key when present. |
| `apps/studio/src/dj/SignalFlow.tsx` | 233–234 | Displays active `sectionRole` badge | Pass-through label formatting (e.g. `pre-chorus` -> `Pre-Chorus`). |
| `apps/studio/src/dj/DawRack.tsx` | 372, 374 | Displays active `sectionRole` & keyboard scale guide | Re-highlight active scale from `findKey(bar)` when `keyShift`/`modeShift` changes. |
| `apps/studio/src/dj/TransportBar.tsx` | 115, 119, 264–266 | CSS classes `.peak`, `.build`, `.breakdown` | Map all 13 roles to CSS category class via `sectionRoleCategory`. |
| `apps/studio/src/dj/dj.css` | 236–246 | `.dj-progress-seg.{peak,build,breakdown}` | Add distinct subtle tints for `solo`, `bridge`, `vamp`, `intro`/`outro` categories. |

### B. `FormName` / `FORMS` / `buildArrangement` / `pickFormForStyle`

| File | Lines | Current Usage | Change Needed |
| --- | --- | --- | --- |
| `packages/tone-song/src/forms.ts` | 6, 17, 63, 71, 1042, 1094 | `FORM_NAMES`, `FORMS`, `STYLE_FORMS`, `pickFormForStyle` | Add 6 new genre-native forms (`disco-groove`, `french-filter`, `disco-anthem`, `prog-suite`, `floyd-ballad`, `space-odyssey`) and update `STYLE_FORMS` for `'disco'` and `'space-prog'`. |
| `packages/tone-song/src/arrangement.ts` | 16, 231–312 | `buildArrangement(style, targetBars, rng)` | Currently ignores `form` and hardcodes `name: phrase === 4 ? 'verse-chorus' : 'progressive'` with only `spacious`/`driving` branches. Dispatch genre-native scaling for `disco`, `space-prog`, and all 8 synthwave forms. |
| `packages/tone-song/src/assembleSong.ts` | 2, 5–10, 41, 229–243, 287–296, 765 | `resolveSongForm`, `assembleSong` | Respect `options.targetBars` with genre-native `buildArrangement`; keep `resolveSongForm` aligned with `STYLE_FORMS`. |
| `packages/tone-song/src/motif.ts` | 3, 10, 888–893 | `FormName` branching for phrase motifs | Handle the 6 new form names (default phrase length `8` for disco/prog suites unless specified). |
| `packages/tone-song/src/pack.ts` | 2, 15 | `GenrePack.forms` | Allow packs to list the new `FormName` entries. |
| `packages/tone-song/src/genre/types.ts` | 1, 135 | `GenreManifest.forms` | Type-compatible automatically via `FormName`. |
| `packages/tone-song/src/genre/synthwaveManifest.ts` | 1, 169 | Lists synthwave `FormName`s | Unchanged (keeps existing 8 synthwave forms). |
| `packages/tone-song/src/index.ts` | 2, 4, 39–45 | Re-exports `FORM_NAMES`, `FORMS`, `FormName` | No API break; exports grow automatically. |
| `packages/tone-dj/src/createDj.ts` | 6, 9, 38, 100, 358, 364 | `DjTrack.form`, `pickFormForStyle` | Automatically selects new disco/space-prog forms and scales via `targetBars`. |
| `packages/tone-analyst/src/reviewPacket.ts` | 15, 402, 466 | Records `form` string | Pass-through. |
| `apps/studio/src/soundtrack/SoundtrackPlayer.tsx` | 17–18, 157, 220, 344, 662 | Exhaustive `FORM_LABELS: Readonly<Record<FormName, string>>` | **Must add labels** for all 6 new `FormName` keys (compile-time exhaustive check). |
| `apps/studio/src/soundtrack/urlState.ts` | 3–4, 21, 50, 109 | URL parser validating `FORM_NAMES` | Automatically accepts new forms once `FORM_NAMES` updates. |
| `apps/studio/src/dj/djAdapter.ts` | 17, 118, 158 | Forwards `form` metadata | Pass-through. |

---

## 2. Expanded `SECTION_ROLES` & Semantic Behavior Table

```ts
export const SECTION_ROLES = [
  'intro',
  'overture',
  'verse',
  'pre-chorus',
  'build',
  'peak',
  'vamp',
  'bridge',
  'solo',
  'breakdown',
  'reprise',
  'outro',
  'coda',
] as const

export type SectionRole = (typeof SECTION_ROLES)[number]

export type SectionRoleCategory =
  | 'opening'
  | 'groove'
  | 'tension'
  | 'peak'
  | 'contrast'
  | 'break'
  | 'closing'

export function sectionRoleCategory(role: SectionRole): SectionRoleCategory {
  switch (role) {
    case 'intro':
    case 'overture':
      return 'opening'
    case 'verse':
    case 'vamp':
      return 'groove'
    case 'pre-chorus':
    case 'build':
      return 'tension'
    case 'peak':
    case 'solo':
    case 'reprise':
      return 'peak'
    case 'bridge':
      return 'contrast'
    case 'breakdown':
      return 'break'
    case 'outro':
    case 'coda':
      return 'closing'
  }
}
```

### Per-Role Behavior Matrix

| Role | Category | `effects.ts` (Risers / Impacts / Swells) | `mixEngineer.ts` (Mix Automation) | `deriveCueSheet` / `createDj` | `TransportBar` CSS |
| --- | --- | --- | --- | --- | --- |
| `intro` | `opening` | None on entry; subtle swell only if next is `peak`. | Warm, restrained top end. | Cue-in skippable if drumless & energetic TX. | default |
| `overture` | `opening` | Optional pad swell into `verse`/`vamp`. | Wide reverb tail, gradual open. | Skippable on energetic TX; kept on warmup. | `intro` |
| `verse` | `groove` | None. | Smooth verse restraint S-curve. | Valid groove cue-in target. | default |
| `vamp` | `groove` | None. | Hypnotic steady pocket, gentle arp filter cycle. | Preferred loop target for disco/house. | `vamp` |
| `pre-chorus` | `tension` | Subtle lift; no hard drop impact unless `build` follows. | Light tension (`+0.5 dB` presence, slight bass carve). | Non-looping lead-in. | `build` |
| `build` | `tension` | 2-bar white-noise riser into drop + optional pre-drop roll. | Full `buildTension` HPF + wash sweep (gated by `mixPolicy.allowBuildHpfSweep`). | Never cue-out mid-build. | `build` |
| `peak` | `peak` | Sub-boom impact + crash/ride landing on bar 1. | Full bloom (`+1.5 dB` air, chorus wet lift). | Prime energy peak; never trim. | `peak` |
| `solo` | `peak` | Crash landing if entering from `build`/`break`; no harsh boom. | Spotlight lead (`+1.0 dB`, wider delay throw); duck chords/arp pocket. | Keep intact for solo arc. | `solo` |
| `reprise` | `peak` | Soft crash/ride landing; gentle impact. | Nostalgic bloom with wider Hall tail than `peak`. | Strong closing statement before `coda`/`outro`. | `peak` |
| `bridge` | `contrast` | Reverse swell only when exiting to `peak`/`reprise`. | Slight color/width shift; supports `keyShift`/`modeShift`. | Good mid-song transition pivot. | `bridge` |
| `breakdown` | `break` | 1-bar reverse-cymbal swell into next groove/drop. | Strip low end, bloom Hall/Plate space. | Ideal `filter-wash` / `ambient-bridge` cue point. | `breakdown` |
| `outro` | `closing` | None. | Gentle filter close / tail decay. | Standard DJ mix-out zone. | default |
| `coda` | `closing` | None. | Wide cinematic decay, zero risers. | Let ring on cooldown; mix-out last 4–8 bars. | `breakdown` |

---

## 3. Genre-Native Form Blueprints

All blueprints use 8-bar multiples where natural and scale cleanly across `32 / 40 / 48 / 56 / 64+` bars in `buildArrangement(style, targetBars, rng)`.

### A. Synthwave (Preserve & Scale All 8 Existing Forms)
Keep all 8 existing `FORM_NAMES` untouched in identity, and fix `buildArrangement` so it selects a form from `STYLE_FORMS[style]` instead of hardcoding `'verse-chorus'` / `'progressive'`:
- `driving` (`outrun`, `darksynth`, `grid`): `intro(4)` / `build(4)` / `peak(8)` core; scale `40` -> add `verse(8)` or second `peak(8)`; `48+` -> add `breakdown(4)` + `build(4)` + `peak(8)` + `outro(4|8)`.
- `spacious` (`ambient`, `dreamwave`): `overture(8)` or `intro(8)` + long `verse`/`breakdown`/`reprise`/`outro` spans scaled in 8-bar increments.
- `nightdrive` / `chillwave`: alternating `verse`/`pre-chorus`/`peak` with `bridge` (optional `keyShift: +2` or relative major `modeShift: 'major'`).

### B. French Disco / House (`style: 'disco'`)

| Form Name | Core Structure (48 bars default) | 32 Bars | 40 Bars | 56 Bars | 64+ Bars |
| --- | --- | --- | --- | --- | --- |
| `disco-groove` | `intro(8)` → `vamp(8)` → `breakdown(8)` → `build(8)` → `peak(8)` → `outro(8)` | `vamp(8)` → `breakdown(8)` → `peak(8)` → `outro(8)` | `intro(4)` → `vamp(8)` → `breakdown(4)` → `build(8)` → `peak(8)` → `outro(8)` | Add `vamp(8)` before `breakdown` | Add `solo(8)` (clav/bass filter jam) after `peak` |
| `french-filter` | `intro(8)` → `vamp(8)` → `vamp(8)` → `build(8)` → `peak(8)` → `outro(8)` | `intro(4)` → `vamp(8)` → `build(4)` → `peak(8)` → `outro(8)` | `intro(8)` → `vamp(8)` → `build(8)` → `peak(8)` → `outro(8)` | Add `breakdown(8)` before `build` | Add `breakdown(8)` + second `peak(8)` |
| `disco-anthem` | `intro(4)` → `verse(8)` → `pre-chorus(4)` → `peak(8)` → `breakdown(8)` → `peak(8)` → `outro(8)` | `verse(8)` → `pre-chorus(4)` → `peak(8)` → `peak(8)` → `outro(4)` | `intro(4)` → `verse(8)` → `pre-chorus(4)` → `peak(8)` → `breakdown(8)` → `outro(8)` | Add `bridge(8)` (`keyShift: +2`) before final `peak` | Add `solo(8)` + `bridge(8)` (`keyShift: +2`) |

### C. Pink Floyd / Space Prog (`style: 'space-prog'`)

| Form Name | Core Structure (48–64 bars) | 32 Bars | 40 Bars | 56 Bars | 64+ Bars |
| --- | --- | --- | --- | --- | --- |
| `prog-suite` | `overture(8)` → `verse(8)` → `bridge(8)` → `solo(16)` → `reprise(8)` → `coda(8)` (56) | `overture(8)` → `verse(8)` → `solo(8)` → `coda(8)` | `overture(8)` → `verse(8)` → `solo(8)` → `reprise(8)` → `coda(8)` | Core 56 bars | Expand `solo(16)` + `bridge(8)` (`modeShift: 'dorian'`) |
| `floyd-ballad` | `intro(8)` → `verse(8)` → `peak(8)` → `solo(8)` → `reprise(8)` → `coda(8)` (48) | `intro(4)` → `verse(8)` → `solo(8)` → `reprise(8)` → `coda(4)` | `intro(8)` → `verse(8)` → `solo(8)` → `reprise(8)` → `coda(8)` | Add `bridge(8)` (`keyShift: +3`) | Add `bridge(8)` + double `solo(16)` |
| `space-odyssey` | `overture(8)` → `vamp(8)` → `breakdown(8)` → `build(8)` → `solo(8)` → `reprise(8)` (48) | `overture(8)` → `vamp(8)` → `solo(8)` → `reprise(8)` | `overture(8)` → `vamp(8)` → `build(8)` → `solo(8)` → `reprise(8)` | Add `coda(8)` | Add `bridge(8)` (`modeShift: 'lydian'`) + `coda(8)` |

> `STYLE_FORMS['disco']` = `['disco-groove', 'french-filter', 'disco-anthem']`
> `STYLE_FORMS['space-prog']` = `['prog-suite', 'floyd-ballad', 'space-odyssey']`

---

## 4. Section-Level Harmonic Modulation (`keyShift` / `modeShift`)

### Schema Additions
On both `Section` (`packages/tone-song/src/types.ts`) and `FormSectionSpec` (`packages/tone-song/src/forms.ts`):

```ts
export interface SectionModulation {
  /** Semitone transposition relative to `sheet.key` (e.g. `+2` whole-step lift, `+3` relative major). */
  keyShift?: number
  /** Optional mode override relative to the shifted tonic (e.g. `'major'`, `'dorian'`, `'lydian'`). */
  modeShift?: Mode
}
```

### Pure Helper: `effectiveSectionKey(sheet, section)`
Place in `packages/tone-song/src/harmony/key.ts` (single source of truth for composition and inspection):

```ts
export function effectiveSectionKey(
  sheet: Pick<SongSheet, 'key'>,
  section: Pick<Section, 'keyShift' | 'modeShift'>
): KeyInfo {
  const base = keyOf(sheet)
  const shift = section.keyShift ?? 0
  const mode = section.modeShift ?? base.mode
  if (shift === 0 && mode === base.mode) return base
  const root = ((base.root + shift) % 12 + 12) % 12
  return keyFromRootAndMode(root, mode)
}
```

### Composition & UI Propagation
1. **`packages/tone-song/src/compose/composeBars.ts` (line 109)**: Replace `keyOf(sheet)` inside `composePart` with `effectiveSectionKey(sheet, section)`. Also pass the shifted key into chord voicing (`planner.voice`) so `bass`, `chords`, `arp`, and `lead` all modulate together atomically at the section barline.
2. **`packages/tone-song/src/compose/startSong.ts` (`findKey`, lines 375–382)**: Look up `const { sheet, section } = at(bar)` and return `effectiveSectionKey(sheet, section)` instead of `keyOf(sheet)`.
3. **`packages/tone-song/src/compose/startSong.ts` (`BarInspection`, lines 59–69)**: Add optional `keyShift?: number` and `modeShift?: Mode` (omitted when neutral) so downstream inspectors know a modulation is active without string parsing.
4. **`packages/tone-session/src/mixEngineer.ts` (`tonicHz`)**: Existing callers reading `song.findKey(bar)` automatically feed the modulated `tonicHz` to `ConsoleEq` low-mid carving with zero extra wiring.
5. **`apps/studio/src/dj/DawRack.tsx` (lines 372–374)**: Keyboard scale guide already consumes the active bar's `SongKey`; once `findKey(bar)` returns `effectiveSectionKey`, scale highlights shift in real time across modulated `bridge` sections.

---

## 5. Clean 2-Lane Neon Implementation Checklist

Zero file overlap between lanes:

### Lane A — `tone-song` Core (Types, Forms, Arrangement, Modulation)
- [ ] `packages/tone-song/src/types.ts`: expand `SECTION_ROLES` (13 roles), add `SectionRoleCategory` + `sectionRoleCategory`, add `keyShift?` / `modeShift?` to `Section`.
- [ ] `packages/tone-song/src/harmony/key.ts`: add `effectiveSectionKey(sheet, section)`.
- [ ] `packages/tone-song/src/forms.ts`: add `keyShift?`/`modeShift?` to `FormSectionSpec`; add 6 new forms (`disco-groove`, `french-filter`, `disco-anthem`, `prog-suite`, `floyd-ballad`, `space-odyssey`); update `STYLE_FORMS`.
- [ ] `packages/tone-song/src/arrangement.ts`: dispatch genre-native `buildArrangement` scaling for `disco`, `space-prog`, and all 8 synthwave forms across `32/40/48/56/64+` bars; use `sectionRoleCategory` in `deriveCueSheet`.
- [ ] `packages/tone-song/src/assembleSong.ts`: copy `keyShift`/`modeShift` onto `Section`; gate `harmonicPush` with `sectionRoleCategory`.
- [ ] `packages/tone-song/src/motif.ts`: handle new roles and 6 new `FormName`s.
- [ ] `packages/tone-song/src/compose/composeBars.ts`: use `effectiveSectionKey(sheet, section)` and category helpers.
- [ ] `packages/tone-song/src/compose/effects.ts`: handle expanded roles cleanly (keep risers strictly on drop entries).
- [ ] `packages/tone-song/src/compose/startSong.ts`: update `findKey(bar)` to use `effectiveSectionKey` and expose optional `keyShift?`/`modeShift?` on `BarInspection`.
- [ ] `packages/tone-song/src/index.ts`: export `sectionRoleCategory` and `effectiveSectionKey`.
- [ ] Add unit tests verifying all 6 new forms at `32/40/48/56/64` bars and `bridge` `keyShift`/`modeShift` propagation across `composeBars` + `findKey`.

### Lane B — Downstream Packages & Studio UI (`tone-dj`, `tone-session`, `apps/studio`)
- [ ] `packages/tone-dj/src/createDj.ts`: treat `'overture'` alongside `'intro'` in `cueInSheetForTransition`.
- [ ] `packages/tone-session/src/mixEngineer.ts`: route `MixSpotlight.sectionKind` through `sectionRoleCategory` (add `solo` lead spotlight, `vamp` pocket stability, `reprise` bloom).
- [ ] `apps/studio/src/soundtrack/SoundtrackPlayer.tsx`: add exhaustive `FORM_LABELS` for the 6 new forms.
- [ ] `apps/studio/src/dj/TransportBar.tsx` + `apps/studio/src/dj/dj.css`: map all 13 roles to segment classes (`peak`, `build`, `breakdown`, `solo`, `bridge`, `vamp`, `intro`) and add subtle segment tints.
- [ ] `apps/studio/src/dj/partGeneration.ts`, `apps/studio/src/dj/SignalFlow.tsx`, `apps/studio/src/dj/DawRack.tsx`: format new role badges cleanly and verify keyboard guide follows `findKey(bar)` on modulated bridges.
- [ ] Run `yarn build && yarn check && yarn test` across workspace after both lanes merge.
