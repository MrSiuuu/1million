<script setup>
import { ref } from 'vue'
import { NODES, describeArcSegment, tokenToXY } from '../constants/nodes.js'
import { useRingStore } from '../stores/ringStore.js'

const store = useRingStore()
const MINI_R = 130

const examples = [
  {
    left: { key: 'Commande_1', node: 4, token: 731000, label: '731k' },
    right: { key: 'Commande_1_3', node: 2, token: 247000, label: '247k' },
  },
  {
    left: { key: 'Commande_2', node: 1, token: 89000, label: '89k' },
    right: { key: 'Commande_2_7', node: 2, token: 312000, label: '312k' },
  },
  {
    left: { key: 'Commande_3', node: 3, token: 445000, label: '445k' },
    right: { key: 'Commande_3_1', node: 2, token: 398000, label: '398k' },
  },
]

const customKey = ref('MaCommande')
const customTarget = ref(2)
const customPartition = ref(1)
const customResult = ref(null)
const customLoading = ref(false)

function leftDots() {
  return examples.map((e) => {
    const { x, y } = tokenToXY(e.left.token, MINI_R)
    return { x, y }
  })
}

function rightDots() {
  return examples.map((e) => {
    const { x, y } = tokenToXY(e.right.token, MINI_R)
    return { c: NODES[e.right.node - 1]?.color || '#94a3b8', x, y }
  })
}

async function testCustom() {
  customLoading.value = true
  customResult.value = null
  try {
    const res = await store.insertKey(customKey.value.trim(), customPartition.value, customTarget.value)
    customResult.value = res
  } catch (e) {
    alert(e.message || 'Erreur API')
  } finally {
    customLoading.value = false
  }
}

</script>

<template>
  <div class="space-y-8">
    <div class="grid gap-6 lg:grid-cols-2">
      <div class="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
        <h3 class="mb-2 text-center text-sm font-semibold text-slate-400">
          SANS suffixe (Murmur3 pur) — exemples
        </h3>
        <svg viewBox="0 0 500 500" class="mx-auto h-48 w-full max-w-sm">
          <g v-for="(n, i) in NODES" :key="'a-' + n.key">
            <path
              :d="describeArcSegment(i, MINI_R)"
              fill="none"
              :stroke="n.color"
              stroke-width="10"
              opacity="0.25"
            />
          </g>
          <g v-for="(d, i) in leftDots()" :key="'ld-' + i">
            <circle :cx="d.x" :cy="d.y" r="6" fill="#64748b" />
          </g>
        </svg>
        <p class="mt-2 text-center text-xs text-node5">❌ 3 nœuds différents, ordre perdu (illustration)</p>
      </div>
      <div class="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
        <h3 class="mb-2 text-center text-sm font-semibold text-slate-400">
          AVEC suffixe (1MILLION) — exemples
        </h3>
        <svg viewBox="0 0 500 500" class="mx-auto h-48 w-full max-w-sm">
          <g v-for="(n, i) in NODES" :key="'b-' + n.key">
            <path
              :d="describeArcSegment(i, MINI_R)"
              fill="none"
              :stroke="n.color"
              stroke-width="10"
              opacity="0.35"
            />
          </g>
          <g v-for="(d, i) in rightDots()" :key="'rd-' + i">
            <circle :cx="d.x" :cy="d.y" r="6" :fill="d.c" />
          </g>
        </svg>
        <p class="mt-2 text-center text-xs text-node3">✅ Même nœud, ordre préservé (illustration)</p>
      </div>
    </div>

    <div class="overflow-x-auto rounded-xl border border-white/10">
      <table class="w-full text-left text-sm">
        <thead>
          <tr class="border-b border-white/10 bg-black/30 text-slate-400">
            <th class="p-3">Sans suffixe</th>
            <th class="p-3">Avec suffixe</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in examples" :key="i" class="border-b border-white/5">
            <td class="p-3 font-mono text-slate-400">
              {{ row.left.key }} → Node {{ row.left.node }} ({{ row.left.label }})
            </td>
            <td class="p-3 font-mono text-slate-200">
              {{ row.right.key }} → Node {{ row.right.node }} ({{ row.right.label }})
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
      <h3 class="mb-4 text-sm font-semibold text-slate-300">Tester avec ma propre clé</h3>
      <p class="mb-4 text-xs text-slate-500">
        Appelle <code class="rounded bg-black/40 px-1">POST /api/find-suffix</code> (via le store) pour placer la clé avec suffixe.
      </p>
      <div class="flex flex-wrap gap-3">
        <input
          v-model="customKey"
          type="text"
          class="min-w-[200px] flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 font-mono text-sm"
          placeholder="Clé"
        />
        <input
          v-model.number="customPartition"
          type="number"
          min="1"
          class="w-24 rounded-lg border border-white/10 bg-black/30 px-3 py-2 font-mono text-sm"
        />
        <select v-model.number="customTarget" class="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm">
          <option v-for="n in 5" :key="n" :value="n">Node {{ n }}</option>
        </select>
        <button
          type="button"
          :disabled="customLoading || !customKey.trim()"
          class="rounded-xl bg-node4 px-4 py-2 text-sm font-semibold text-black disabled:opacity-40"
          @click="testCustom"
        >
          {{ customLoading ? '…' : 'Comparer / insérer' }}
        </button>
      </div>
      <pre
        v-if="customResult"
        class="mt-4 overflow-x-auto rounded-lg border border-white/10 bg-black/40 p-3 font-mono text-xs text-slate-300"
        >{{ JSON.stringify(customResult, null, 2) }}</pre>
    </div>
  </div>
</template>
