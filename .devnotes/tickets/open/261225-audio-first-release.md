---
title: Publish tone-core 1.0.0 and solid-tone 2.0.0
status: open
track: audio
created: 2026-12-25
updated: 2026-12-25
---

The split, the move to Vite+ and the move to Solid 2 are done. Nothing of it is published yet. Hexagonoids needs both packages.

What to know:

- **The name `tone-core` was used before,** for the maths helpers, up to 0.2.0. Those are now in `tone-math`, which is private. The changeset makes the new package 1.0.0, and its changelog says that it is a different package.
- **New packages on GitHub Packages are private.** `access` in `package.json` does not change that. A workflow of another repo needs a token that can read them: a personal token with `read:packages`, or its own `GITHUB_TOKEN` after each package gives that repo access. If the packages are public, anyone can install them, still with a token.
- The CI and release workflows were rewritten and have not run yet.

## Done when

- [ ] CI passes on the pull request to `main`.
- [ ] The release workflow opens its pull request, with `tone-core` 1.0.0 and `solid-tone` 2.0.0 and no other release.
- [ ] Both are published.
- [ ] Hexagonoids installs them from GitHub Packages, in its own CI too.

## Log

- 2026-12-25: filed. Versions, changelogs and tarballs were checked in a copy of the repo, without publishing.
