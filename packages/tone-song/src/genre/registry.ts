import { DISCO_MANIFEST } from './discoManifest.js'
import { SPACE_PROG_MANIFEST } from './spaceProgManifest.js'
import { SYNTHWAVE_MANIFEST } from './synthwaveManifest.js'
import type { GenreManifest } from './types.js'

const REGISTRY = new Map<string, GenreManifest>([
  [SYNTHWAVE_MANIFEST.id, SYNTHWAVE_MANIFEST],
  [DISCO_MANIFEST.id, DISCO_MANIFEST],
  [SPACE_PROG_MANIFEST.id, SPACE_PROG_MANIFEST],
])

/** Register a Genre Pack v2 manifest by its `id` (replacing any prior entry with the same `id`). */
export function registerGenre(manifest: GenreManifest): GenreManifest {
  REGISTRY.set(manifest.id, manifest)
  return manifest
}

/** Look up a registered `GenreManifest` by `id`. */
export function getGenreManifest(id: string): GenreManifest | undefined {
  return REGISTRY.get(id)
}

/** Return an immutable snapshot of all registered `GenreManifest`s. */
export function listGenreManifests(): readonly GenreManifest[] {
  return [...REGISTRY.values()]
}
