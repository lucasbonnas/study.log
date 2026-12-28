type Row = Record<string, unknown>

const mapKeys = (row: Row, rename: (key: string) => string): Row =>
  Object.fromEntries(Object.entries(row).map(([key, value]) => [rename(key), value]))

/** O banco usa snake_case; o app, camelCase. */
export const fromRow = <T>(row: Row): T =>
  mapKeys(row, (key) => key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase())) as T

export const toRow = (record: object): Row =>
  mapKeys(record as Row, (key) => key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`))
