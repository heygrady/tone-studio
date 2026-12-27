# tone-studio

Packages for sound and music in the browser, built on Tone.js. `tone-core` plays sounds by name, and `solid-tone` makes them SolidJS components. A mixer and a sequencer sit on top. A Yarn 4 monorepo with Vite+ (`vp`): the packages are in `packages/<name>`, each called `@heygrady/<name>`. The editor app is in `apps/studio`. [development.md](development.md) has setup, dependencies and releases.

## How work moves

- **Notes.** [.devnotes/board.md](.devnotes/board.md) lists all open work, one ticket for each piece. Each ticket is on one track, an area of work (`audio`, `studio` or `music`), and the track's file says what is happening now. [.devnotes/README.md](.devnotes/README.md) has the formats.
- **Before you start,** read the board, the ticket and its track. File a ticket if there is none.
- **As you work,** add a line to the ticket's log and to the day's log, `.devnotes/log/<YYYY-MM-DD>.md`.
- **When you finish,** move the ticket to `.devnotes/tickets/closed/`, or to `parked/` if it is put off, and update the board and the track in the same commit.
- **How the code works** is not a ticket. It goes in the package's own `docs/`.
- Files for an agent to look at go in `.operator/`, and scratch work in `.local/`. Git ignores both.
- Work on a branch. `main` takes changes only by pull request, and a hook blocks commits to it.
- Commits are conventional: `<type>(<scope>): <subject>`. The scope is a package name without `@heygrady/`, such as `tone-core`; leave it out for the repo itself.
- A change to `tone-core` or `solid-tone` needs a changeset (`yarn changeset`). The other packages are private and need none.
- Merging to `main` runs the release workflow.

## Toolchain

- Node is pinned in `.node-version`, Yarn in `packageManager`, Vite+ in the `catalog` of `.yarnrc.yml`. New dependency versions wait a week before they install.
- Vite+ is the one tool: oxfmt, oxlint, TypeScript 7, Vitest, tsdown (`vp pack`), the task runner and the Git hooks. The root `vite.config.ts` holds the format, lint and staged-file rules.
- `pack.config.ts` is the build of every package. `solid.config.ts` is the setup of the packages with SolidJS. `test/` holds the helpers that several packages use in their tests.
- Changesets does releases, commitlint checks commit messages and manypkg checks the workspaces.

## Commands

Run from the repo root. Do not `cd` into a package: the working folder carries over to later calls. Do not use `npx`: it may run another version.

| Command | What it does |
| --- | --- |
| `yarn` | install, and set up the Git hooks |
| `yarn build` | build every package, dependencies first |
| `yarn format` | fix formatting and lint |
| `yarn lint` | the linter alone |
| `yarn check` | the gate: format, lint, types, workspaces |
| `yarn test` | every test; `yarn coverage` adds coverage |
| `yarn workspace @heygrady/studio dev` | [the editor app](apps/studio/README.md), on port 4350 |
| `yarn studio check <file>` | records music from a file and reports how it sounds: [the studio command](packages/tone-analyst/README.md) |

All of these build the packages first, because packages import each other's `dist/`. While editing, run the test you are working on:

```sh
yarn workspace @heygrady/tone-core test                        # one package
yarn workspace @heygrady/tone-core test test/safeMute          # one file
yarn workspace @heygrady/tone-core test test/app -t "name"     # one test
```

Every package has `build`, `check`, `format`, `lint` and `test`. For a set of packages, call the task runner:

```sh
yarn vp run --filter '@heygrady/tone-mixer...' build    # tone-mixer and what it depends on
yarn vp run --filter '...@heygrady/tone-core' test      # tone-core and what depends on it
```

## Packages

One package owns each domain. A package may import only the workspaces in its row. The app may import all but `tone-analyst`, and no package may import the app. Add a row with every new package. [docs/architecture.md](docs/architecture.md) says where new code goes, and why the lines are where they are.

