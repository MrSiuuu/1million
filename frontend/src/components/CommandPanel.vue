<script setup>
import { ref, computed } from 'vue'
import { useRingStore } from '../stores/ringStore.js'

const store = useRingStore()

const panelTab = ref('manual')
const baseKey = ref('')
const partitionIndex = ref(1)
const targetNode = ref(2)
const lastResult = ref(null)

const demoRunning = ref(false)
const demoPaused = ref(false)
const demoProgress = ref(0)
let demoAbort = false

const DEMO_STEPS = [
  ...[1, 2, 3, 4, 5].map((p) => ({
    key: `Commandes_Issa_${p}`,
    partition: p,
    target: 2,
  })),
  ...[1, 2, 3, 4, 5].map((p) => ({
    key: `Orders_Client_${p}`,
    partition: p,
    target: 4,
  })),
]

async function onInsert() {
  lastResult.value = null
  const res = await store.insertKey(baseKey.value.trim(), partitionIndex.value, targetNode.value)
  lastResult.value = res
}

async function runDemoStep() {
  for (let i = 0; i < DEMO_STEPS.length; i++) {
    if (demoAbort) break
    while (demoPaused.value && !demoAbort) {
      await new Promise((r) => setTimeout(r, 200))
    }
    if (demoAbort) break
    const step = DEMO_STEPS[i]
    await store.insertKey(step.key, step.partition, step.target)
    demoProgress.value = Math.round(((i + 1) / DEMO_STEPS.length) * 100)
    await new Promise((r) => setTimeout(r, 1200))
  }
  demoRunning.value = false
  demoPaused.value = false
}

async function startDemo() {
  demoAbort = false
  demoPaused.value = false
  demoProgress.value = 0
  demoRunning.value = true
  store.$patch({ lastTokenByPartition: {} })
  await runDemoStep()
}

function pauseDemo() {
  demoPaused.value = !demoPaused.value
}

function resetDemo() {
  demoAbort = true
  demoRunning.value = false
  demoPaused.value = false
  demoProgress.value = 0
}

const historyLines = computed(() => [...store.history].reverse())

async function resetAll() {
  try {
    await store.resetRing()
  } catch (e) {
    alert(
      (e.message || 'Erreur reset API') +
        '\n\nLe stockage local a quand même été vidé côté navigateur.',
    )
  }
}
</script>

