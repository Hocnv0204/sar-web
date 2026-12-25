import type { Build, Core } from '../lib/betaLactam'
import { Drawing } from './Molecule'

const V = { tone: 'var' }
const S = { tone: 'var', anchor: 'start' as const }

/** Vẽ khung penam hoặc cephem cùng các nhóm đang chọn (màu hồng). */
export function drawBetaLactam(core: Core, build: Build): Drawing {
  const d = new Drawing()
  // Vòng β-lactam: mang mạch acyl (0,0), cầu nối (1,0), N (1,1), C=O (0,1).
  const c7 = d.atom(0, 0)
  const c6 = d.add(c7, 1, 0)
  const n = d.add(c6, 1, 1, 'N')
  const co = d.add(n, 0, 1)
  d.bond(co, c7)
  d.add(co, -0.7, 1.7, 'O', { order: 2 })
  d.add(c6, 1, -0.95, 'H', { stereo: 'hash' })
  if (build.alpha === 'ome') d.add(c7, 0, -1.05, 'OCH₃', { stereo: 'hash', ...V })
  else d.add(c7, 0, -0.95, 'H', { stereo: 'hash' })

  const acid = build.acid === 'ester' ? 'COOR′' : 'COOH'
  const acidStyle = { anchor: 'start' as const, tone: build.acid === 'ester' ? 'var' : '' }
  if (core === 'penam') {
    const s = d.add(c6, 1.951, -0.309, 'S')
    const c2 = d.add(s, 2.539, 0.5)
    const c3 = d.add(c2, 1.951, 1.309)
    d.bond(c3, n)
    d.add(c2, 3.4, 0, 'CH₃', { anchor: 'start' })
    d.add(c2, 3.4, 1, 'CH₃', { anchor: 'start' })
    d.add(c3, 2.26, 2.26, acid, { ...acidStyle, stereo: 'hash' })
    d.marks.push({ x: 0.22, y: 0.24, text: '6' }, { x: 0.8, y: 0.24, text: '5' })
  } else {
    const s = d.add(c6, 1.866, -0.5, 'S')
    const c2 = d.add(s, 2.732, 0)
    const c3 = d.add(c2, 2.732, 1)
    const c4 = d.atom(1.866, 1.5)
    d.bond(c3, c4, 2, { center: [1.866, 0.5] })
    d.bond(c4, n)
    d.add(c4, 1.866, 2.5, acid, acidStyle)
    drawC3(d, c3, build.c3)
    d.marks.push({ x: 0.22, y: 0.24, text: '7' }, { x: 0.8, y: 0.24, text: '6' }, { x: 2.45, y: 0.76, text: '3' }, { x: 1.866, y: 1.16, text: '4' })
  }

  const nh = d.add(c7, -0.87, -0.5, 'N', { stereo: 'wedge' })
  d.atom(-0.87, -0.92, 'H')
  const acyl = d.add(nh, -1.73, 0)
  d.add(acyl, -1.73, 1, 'O', { order: 2 })
  drawAcyl(d, acyl, build.r)
  return d
}

