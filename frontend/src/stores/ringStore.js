import { defineStore } from 'pinia'
import { useApi } from '../composables/useApi.js'

const LS_RING = '1million_ring_state'
const LS_HISTORY = '1million_history'
const LS_BENCH = '1million_benchmark'

function emptyRingState() {
  return {
    node_1: [],
    node_2: [],
    node_3: [],
    node_4: [],
    node_5: [],
  }
}

function loadJson(key, fallback) {
  try {
    const s = localStorage.getItem(key)
    if (!s) return fallback
    return JSON.parse(s)
  } catch {
    return fallback
  }
}

function saveJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val))
  } catch {
    /* quota */
  }
}

export const useRingStore = defineStore('ring', {
  state: () => ({
    ringState: loadJson(LS_RING, emptyRingState()),
    history: loadJson(LS_HISTORY, []),
    benchmark: loadJson(LS_BENCH, null),
    activeInsertion: null,
    isLoading: false,
    loadingNode: 0,
    /** Dernier token par index de partition (ordre sur une même série) */
    lastTokenByPartition: {},
  }),

  getters: {
    totalTokens: (s) => {
      let n = 0
      for (let i = 1; i <= 5; i++) {
        const arr = s.ringState[`node_${i}`]
        if (Array.isArray(arr)) n += arr.length
      }
      return n
    },
  },

  actions: {
    persistRing() {
      saveJson(LS_RING, this.ringState)
    },
    persistHistory() {
      saveJson(LS_HISTORY, this.history)
    },
    persistBenchmark() {
      if (this.benchmark) saveJson(LS_BENCH, this.benchmark)
    },

    pushHistory(entry) {
      const h = [...this.history, entry].slice(-20)
      this.history = h
      this.persistHistory()
    },

    clearHistory() {
      this.history = []
      saveJson(LS_HISTORY, [])
    },

    async fetchRingState() {
      const { getRingState } = useApi()
      try {
        const data = await getRingState()
        this.ringState = { ...emptyRingState(), ...data }
        this.persistRing()
      } catch (e) {
        console.warn('fetchRingState:', e.message)
      }
    },

    async insertKey(baseKey, partitionIndex, targetNode) {
      const { findSuffix } = useApi()
      const pk = `${partitionIndex}_${targetNode}`
      const prev = this.lastTokenByPartition[pk] != null ? this.lastTokenByPartition[pk] : -1

      this.isLoading = true
      this.loadingNode = targetNode

      try {
        const res = await findSuffix(baseKey, partitionIndex, targetNode, prev)

        this.lastTokenByPartition[pk] = res.token

        this.activeInsertion = {
          token: res.token,
          node: res.node,
          animating: true,
        }

        await this.fetchRingState()

        this.pushHistory({
          finalKey: res.final_key,
          token: res.token,
          node: res.node,
          iterations: res.iterations,
          timeMs: res.time_ms,
          partition: partitionIndex,
          at: Date.now(),
        })

        setTimeout(() => {
          this.activeInsertion = { ...this.activeInsertion, animating: false }
        }, 900)

        return res
      } finally {
        this.isLoading = false
        this.loadingNode = 0
      }
    },

    async runBenchmark(keys, targetNode) {
      const { runBenchmark } = useApi()
      this.isLoading = true
      try {
        const data = await runBenchmark(keys, targetNode)
        this.benchmark = data
        this.persistBenchmark()
        await this.fetchRingState()
        return data
      } finally {
        this.isLoading = false
      }
    },

    async resetRing() {
      const { resetRing } = useApi()
      this.isLoading = true
      let apiError = null
      try {
        await resetRing()
      } catch (e) {
        apiError = e
      } finally {
        // Toujours vider le front + localStorage (UI cohérente même si l’API échoue ou si une requête est restée bloquée)
        this.ringState = emptyRingState()
        this.history = []
        this.benchmark = null
        this.lastTokenByPartition = {}
        this.activeInsertion = null
        localStorage.removeItem(LS_RING)
        localStorage.removeItem(LS_HISTORY)
        localStorage.removeItem(LS_BENCH)
        this.isLoading = false
      }
      if (apiError) throw apiError
    },
  },
})
