<script setup>
import { ref, computed } from 'vue'
import { Bar, Line, Doughnut } from 'vue-chartjs'
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
  ArcElement,
  PointElement,
  LineElement,
  Filler,
} from 'chart.js'
import { useRingStore } from '../stores/ringStore.js'
import { NODES } from '../constants/nodes.js'

ChartJS.register(
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
  ArcElement,
  PointElement,
  LineElement,
  Filler,
)

const store = useRingStore()
const targetNode = ref(2)
const loading = ref(false)

const bench = computed(() => store.benchmark)

const barData = computed(() => {
  const r = bench.value?.results
  if (!Array.isArray(r) || !r.length) {
    return { labels: [], datasets: [] }
  }
  const labels = r.map((x, i) => x.key || x.name || `K${i + 1}`)
  const colors = r.map((x) => {
    const n = x.target_node ?? targetNode.value
    return NODES[n - 1]?.color || '#3b82f6'
  })
  return {
    labels,
    datasets: [
      {
        label: 'Itérations',
        data: r.map((x) => x.iterations ?? x.iteration ?? 0),
        backgroundColor: colors,
        borderRadius: 4,
      },
    ],
  }
})

const barOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { ticks: { color: '#94a3b8', maxRotation: 45, minRotation: 45 } },
    y: { ticks: { color: '#94a3b8' }, beginAtZero: true },
  },
}

const lineData = computed(() => {
  const r = bench.value?.results
  if (!Array.isArray(r) || !r.length) {
    return { labels: [], datasets: [] }
  }
  const labels = r.map((_, i) => `${i + 1}`)
  return {
    labels,
    datasets: [
      {
        label: 'Temps CPU (ms)',
        data: r.map((x) => x.time_ms ?? x.time ?? 0),
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59,130,246,0.1)',
        fill: true,
        tension: 0.2,
      },
    ],
  }
})

const lineOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#e2e8f0' } } },
  scales: {
    x: { ticks: { color: '#94a3b8' } },
    y: { ticks: { color: '#94a3b8' }, beginAtZero: true },
  },
}

const doughnutData = computed(() => {
  const d = bench.value?.distribution
  if (!d) {
    return { labels: [], datasets: [] }
  }
  const labels = NODES.map((n) => n.name)
  const data = NODES.map((n) => d[n.key] ?? 0)
  return {
    labels,
    datasets: [
      {
        data,
        backgroundColor: NODES.map((n) => n.color),
        borderWidth: 0,
      },
    ],
  }
})

const doughnutOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom', labels: { color: '#e2e8f0' } },
  },
}

async function run50() {
  loading.value = true
  try {
    const keys = Array.from({ length: 50 }, (_, i) => `Bench_${i + 1}`)
    await store.runBenchmark(keys, targetNode.value)
  } catch (e) {
    console.error(e)
    alert(e.message || 'Erreur benchmark')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end gap-4">
      <div>
        <label class="mb-1 block text-xs text-slate-500">Nœud cible (benchmark)</label>
        <select
          v-model.number="targetNode"
          class="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm"
        >
          <option v-for="n in 5" :key="n" :value="n">Node {{ n }}</option>
        </select>
      </div>
      <button
        type="button"
        :disabled="loading || store.isLoading"
        class="rounded-xl bg-node2 px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:brightness-110 disabled:opacity-40"
        @click="run50"
      >
        {{ loading ? 'Calcul…' : 'Lancer benchmark (50 insertions)' }}
      </button>
    </div>

    <div
      v-if="bench"
      class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <div class="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
        <p class="text-xs text-slate-500">Itérations moyennes</p>
        <p class="font-mono text-2xl text-slate-100">{{ bench.avg_iterations?.toFixed?.(2) ?? '—' }}</p>
      </div>
      <div class="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
        <p class="text-xs text-slate-500">Temps moyen (ms)</p>
        <p class="font-mono text-2xl text-slate-100">{{ bench.avg_time_ms?.toFixed?.(2) ?? '—' }}</p>
      </div>
      <div class="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
        <p class="text-xs text-slate-500">Pire cas (max itérations)</p>
        <p class="font-mono text-2xl text-node5">{{ bench.max_iterations ?? '—' }}</p>
      </div>
      <div class="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
        <p class="text-xs text-slate-500">Meilleur cas (min itérations)</p>
        <p class="font-mono text-2xl text-node3">{{ bench.min_iterations ?? '—' }}</p>
      </div>
    </div>
    <p v-if="bench && bench.order_valid === false" class="text-sm text-node5">
      Ordre des tokens invalide (order_valid: false)
    </p>

    <div class="grid gap-6 lg:grid-cols-1">
      <div class="h-72 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
        <h3 class="mb-2 text-sm font-medium text-slate-300">Itérations par insertion</h3>
        <Bar v-if="barData.labels.length" :data="barData" :options="barOptions" />
        <p v-else class="py-16 text-center text-sm text-slate-600">Lance un benchmark pour afficher le graphe.</p>
      </div>
      <div class="h-64 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
        <h3 class="mb-2 text-sm font-medium text-slate-300">Temps CPU (ms)</h3>
        <Line v-if="lineData.labels.length" :data="lineData" :options="lineOptions" />
        <p v-else class="py-12 text-center text-sm text-slate-600">—</p>
      </div>
      <div class="h-72 max-w-md rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
        <h3 class="mb-2 text-sm font-medium text-slate-300">Répartition par nœud</h3>
        <Doughnut v-if="doughnutData.labels.length" :data="doughnutData" :options="doughnutOptions" />
        <p v-else class="py-12 text-center text-sm text-slate-600">—</p>
      </div>
    </div>
  </div>
</template>
