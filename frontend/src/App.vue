<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRingStore } from './stores/ringStore.js'
import RingVisualizer from './components/RingVisualizer.vue'
import CommandPanel from './components/CommandPanel.vue'
import BenchmarkChart from './components/BenchmarkChart.vue'
import CompareView from './components/CompareView.vue'
import NodeDetail from './components/NodeDetail.vue'

const store = useRingStore()
const tab = ref('sim')
const detailNode = ref(0)

onMounted(() => {
  store.fetchRingState()
})

const totalTokens = computed(() => store.totalTokens)

function onNodeClick(nodeId) {
  detailNode.value = nodeId
}

function closeDetail() {
  detailNode.value = 0
}
</script>

<template>
  <div class="min-h-screen flex flex-col font-sans">
    <header class="border-b border-white/10 bg-black/20 px-6 py-6 backdrop-blur-md">
      <h1 class="font-mono text-4xl font-bold tracking-tight text-white md:text-5xl">1MILLION</h1>
      <p class="mt-1 text-sm text-slate-400 md:text-base">Distributed Ring Simulator</p>
      <nav class="mt-6 flex flex-wrap gap-2">
        <button
          v-for="t in [
            { id: 'sim', label: 'Simulateur' },
            { id: 'bench', label: 'Benchmark' },
            { id: 'cmp', label: 'Comparaison' },
          ]"
          :key="t.id"
          type="button"
          class="rounded-lg px-4 py-2 text-sm font-medium transition"
          :class="
            tab === t.id
              ? 'bg-white/15 text-white'
              : 'text-slate-500 hover:bg-white/5 hover:text-slate-200'
          "
          @click="tab = t.id"
        >
          {{ t.label }}
        </button>
      </nav>
    </header>

    <main class="flex flex-1 flex-col gap-6 p-4 md:p-6">
      <div v-if="tab === 'sim'" class="flex flex-col gap-6 lg:flex-row lg:items-start">
        <section class="min-h-[420px] w-full lg:w-[65%] lg:max-w-[65%]">
          <div class="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
            <RingVisualizer
              :ring-state="store.ringState"
              :active-insertion="store.activeInsertion"
              :loading-node="store.loadingNode"
              @node-click="onNodeClick"
            />
          </div>
        </section>
        <section class="w-full shrink-0 lg:w-[35%] lg:max-w-[35%]">
          <CommandPanel />
        </section>
      </div>

      <BenchmarkChart v-else-if="tab === 'bench'" />
      <CompareView v-else-if="tab === 'cmp'" />
    </main>

    <footer class="border-t border-white/10 px-6 py-4 text-center text-xs text-slate-600">
      Tokens stockés (total) :
      <span class="font-mono text-slate-400">{{ totalTokens }}</span>
    </footer>

    <NodeDetail
      :open="detailNode > 0"
      :node-id="detailNode"
      :ring-state="store.ringState"
      @close="closeDetail"
    />
  </div>
</template>
