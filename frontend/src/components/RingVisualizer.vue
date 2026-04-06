<script setup>
import { computed, ref, watch } from 'vue'
import { NODES, describeArcSegment, tokenToXY, labelPosition } from '../constants/nodes.js'

const props = defineProps({
  ringState: { type: Object, required: true },
  activeInsertion: { type: Object, default: null },
  loadingNode: { type: Number, default: 0 },
})

const emit = defineEmits(['node-click'])

const hoveredNode = ref(null)
const fly = ref({ show: false, cx: 250, cy: 250, token: null, color: '#fff' })

watch(
  () => props.activeInsertion,
  (ins, _old, onCleanup) => {
    if (!ins?.animating || ins.token == null) {
      fly.value.show = false
      return
    }
    const { x, y } = tokenToXY(ins.token)
    const n = NODES.find((node) => node.id === ins.node)
    fly.value = { show: true, cx: 250, cy: 250, token: ins.token, color: n?.color || '#fff' }
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        fly.value = { ...fly.value, cx: x, cy: y }
      })
    })
    const t = setTimeout(() => {
      fly.value.show = false
    }, 700)
    onCleanup(() => clearTimeout(t))
  },
  { deep: true },
)

const tokenDots = computed(() => {
  const dots = []
  for (const n of NODES) {
    const list = props.ringState[n.key] || []
    for (const item of list) {
      const tok = item.token
      const { x, y } = tokenToXY(tok)
      const isActive =
        props.activeInsertion &&
        props.activeInsertion.token === tok &&
        !props.activeInsertion.animating
      dots.push({
        x,
        y,
        token: tok,
        color: n.color,
        key: item.key,
        isActive,
        nodeId: n.id,
      })
    }
  }
  return dots
})

function countOnNode(nodeId) {
  const n = NODES.find((x) => x.id === nodeId)
  if (!n) return 0
  const list = props.ringState[n.key] || []
  return list.length
}

function onArcClick(nodeId) {
  emit('node-click', nodeId)
}
</script>

<template>
  <div class="relative w-full max-w-[min(100%,520px)] mx-auto">
    <svg
      viewBox="0 0 500 500"
      class="w-full h-auto drop-shadow-2xl"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <!-- Arcs -->
      <g v-for="(n, i) in NODES" :key="n.key">
        <path
          :d="describeArcSegment(i, 200)"
          fill="none"
          :stroke="n.color"
          stroke-width="14"
          stroke-linecap="round"
          :class="[
            loadingNode === n.id ? 'arc-loading' : '',
            'cursor-pointer transition-[stroke-width] duration-200',
          ]"
          :style="{ opacity: loadingNode === n.id ? undefined : hoveredNode === n.id ? 1 : 0.92 }"
          @mouseenter="hoveredNode = n.id"
          @mouseleave="hoveredNode = null"
          @click="onArcClick(n.id)"
        />
        <!-- stroke hover -->
        <title>{{ n.name }} — {{ countOnNode(n.id) }} token(s)</title>
      </g>

      <!-- Cercle intérieur guide -->
      <circle cx="250" cy="250" r="168" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="1" />

      <!-- Labels -->
      <g v-for="(n, i) in NODES" :key="'l-' + n.key">
        <text
          :x="labelPosition(i).x"
          :y="labelPosition(i).y"
          text-anchor="middle"
          class="fill-slate-200 font-sans text-[11px] font-semibold pointer-events-none"
          style="font-family: Inter, system-ui, sans-serif"
        >
          {{ n.name }}
        </text>
        <text
          :x="labelPosition(i).x"
          :y="labelPosition(i).y + 14"
          text-anchor="middle"
          class="fill-slate-400 font-mono text-[9px] pointer-events-none"
        >
          {{ n.labelShort }}
        </text>
      </g>

      <!-- Tokens -->
      <g v-for="(d, idx) in tokenDots" :key="d.key + '-' + d.token + '-' + idx">
        <circle
          :cx="d.x"
          :cy="d.y"
          r="4"
          :fill="d.color"
          :class="d.isActive ? 'ring-token-active' : ''"
          :filter="d.isActive ? 'url(#glow)' : undefined"
          style="transition: r 0.2s ease"
        />
      </g>

      <!-- Animation insertion -->
      <circle
        v-if="fly.show"
        :cx="fly.cx"
        :cy="fly.cy"
        r="6"
        :fill="fly.color"
        style="transition: cx 600ms ease-out, cy 600ms ease-out"
        class="opacity-95"
      />
    </svg>

    <!-- Tooltips HTML (accessibilité) -->
    <div
      v-if="hoveredNode"
      class="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-lg border border-white/10 bg-black/60 px-3 py-1.5 text-xs font-mono text-slate-200 backdrop-blur-md"
    >
      {{ NODES.find((x) => x.id === hoveredNode)?.name }} — {{ countOnNode(hoveredNode) }} token(s)
    </div>
  </div>
</template>