<template>
  <div
    class="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md shadow-xl"
  >
    <div class="mb-4 flex gap-2 rounded-lg border border-white/10 bg-black/20 p-1">
      <button
        type="button"
        class="flex-1 rounded-md px-3 py-2 text-sm font-medium transition"
        :class="
          panelTab === 'manual'
            ? 'bg-white/10 text-white'
            : 'text-slate-400 hover:text-slate-200'
        "
        @click="panelTab = 'manual'"
      >
        Mode manuel
      </button>
      <button
        type="button"
        class="flex-1 rounded-md px-3 py-2 text-sm font-medium transition"
        :class="
          panelTab === 'demo'
            ? 'bg-white/10 text-white'
            : 'text-slate-400 hover:text-slate-200'
        "
        @click="panelTab = 'demo'"
      >
        Mode démo
      </button>
    </div>

    <!-- Manuel -->
    <div v-show="panelTab === 'manual'" class="space-y-4">
      <div>
        <label class="mb-1 block text-xs font-medium text-slate-400">Clé métier</label>
        <input
          v-model="baseKey"
          type="text"
          placeholder="ex: Commande_Issa"
          class="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 font-mono text-sm text-slate-100 outline-none ring-0 focus:border-node1"
        />
      </div>
      <div>
        <label class="mb-1 block text-xs font-medium text-slate-400">Index de partition</label>
        <input
          v-model.number="partitionIndex"
          type="number"
          min="1"
          class="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 font-mono text-sm"
        />
      </div>
      <div>
        <label class="mb-1 block text-xs font-medium text-slate-400">Nœud cible</label>
        <select
          v-model.number="targetNode"
          class="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm"
        >
          <option v-for="n in 5" :key="n" :value="n">Node {{ n }}</option>
        </select>
      </div>
      <button
        type="button"
        :disabled="store.isLoading || !baseKey.trim()"
        class="w-full rounded-xl bg-node1 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:brightness-110 disabled:opacity-40"
        @click="onInsert"
      >
        Insérer
      </button>

      <Transition name="slide-down">
        <div
          v-if="lastResult"
          class="overflow-hidden rounded-xl border border-white/10 bg-black/40 p-3 font-mono text-xs"
        >
          <div class="grid grid-cols-2 gap-2 text-slate-300">
            <span class="text-slate-500">Suffixe</span>
            <span class="text-node2">{{ lastResult.suffix }}</span>
            <span class="text-slate-500">Token</span>
            <span>{{ lastResult.token }}</span>
            <span class="text-slate-500">Itérations</span>
            <span>{{ lastResult.iterations }}</span>
            <span class="text-slate-500">Temps (ms)</span>
            <span>{{ lastResult.time_ms }}</span>
          </div>
        </div>
      </Transition>
    </div>

    <!-- Démo -->
    <div v-show="panelTab === 'demo'" class="space-y-4">
      <div class="h-2 w-full overflow-hidden rounded-full bg-black/40">
        <div
          class="h-full bg-gradient-to-r from-node1 to-node2 transition-all duration-300"
          :style="{ width: demoProgress + '%' }"
        />
      </div>
      <div class="flex gap-2">
        <button
          type="button"
          :disabled="store.isLoading && !demoRunning"
          class="flex-1 rounded-xl bg-node3 px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
          @click="startDemo"
        >
          Lancer la démo
        </button>
        <button
          type="button"
          :disabled="!demoRunning"
          class="rounded-xl border border-white/15 px-3 py-2 text-sm disabled:opacity-40"
          @click="pauseDemo"
        >
          {{ demoPaused ? 'Reprendre' : 'Pause' }}
        </button>
        <button
          type="button"
          class="rounded-xl border border-white/15 px-3 py-2 text-sm"
          @click="resetDemo"
        >
          Reset
        </button>
      </div>
      <p class="text-xs text-slate-500">
        10 insertions (Issa → Node 2, Orders → Node 4), 1200 ms entre chaque.
      </p>
    </div>

    <div class="mt-4 flex justify-end">
      <button
        type="button"
        class="text-xs text-slate-500 underline decoration-slate-600 hover:text-node4"
        @click="resetAll"
      >
        Réinitialiser l’anneau (API + stockage local)
      </button>
    </div>

    <!-- Historique -->
    <div class="mt-6 border-t border-white/10 pt-4">
      <div class="mb-2 flex items-center justify-between">
        <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Historique (20 max)
        </h3>
        <button
          type="button"
          class="text-xs text-node4 hover:underline"
          @click="store.clearHistory()"
        >
          Effacer l'historique
        </button>
      </div>
      <ul
        class="max-h-[200px] space-y-1 overflow-y-auto rounded-lg border border-white/5 bg-black/20 p-2 text-xs font-mono"
      >
        <li v-if="!historyLines.length" class="text-slate-600">Aucune insertion pour l’instant.</li>
        <li
          v-for="(h, i) in historyLines"
          :key="i"
          class="flex justify-between gap-2 border-b border-white/5 py-1 text-slate-300 last:border-0"
        >
          <span class="truncate text-slate-400">{{ h.finalKey }}</span>
          <span
            class="shrink-0"
            :style="{
              color:
                ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444'][h.node - 1],
            }"
          >
            {{ h.token }}
          </span>
          <span class="shrink-0 text-slate-500">{{ h.iterations }} it.</span>
        </li>
      </ul>
    </div>
  </div>
</template>