/** Cα (hoặc nguyên tử vòng gắn thẳng vào C=O) đặt ở (−2,6; −0,5). */
function drawAcyl(d: Drawing, acyl: number, id?: string) {
  const a = d.add(acyl, -2.6, -0.5, '', V)
  const next = (label = '') => d.add(a, -3.46, 0, label, V)
  const phenyl = (at: number, dx: number, dy: number) => d.ring(6, at, dx, dy, [0, 2, 4])
  const oxime = (tail: string) => d.add(d.add(a, -2.6, -1.5, 'N', { order: 2, ...V }), -1.73, -2, tail, S)
  const aminothiazole = () => {
    // Gắn qua C4; đi theo vòng: C4, N3, C2, S1, C5.
    const ring = d.ring(5, next(), -0.866, 0.5, [1, 4], { 1: 'N', 3: 'S' })
    d.add(ring[2]!.id, ring[2]!.ox, ring[2]!.oy, 'H₂N', { tone: 'var', anchor: 'end' })
  }
  switch (id) {
    case 'benzyl':
      phenyl(next(), -0.866, 0.5)
      break
    case 'phenoxy':
      phenyl(d.add(next('O'), -4.33, -0.5, '', V), -0.866, -0.5)
      break
    case 'dimethoxy': {
      const ring = phenyl(a, -0.866, -0.5)
      for (const i of [1, 5]) {
        const { id: ortho, ox, oy } = ring[i]!
        d.add(ortho, ox, oy, 'OCH₃', S)
      }
      break
    }
    case 'isoxazolyl': {
      // Gắn qua C4; đi theo vòng: C4, C3 (mang phenyl), N2, O1, C5 (mang methyl).
      const ring = d.ring(5, a, -0.866, -0.5, [1, 4], { 2: 'N', 3: 'O' })
      const [, c3, , , c5] = ring
      phenyl(d.add(c3!.id, c3!.ox, c3!.oy, '', V), c3!.ox - d.atoms[c3!.id]!.x, c3!.oy - d.atoms[c3!.id]!.y)
      d.add(c5!.id, c5!.ox, c5!.oy, 'CH₃', S)
      break
    }
    case 'amino':
      phenyl(next(), -0.866, 0.5)
      d.add(a, -2.6, -1.5, 'NH₂', S)
      break
    case 'carboxy':
      d.ring(5, next(), -0.866, 0.5, [0, 3], { 2: 'S' })
      d.add(a, -2.6, -1.5, 'COOH', S)
      break
    case 'ureido': {
      // Nhóm 4-ethyl-2,3-dioxopiperazin-1-carboxamido của piperacillin.
      d.add(a, -3.46, 0, 'C₆H₅', { tone: 'var', anchor: 'end' })
      const nh = d.add(a, -2.6, -1.5, 'NH', S)
      const co = d.add(nh, -3.46, -2, '', V)
      d.add(co, -3.46, -3, 'O', { order: 2, ...V })
      const n1 = d.add(co, -4.33, -1.5, 'N', V)
      const c2 = d.add(n1, -5.2, -1, '', V)
      d.add(c2, -5.2, 0, 'O', { order: 2, ...V })
      const c3 = d.add(c2, -6.06, -1.5, '', V)
      d.add(c3, -6.93, -1, 'O', { order: 2, ...V })
      const n4 = d.add(c3, -6.06, -2.5, 'N', V)
      d.add(n4, -6.93, -3, 'C₂H₅', { tone: 'var', anchor: 'end' })
      d.bond(d.add(d.add(n4, -5.2, -3, '', V), -4.33, -2.5, '', V), n1)
      break
    }
    case 'thienyl':
      d.ring(5, next(), -0.866, 0.5, [0, 2], { 4: 'S' })
      break
    case 'furyl':
      d.ring(5, next(), -0.866, 0.5, [0, 2], { 4: 'O' })
      oxime('OCH₃')
      break
    case 'atmox':
      aminothiazole()
      oxime('OCH₃')
      break
    case 'atcm':
      aminothiazole()
      oxime('OCH₂COOH')
      break
    case 'atcp':
      aminothiazole()
      oxime('OC(CH₃)₂COOH')
      break
  }
}

function drawC3(d: Drawing, c3: number, id?: string) {
  const text = { methyl: 'CH₃', acetoxy: 'CH₂OCOCH₃', carbamoyl: 'CH₂OCONH₂', vinyl: 'CH=CH₂' }[id ?? '']
  if (text) {
    d.add(c3, 3.6, 1.5, text, S)
    return
  }
  const n = d.add(d.add(c3, 3.6, 1.5, '', V), 4.46, 1, 'N⁺', V)
  if (id === 'pyridinium') d.ring(6, n, 0.866, -0.5, [0, 2, 4])
  else {
    d.ring(5, n, 0.866, -0.5)
    d.add(n, 4.46, 2, 'CH₃', S)
  }
}
