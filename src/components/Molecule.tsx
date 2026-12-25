type Anchor = 'start' | 'middle' | 'end'
interface Atom { x: number; y: number; label: string; anchor: Anchor; tone: string }
interface Bond { a: number; b: number; order: 1 | 2; tone: string; stereo?: 'wedge' | 'hash'; center?: [number, number] }
type AtomOptions = { anchor?: Anchor; tone?: string }

/** Bản vẽ công thức cấu tạo. Đơn vị là một độ dài liên kết, trục y hướng xuống. */
export class Drawing {
  atoms: Atom[] = []
  bonds: Bond[] = []
  marks: { x: number; y: number; text: string }[] = []

  atom(x: number, y: number, label = '', { anchor = 'middle', tone = '' }: AtomOptions = {}) {
    return this.atoms.push({ x, y, label, anchor, tone }) - 1
  }
  bond(a: number, b: number, order: 1 | 2 = 1, more: Partial<Bond> = {}) {
    this.bonds.push({ a, b, order, tone: this.atoms[b]!.tone, ...more })
    return b
  }
  /** Nối thêm một nguyên tử vào `from`. */
  add(from: number, x: number, y: number, label = '', o: AtomOptions & { order?: 1 | 2; stereo?: 'wedge' | 'hash' } = {}) {
    return this.bond(from, this.atom(x, y, label, o), o.order, { stereo: o.stereo })
  }
  /** Vòng đều n cạnh có đỉnh `first`, tâm nằm theo hướng (dx, dy) tính từ đỉnh đó. `doubles` là các cạnh có nối đôi. */
  ring(n: number, first: number, dx: number, dy: number, doubles: number[] = [], labels: Record<number, string> = {}) {
    const { x, y, tone } = this.atoms[first]!
    const r = 0.5 / Math.sin(Math.PI / n)
    const len = Math.hypot(dx, dy)
    const cx = x + (dx / len) * r
    const cy = y + (dy / len) * r
    const start = Math.atan2(y - cy, x - cx)
    const ids = [first]
    for (let i = 1; i < n; i++) {
      const t = start + (2 * Math.PI * i) / n
      ids.push(this.atom(cx + r * Math.cos(t), cy + r * Math.sin(t), labels[i] ?? '', { tone }))
    }
    ids.forEach((id, i) => this.bond(id, ids[(i + 1) % n]!, doubles.includes(i) ? 2 : 1, { tone, center: [cx, cy] }))
    return ids.map((id) => ({ id, ...this.out(id, cx, cy) }))
  }
  /** Điểm cách nguyên tử một liên kết, hướng ra ngoài tâm vòng. */
  private out(id: number, cx: number, cy: number) {
    const { x, y } = this.atoms[id]!
    const d = Math.hypot(x - cx, y - cy)
    return { ox: x + (x - cx) / d, oy: y + (y - cy) / d }
  }
}

const U = 40
const FONT = 18
const CHAR = 0.31

export function Molecule({ drawing, label }: { drawing: Drawing; label: string }) {
  const { atoms, bonds, marks } = drawing
  const box = atoms.flatMap((a) => {
    const w = [...a.label].length * CHAR
    const left = a.anchor === 'start' ? 0.2 : a.anchor === 'end' ? w : w / 2
    return [{ x: a.x - left, y: a.y - 0.35 }, { x: a.x + (a.anchor === 'start' ? w : a.anchor === 'end' ? 0.2 : w / 2), y: a.y + 0.35 }]
  })
  for (const m of marks) box.push({ x: m.x - 0.5, y: m.y - 0.2 }, { x: m.x + 0.5, y: m.y + 0.2 })
  const x0 = Math.min(...box.map((p) => p.x)) - 0.2
  const y0 = Math.min(...box.map((p) => p.y)) - 0.1
  const w = Math.max(...box.map((p) => p.x)) + 0.2 - x0
  const h = Math.max(...box.map((p) => p.y)) + 0.1 - y0
  return (
    <svg className="mol" viewBox={`${x0 * U} ${y0 * U} ${w * U} ${h * U}`} style={{ maxWidth: w * U * 1.15 }} role="img" aria-label={label}>
      {bonds.map((b, i) => <BondLine key={i} bond={b} atoms={atoms} />)}
      {atoms.map((a, i) => a.label && (
        <text key={i} className={a.tone} fontSize={FONT} textAnchor={a.anchor} x={(a.x + (a.anchor === 'start' ? -0.17 : a.anchor === 'end' ? 0.17 : 0)) * U} y={a.y * U + FONT * 0.36}>
          {a.label}
        </text>
      ))}
      {marks.map((m) => <text key={m.text} className="mark" fontSize={13} textAnchor="middle" x={m.x * U} y={m.y * U + 5}>{m.text}</text>)}
    </svg>
  )
}

function BondLine({ bond, atoms }: { bond: Bond; atoms: Atom[] }) {
  const a = atoms[bond.a]!
  const b = atoms[bond.b]!
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  const ux = (b.x - a.x) / len
  const uy = (b.y - a.y) / len
  const from = a.label ? 0.28 : 0
  const to = len - (b.label ? 0.28 : 0)
  // Điểm ở khoảng cách t dọc liên kết, lệch s sang bên.
  const p = (t: number, s = 0) => `${((a.x + ux * t - uy * s) * U).toFixed(1)} ${((a.y + uy * t + ux * s) * U).toFixed(1)}`
  const cls = `bond ${bond.tone}`
  if (bond.stereo === 'wedge') return <path className={`${cls} fill`} d={`M${p(from)}L${p(to, 0.1)}L${p(to, -0.1)}Z`} />
  if (bond.stereo === 'hash') {
    const n = 5
    return <path className={cls} strokeWidth={2} d={Array.from({ length: n }, (_, i) => { const t = from + ((to - from) * (i + 0.6)) / n; const s = 0.03 + (0.09 * i) / n; return `M${p(t, s)}L${p(t, -s)}` }).join('')} />
  }
  if (bond.order === 1) return <path className={cls} d={`M${p(from)}L${p(to)}`} />
  if (!bond.center) return <path className={cls} d={`M${p(from, 0.07)}L${p(to, 0.07)}M${p(from, -0.07)}L${p(to, -0.07)}`} />
  // Trong vòng: nét thứ hai ngắn hơn, nằm về phía tâm.
  const side = Math.sign(ux * (bond.center[1] - a.y) - uy * (bond.center[0] - a.x)) * 0.14
  return <path className={cls} d={`M${p(from)}L${p(to)}M${p(Math.max(from, 0.14), side)}L${p(Math.min(to, len - 0.14), side)}`} />
}
