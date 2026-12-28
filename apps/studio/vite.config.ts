import { appendFile, mkdir, readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import solid from '@solidjs/vite-plugin'
import { defineConfig, type Plugin } from 'vite-plus'

const LABELS_PATH = resolve(
  import.meta.dirname,
  '../../.local/music-labels.jsonl'
)
const TELEMETRY_PATH = resolve(
  import.meta.dirname,
  '../../.local/dj-telemetry.jsonl'
)

async function readAllLabels(): Promise<unknown[]> {
  try {
    const raw = await readFile(LABELS_PATH, 'utf8')
    const out: unknown[] = []
    for (const line of raw.split('\n')) {
      const trimmed = line.trim()
      if (trimmed.length === 0) continue
      try {
        out.push(JSON.parse(trimmed))
      } catch {
        // Ignore malformed lines.
      }
    }
    return out
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw error
  }
}

function musicLabelsApi(): Plugin {
  return {
    name: 'studio-music-labels-api',
    configureServer(server) {
      server.middlewares.use('/api/telemetry', (req, res, next) => {
        if (req.method !== 'POST') {
          next()
          return
        }
        let body = ''
        req.on('data', (chunk: Buffer | string) => {
          body += chunk.toString()
        })
        req.on('end', () => {
          void (async () => {
            const parsed = JSON.parse(body) as Record<string, unknown>
            await mkdir(dirname(TELEMETRY_PATH), { recursive: true })
            await appendFile(
              TELEMETRY_PATH,
              `${JSON.stringify(parsed)}\n`,
              'utf8'
            )
            res.statusCode = 201
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: true }))
          })().catch((error: unknown) => {
            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json')
            res.end(
              JSON.stringify({
                ok: false,
                error: error instanceof Error ? error.message : String(error),
              })
            )
          })
        })
      })
      server.middlewares.use('/api/labels', (req, res, next) => {
        if (req.method === 'GET') {
          void readAllLabels()
            .then((labels) => {
              res.statusCode = 200
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ labels }))
            })
            .catch(next)
          return
        }
        if (req.method === 'POST') {
          let body = ''
          req.on('data', (chunk: Buffer | string) => {
            body += chunk.toString()
          })
          req.on('end', () => {
            void (async () => {
              const parsed = JSON.parse(body) as Record<string, unknown>
              await mkdir(dirname(LABELS_PATH), { recursive: true })
              await appendFile(
                LABELS_PATH,
                `${JSON.stringify(parsed)}\n`,
                'utf8'
              )
              const all = await readAllLabels()
              res.statusCode = 201
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ ok: true, count: all.length }))
            })().catch((error: unknown) => {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json')
              res.end(
                JSON.stringify({
                  ok: false,
                  error: error instanceof Error ? error.message : String(error),
                })
              )
            })
          })
          return
        }
        next()
      })
    },
  }
}

export default defineConfig({
  plugins: [solid(), musicLabelsApi()],
  server: { port: 4350, strictPort: true },
  preview: { port: 4351, strictPort: true },
  build: { target: 'es2024' },
})
