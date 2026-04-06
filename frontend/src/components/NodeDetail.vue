<script setup>
import { computed } from 'vue'
import { NODES } from '../constants/nodes.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  nodeId: { type: Number, default: 0 },
  ringState: { type: Object, required: true },
})

const emit = defineEmits(['close'])

const node = computed(() => NODES.find((n) => n.id === props.nodeId))

const items = computed(() => {
  if (!node.value) return []
  const list = props.ringState[node.value.key] || []
  return [...list].sort((a, b) => a.token - b.token)
})

const loadPct = computed(() => {
  return Math.min(100, (items.value.length / 20) * 100)
})

function ts(item) {
  return item.timestamp ?? item.at ?? item.ts ?? '—'
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="open && node"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        @click.self="emit('close')"
      >
        <Transition name="modal-content">
          <div
            v-if="open && node"
            class="max-h-[85vh] w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-[#12121f] shadow-2xl"
            role="dialog"
            aria-modal="true"
          >
            <header
              class="relative flex items-center justify-between px-5 py-4 text-white"
              :style="{ backgroundColor: node.color + '33', borderBottom: `1px solid ${node.color}55` }"
            >
              <div>
                <h2 class="text-lg font-bold">{{ node.name }}</h2>
                <p class="font-mono text-xs opacity-90">
                  Tokens {{ node.min.toLocaleString() }} → {{ node.max.toLocaleString() }}
                </p>
              </div>
              <button
                type="button"
                class="rounded-lg p-2 text-2xl leading-none text-white/80 hover:bg-white/10"
                aria-label="Fermer"
                @click="emit('close')"
              >
                ×
              </button>
            </header>

            <div class="px-5 py-3">
              <div class="mb-3 h-2 w-full overflow-hidden rounded-full bg-black/40">
                <div
                  class="h-full transition-all duration-300"
                  :style="{ width: loadPct + '%', backgroundColor: node.color }"
                />
              </div>
              <p class="text-xs text-slate-500">
                Charge : {{ items.length }} / 20 (affichage indicatif)
              </p>
            </div>

            <ul class="max-h-64 space-y-2 overflow-y-auto px-5 pb-6 font-mono text-xs">
              <li
                v-for="(item, idx) in items"
                :key="idx"
                class="grid grid-cols-[1fr_auto_auto_auto] gap-2 rounded-lg border border-white/5 bg-black/20 px-3 py-2 text-slate-300"
              >
                <span class="truncate text-slate-400">{{ item.key }}</span>
                <span :style="{ color: node.color }">{{ item.token }}</span>
                <span class="text-slate-500">p{{ item.partition }}</span>
                <span class="text-slate-600">{{ ts(item) }}</span>
              </li>
              <li v-if="!items.length" class="py-8 text-center text-slate-600">Aucun token sur ce nœud.</li>
            </ul>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>
