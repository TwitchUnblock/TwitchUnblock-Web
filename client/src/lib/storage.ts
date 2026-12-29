// private windows can refuse localStorage
export function read<T>(key: string, fallback: T): T {
  try { return (JSON.parse(localStorage.getItem(key) ?? 'null') as T | null) ?? fallback } catch { return fallback }
}

/** false when the browser did not keep it */
export function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true } catch { return false }
}

export function forget(key: string) {
  try { localStorage.removeItem(key) } catch { /* no storage */ }
}