| Package | Owns | May depend on |
| --- | --- | --- |
| `tone-core` (published) | Playing sounds by name with Tone.js: voices, fades, the output, starting audio | — |
| `solid-tone` (published) | The same as SolidJS components, and one for every common Tone.js node | tone-core |
| `tone-mixer` | The console: channels, groups, returns, the master. For now also devices and presets | solid-tone, tone-core, tone-math |
| `tone-rack` | The live room: instruments with four knobs, and their profiles. MIDI in, sound out | solid-tone, tone-core, tone-midi |
| `tone-sequencer` | The control room: clock, sequencer, keyboard, patch bay. Sends MIDI | solid-tone, tone-core, tone-midi |
| `tone-session` | The whole studio from a file, and the tape machine | tone-sequencer, tone-rack, tone-mixer, solid-tone, tone-core, tone-midi, tone-math |
| `tone-analyst` | The analyst and the `studio` command, for Node: recordings, measures, reports, pictures | tone-session, tone-rack, tone-midi |
| `tone-harmony` | Scales, chords, voicings, voice leading | tone-midi, tone-math |
| `tone-song` | Song sheets and patterns as text, and the composer that turns them into notes | tone-harmony, tone-math, tone-midi, tone-rhythm |
| `tone-rhythm` | Euclidean rhythms, drum patterns, swing, human timing | tone-math |
| `tone-midi` | MIDI note numbers, names, velocity curves, and the data that the boxes of the studio pass on | — |
| `tone-math` | Musical positions, easing, seeded random numbers | — |

Before you write music theory, rhythm or MIDI code, look whether one of the last four has it.

## Rules

- **No `!`** (non-null assertion) and **no `any`**. Narrow with a check and an early return, `continue` or throw. The linter rejects both. Fix its warnings as well.
- **Imports:** relative imports end in `.js`. Tests import from `vite-plus/test`.
- **Files** are named after what they export: `safeRamp.ts`, `Channel.tsx`. A package's `index.ts` exports its public API, and nothing imports around it.
- **The main entries of `tone-core` and `solid-tone` never load Tone.js.** The page loads them long before audio may start. `entries.test.ts` checks it on the built files.
- **An audio error never reaches the app.** Players catch it and warn once. Components use `createAudioEffect`.
- **Nothing jumps while it sounds.** Change levels with `safeRamp`, and mute with `safeMute`.
- **Who makes a node disposes it.**
- **No outside users.** Rename or remove an API without an alias, and write a changeset.
- **Sounds are approved by ear.** Do not change a sound setting or the Tone.js version as part of other work.

## Solid 2

`solid-tone`, `tone-mixer`, `tone-rack`, `tone-sequencer`, `tone-session` and the app use Solid 2, which is not Solid 1 and not React. Its guides come with the installed version, so read them there and do not work from memory:

- **Before you edit Solid code,** read `node_modules/solid-js/skills/solid-2.0/SKILL.md`. Look names up in `node_modules/solid-js/CHEATSHEET.md`.
- **When a code appears,** such as `[REACTIVE_WRITE_IN_OWNED_SCOPE]`, read its section in `node_modules/solid-js/skills/reactivity-diagnostics/SKILL.md` and fix the cause. Do not hide it with `untrack`, `ownedWrite` or `runWithOwner(null, …)`. A code fails the test that caused it, and the linter catches many of the same mistakes.
- **To see what ran again and why,** read `node_modules/@solidjs/diagnostics/skills/agent-loops/SKILL.md`.

Three rules catch most mistakes:

1. Read props where you use them (`props.volume`). Do not destructure them, and pass values, not accessors.
2. `createEffect` takes two functions: the first reads, the second acts. Never write a signal in the first one, a memo or a component's body. For audio, use `createAudioEffect`: an error in a plain effect stops every update on the page.
3. A signal shows its new value after a flush. Code that writes a value and reads it back at once keeps it in a plain variable.

## Read before you change

- All packages: [architecture](docs/architecture.md), [testing sound](docs/testing.md)
- `tone-core`: [how a sound is played](packages/tone-core/docs/playback.md)
- `solid-tone`: [writing a component](packages/solid-tone/docs/components.md)
- `tone-mixer`: [the mixer](packages/tone-mixer/docs/mixer.md), [presets](packages/tone-mixer/docs/presets.md)
- `tone-sequencer`: [how the control room works](packages/tone-sequencer/docs/sequencer.md)
- `tone-song`: [the format](packages/tone-song/docs/format.md), [the composer](packages/tone-song/docs/composer.md)
