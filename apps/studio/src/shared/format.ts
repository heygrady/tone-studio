export function formatDb(db: number): string {
  if (!Number.isFinite(db)) return 'off'
  return db > 0 ? `+${db.toFixed(1)} dB` : `${db.toFixed(1)} dB`
}

export function formatSend(db: number | undefined): string {
  if (db === undefined || !Number.isFinite(db)) return 'off'
  return `${db.toFixed(1)} dB`
}

export function formatDuck(db: number): string {
  if (!Number.isFinite(db) || db <= 0) return 'off'
  return `-${db.toFixed(0)} dB`
}
