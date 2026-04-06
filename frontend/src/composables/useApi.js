/**
 * Base API : en dev avec proxy Vite, laisser VITE_API_URL vide pour utiliser /api
 * Sinon : import.meta.env.VITE_API_URL || 'http://localhost:5000'
 */
function getApiBase() {
  const env = import.meta.env.VITE_API_URL
  if (env && String(env).trim()) {
    return String(env).replace(/\/$/, '')
  }
  if (import.meta.env.DEV) {
    return ''
  }
  return 'http://localhost:5000'
}

const API_BASE = getApiBase()

function apiUrl(path) {
  const p = path.startsWith('/') ? path : `/${path}`
  if (!API_BASE) return p
  return `${API_BASE}${p}`
}

async function parseJson(res) {
  const text = await res.text()
  try {
    return text ? JSON.parse(text) : {}
  } catch {
    return { _raw: text, ok: res.ok }
  }
}

export function useApi() {
  const findSuffix = async (key, partitionIndex, targetNode, previousToken) => {
    const res = await fetch(apiUrl('/api/find-suffix'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key,
        partition_index: partitionIndex,
        target_node: targetNode,
        previous_token: previousToken,
      }),
    })
    const data = await parseJson(res)
    if (!res.ok) {
      const err = new Error(data.error || data.message || `HTTP ${res.status}`)
      err.data = data
      throw err
    }
    return data
  }

  const getRingState = async () => {
    const res = await fetch(apiUrl('/api/ring-state'))
    const data = await parseJson(res)
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
    return data
  }

  const runBenchmark = async (keys, targetNode) => {
    const res = await fetch(apiUrl('/api/benchmark'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keys, target_node: targetNode }),
    })
    const data = await parseJson(res)
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
    return data
  }

  const resetRing = async () => {
    const res = await fetch(apiUrl('/api/reset'), { method: 'POST' })
    const data = await parseJson(res)
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
    return data
  }

  return { findSuffix, getRingState, runBenchmark, resetRing, apiBase: API_BASE }
}
