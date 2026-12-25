# Development guide

How to set up, change and release this repo. [AGENTS.md](AGENTS.md) lists every command and what each package owns.

## Setup

1.  **Node and Yarn.** `.node-version` pins Node. Yarn itself is in the repo (`.yarn/releases`), so any `yarn` command on your machine starts the right version. [Vite+](https://viteplus.dev) can manage both.

2.  **Dependencies.** This also sets up the Git hooks, and needs no token:

    ```bash
    yarn
    ```

3.  **Older clones only.** A clone that used Husky still points Git at the old hooks, which are gone, so no hook runs. Switch it once. All worktrees of the clone share the setting:

    ```bash
    git config --unset core.hooksPath
    yarn vp hooks enable
    ```

    `yarn vp hooks status` shows whether the hooks are on.

## Make a change

1.  Create a branch: `git checkout -b my-branch`.
2.  Change the code. `yarn workspace @heygrady/tone-core test` tests one package.
3.  Run `yarn check` and `yarn test`. `yarn format` fixes formatting and lint.
4.  Commit with a conventional message, such as `fix(tone-core): keep the last voice`. The hooks block commits to `main`, format and lint the staged files, type-check the repo and check the message.
5.  If `tone-core` or `solid-tone` changed, run `yarn changeset` and commit the file it writes.
6.  Push and open a pull request. CI builds, checks and tests it.

Vite+ runs almost everything:

| Part | Does | Set up in |
| --- | --- | --- |
| `vp pack` | builds `dist`: ES modules and types, one file for each source file | `pack.config.ts`, `packages/*/vite.config.ts` |
| `vp run` | runs a script in several packages, in order | the `scripts` in `package.json` |
| `vp check` | format, lint and types | `vite.config.ts`, `tsconfig.base.json` |
| `vp test` | Vitest | `vite.config.ts`, `packages/*/vite.config.ts` |
| `vp staged` | formats and lints staged files | `vite.config.ts` |
| `vp hooks` | the Git hooks | `.vite-hooks/` |

`solid.config.ts` holds what the packages with SolidJS share: the compiler, and the development build of Solid for the tests.

These tools do what Vite+ does not:

| Tool | Does |
| --- | --- |
| Changesets | versions, changelogs and publishing |
| commitlint | commit messages |
| manypkg | the same dependency versions in every package |
| Playwright | one test of the sequencer in a real browser: `yarn workspace @heygrady/tone-sequencer test:e2e` |

## Dependencies

- A tool or library that several packages use has one version, in the `catalog` of `.yarnrc.yml`. A package asks for it with `"catalog:"`.
- Yarn refuses a version that has been public for less than 7 days.
- Tone.js is pinned to one exact version. A new version can change how every sound is heard, so upgrade it on its own and listen.
- `node-web-audio-api` is held back. See [the ticket](.devnotes/tickets/parked/261225-audio-web-audio-in-node.md).

## Add a package

1.  Copy `package.json`, `tsconfig.json` and `vite.config.ts` from the package that is most like it: `tone-math` for plain functions, `tone-mixer` for SolidJS.
2.  Change the name, the description and `repository.directory`, and take out the dependencies you do not need. Keep `"private": true` until something outside this repo needs it.
3.  Add `src/index.ts`, a test and a README.
4.  Run `yarn`, and add a row to the table in [AGENTS.md](AGENTS.md).

## Release

A push to `main` runs `.github/workflows/release.yml`. When there are changesets, it opens a pull request that raises the versions and writes the changelogs. Merging that pull request publishes to GitHub Packages.

Only packages without `"private": true` are published: `tone-core` and `solid-tone`.

To see what would be published, without publishing:

```bash
yarn changeset status --verbose
yarn workspace @heygrady/tone-core pack --dry-run
```

The `access` field in `package.json` does not decide who can see a package on GitHub Packages. The settings of the package on GitHub do.

## Install the packages in another project

GitHub Packages asks for a token, even for public packages. Create a GitHub personal access token (classic) with `read:packages`, and save it in `~/.yarnrc.yml`, not in the project:

```yaml
npmRegistries:
  "https://npm.pkg.github.com":
    npmAuthToken: "<token>"
```

In the project's own `.yarnrc.yml`, say where the packages are:

```yaml
npmScopes:
  heygrady:
    npmRegistryServer: "https://npm.pkg.github.com"
```
