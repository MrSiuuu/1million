/** Plages tokens & couleurs (cahier des charges) */
export const NODES = [
  { id: 1, key: 'node_1', name: 'Node 1', color: '#3b82f6', min: 0, max: 199_999, labelShort: '0 → 199k' },
  { id: 2, key: 'node_2', name: 'Node 2', color: '#8b5cf6', min: 200_000, max: 399_999, labelShort: '200k → 399k' },
  { id: 3, key: 'node_3', name: 'Node 3', color: '#10b981', min: 400_000, max: 599_999, labelShort: '400k → 599k' },
  { id: 4, key: 'node_4', name: 'Node 4', color: '#f59e0b', min: 600_000, max: 799_999, labelShort: '600k → 799k' },
  { id: 5, key: 'node_5', name: 'Node 5', color: '#ef4444', min: 800_000, max: 1_000_000, labelShort: '800k → 1M' },
]

export function getNodeIdForToken(token) {
  const t = Number(token)
  for (const n of NODES) {
    if (t >= n.min && t <= n.max) return n.id
  }
  return 1
}

export function tokenToAngleRad(token) {
  const n = NODES.find((x) => token >= x.min && token <= x.max) || NODES[0]
  const span = n.max - n.min || 1
  const frac = (token - n.min) / span
  const arcIndex = n.id - 1
  const startDeg = -90 + arcIndex * 72
  const deg = startDeg + frac * 72
  return (deg * Math.PI) / 180
}

const CX = 250
const CY = 250
const R = 200

export function tokenToXY(token, r = R) {
  const rad = tokenToAngleRad(Number(token))
  return {
    x: CX + r * Math.cos(rad),
    y: CY + r * Math.sin(rad),
  }
}

/** Arc SVG path pour le i-ème segment (0..4), rayon r */
export function describeArcSegment(i, r = 200) {
  const startDeg = -90 + i * 72
  const endDeg = -90 + (i + 1) * 72
  const rads = (d) => (d * Math.PI) / 180
  const x1 = CX + r * Math.cos(rads(startDeg))
  const y1 = CY + r * Math.sin(rads(startDeg))
  const x2 = CX + r * Math.cos(rads(endDeg))
  const y2 = CY + r * Math.sin(rads(endDeg))
  const largeArc = 0
  return `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`
}

export function labelPosition(i, rLabel = 228) {
  const midDeg = -90 + i * 72 + 36
  const rad = (midDeg * Math.PI) / 180
  return {
    x: CX + rLabel * Math.cos(rad),
    y: CY + rLabel * Math.sin(rad),
  }
}
