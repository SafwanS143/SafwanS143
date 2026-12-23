// The three Magnet graphics. Each draws one frame for a progress of 0 to 1, and
// the quantities are the real ones: a line per source, a cell per byte, a mark
// per executable.

const INK = '#1b2340'
const DUSK = '#2f3f8f'
const EMPTY = '#dcdfdc'

const clamp = (x) => Math.min(1, Math.max(0, x))
const ease = (x) => {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}
const mix = (a, b, t) => a + (b - a) * t

/** Repeatable randomness, so nothing reshuffles between frames. */
function seeded(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

// -- One telemetry pipeline -------------------------------------------------

export const SOURCES = [
  { name: '6 EKS clusters', n: 6 },
  { name: '50+ Lambda functions', n: 50 },
  { name: 'ECS', n: 1 },
  { name: '20+ edge resources', n: 20 },
]
const GAP = 7
const UNITS = SOURCES.reduce((n, s) => n + s.n, 0) + GAP * SOURCES.length

/** Where each source's lines start, as shares of the height. */
export const SOURCE_AT = (() => {
  let at = GAP / 2
  return SOURCES.map((s) => {
    const top = at
    at += s.n + GAP
    return { ...s, top: top / UNITS, middle: (top + s.n / 2) / UNITS }
  })
})()

const LINES = (() => {
  const rnd = seeded(11)
  return SOURCE_AT.flatMap((s) =>
    Array.from({ length: s.n }, (_, i) => ({
      y: s.top + (i + 0.5) / UNITS,
      knots: Array.from({ length: 5 }, () => 0.04 + rnd() * 0.92),
      late: rnd(),
    })),
  )
})()

export function pipeline(ctx, w, h, p) {
  const n = 48
  const pack = Math.max(8, h * 0.028) / LINES.length
  ctx.lineWidth = Math.max(1, w / 620)
  ctx.lineJoin = 'round'
  LINES.forEach((l, i) => {
    const q = ease((p * 1.35 - l.late * 0.35) / 1)
    ctx.strokeStyle = q > 0.98 ? DUSK : INK
    ctx.globalAlpha = mix(0.5, 1, q)
    ctx.beginPath()
    for (let k = 0; k <= n; k++) {
      const x = k / n
      // Tangled: through its own knots. Merged: into the pack by a third of the way.
      const f = x * 5
      const a = Math.min(4, Math.floor(f))
      const from = a === 0 ? l.y : l.knots[a - 1]
      const tangled = mix(from, l.knots[a], ease(f - a))
      const merged = mix(l.y, 0.5 + ((i - LINES.length / 2) * pack) / h, ease(x / 0.42))
      const y = mix(tangled, merged, q) * h
      if (k) ctx.lineTo(x * w, y)
      else ctx.moveTo(0, y)
    }
    ctx.stroke()
  })
  ctx.globalAlpha = 1
}

// -- Room to deploy ---------------------------------------------------------

const SIDE = 64
export const BYTES = SIDE * SIDE
const FULL = Math.round(BYTES * 0.96)
const AFTER = Math.round(BYTES * 0.37)

// The order the cells empty in: from the top down, with a ragged edge.
const RANK = (() => {
  const rnd = seeded(5)
  const order = Array.from({ length: BYTES }, (_, i) => ({ i, k: Math.floor(i / SIDE) + rnd() * 9 })).sort((a, b) => a.k - b.k)
  const rank = new Uint16Array(BYTES)
  order.forEach((o, at) => { rank[o.i] = BYTES - at })
  return rank
})()

export const bytesUsed = (p) => Math.round(mix(FULL, AFTER, ease(p)))

export function bytes(ctx, w, h, p) {
  const used = bytesUsed(p)
  const cell = Math.min(w, h) / SIDE
  const x0 = (w - cell * SIDE) / 2
  const gap = cell > 5 ? 1 : 0.6
  for (const full of [false, true]) {
    ctx.fillStyle = full ? DUSK : EMPTY
    ctx.beginPath()
    for (let i = 0; i < BYTES; i++) {
      if (RANK[i] <= used === full) ctx.rect(x0 + (i % SIDE) * cell, Math.floor(i / SIDE) * cell, cell - gap, cell - gap)
    }
    ctx.fill()
  }
}

// -- Smaller containers -----------------------------------------------------

const COLS = 20
const ROWS = 16
const MARKS = (() => {
  const rnd = seeded(23)
  const all = Array.from({ length: COLS * ROWS }, (_, i) => ({ i, k: rnd() })).sort((a, b) => a.k - b.k)
  return all.map((m, at) => ({ col: m.i % COLS, row: Math.floor(m.i / COLS), keep: at < 20 ? at : -1, late: at / all.length }))
})()

export const marksLeft = (p) => MARKS.filter((m) => m.keep >= 0 || p * 1.4 < 0.1 + m.late).length

/** The box is the image: its area ends up 65% smaller. */
export function container(ctx, w, h, p) {
  const shrink = ease((p - 0.35) / 0.6)
  const bw = Math.min(w, h * 1.25) - 4
  const bh = bw / 1.25
  const k = mix(1, Math.sqrt(0.35), shrink)
  const x0 = (w - bw * k) / 2
  const y0 = (h - bh) / 2 + bh * (1 - k)
  // What it used to take up
  ctx.lineWidth = 2
  ctx.strokeStyle = '#b9bebd'
  ctx.strokeRect((w - bw) / 2, (h - bh) / 2, bw, bh)
  ctx.lineWidth = Math.max(3, w / 160)
  ctx.strokeStyle = INK
  ctx.strokeRect(x0, y0, bw * k, bh * k)
  const pad = 0.05
  for (const m of MARKS) {
    const out = m.keep >= 0 ? 0 : ease((p * 1.4 - m.late) / 0.12)
    if (out >= 1) continue
    let u = (m.col + 0.5) / COLS
    let v = (m.row + 0.5) / ROWS
    let size = (bw * (1 - pad * 2)) / COLS * 0.62
    if (m.keep >= 0) {
      u = mix(u, ((m.keep % 5) + 0.5) / 5, shrink)
      v = mix(v, (Math.floor(m.keep / 5) + 0.5) / 4, shrink)
      size *= mix(1, 1.5, shrink)
    }
    const s = size * (1 - out)
    ctx.fillStyle = m.keep >= 0 ? DUSK : INK
    ctx.fillRect(x0 + bw * k * (pad + u * (1 - pad * 2)) - s / 2, y0 + bh * k * (pad + v * (1 - pad * 2)) - s / 2, s, s)
  }
}
