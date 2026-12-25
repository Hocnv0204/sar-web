import { describe, expect, it } from 'vitest'
import { drawBetaLactam } from '../../src/components/betaLactamDrawing'
import { LABS } from '../../src/config'
import { CORES, findDrug, type Build, type Core } from '../../src/lib/betaLactam'
import { resolveRef, topics } from '../../src/lib/data'
import { formatNumber, roundTo } from '../../src/lib/format'
import { HALF_LIVES, logD, partition, remaining, speciesPercent, splitDots, SUBSTITUENTS } from '../../src/lib/labs'

describe('liên kết từ bài học', () => {
  const sections = topics.flatMap((t) => t.sections)
  it.each(LABS.flatMap((l) => l.lessons.map((x) => [l.id, x.refs] as const)))('%s có mục bài học dẫn tới (%s)', (_, refs) => {
    expect(sections.some((s) => refs.every((r) => s.refs.includes(r)))).toBe(true)
  })
})

describe('bình chiết', () => {
  it('chất không ion hóa: logD = logP ở mọi pH', () => {
    for (const pH of [0, 7.4, 14]) expect(logD('none', 2.5, pH, 7)).toBe(2.5)
  })
  it('pH = pKa thì logD thấp hơn logP đúng log₁₀2', () => {
    for (const k of ['acid', 'base'] as const) expect(logD(k, 3, 5, 5)).toBeCloseTo(3 - Math.log10(2), 10)
  })
  it('acid giảm logD khi tăng pH, base thì ngược lại, không bao giờ vượt logP', () => {
    for (let pH = 0; pH < 14; pH++) {
      expect(logD('acid', 3, pH + 1, 5)).toBeLessThan(logD('acid', 3, pH, 5))
      expect(logD('base', 3, pH + 1, 9)).toBeGreaterThan(logD('base', 3, pH, 9))
      expect(logD('base', 3, pH, 9)).toBeLessThan(3)
    }
  })
  it('ba phần cộng lại 100% và khớp định nghĩa P, D', () => {
    const p = partition('base', 1, 7.4, 8)
    expect(p.octanol + p.neutral + p.ion).toBeCloseTo(100, 10)
    expect(p.octanol / p.neutral).toBeCloseTo(10, 8)
    expect(Math.log10(p.octanol / (p.neutral + p.ion))).toBeCloseTo(logD('base', 1, 7.4, 8), 10)
  })
  it('không vỡ số ở hai đầu thanh trượt', () => {
    for (const k of ['acid', 'base'] as const) for (const pH of [0, 14]) for (const pKa of [0, 14]) {
      const p = partition(k, 5, pH, pKa)
      for (const v of [logD(k, 5, pH, pKa), p.octanol, p.neutral, p.ion]) expect(Number.isFinite(v)).toBe(true)
      expect(splitDots([p.octanol, p.neutral, p.ion], 40).reduce((a, b) => a + b)).toBe(40)
    }
  })
})

describe('nhóm thế, theo bảng 5.2 và 5.3', () => {
  it('chỉ acetamido đi ngược ortho > meta > para', () => {
    for (const { name, activity: [o, m, p] } of SUBSTITUENTS) expect(name === 'NHCOCH₃' ? o < m && m < p : o > m && m > p, name).toBe(true)
  })
  it('Cl và acetamido khớp bảng trong bài học', () => {
    const rows = topics.flatMap((t) => t.sections).find((s) => s.refs.includes('B88') && Array.isArray(s.visual))!.visual as string[][]
    const text = (i: number) => SUBSTITUENTS[i]!.activity.map((v) => v.toLocaleString('vi-VN', { maximumFractionDigits: 3 }))
    expect(rows.find((r) => r[0] === 'Cl')!.slice(1)).toEqual(text(0))
    expect(rows.find((r) => r[0] === 'Acetamido')!.slice(1)).toEqual(text(5))
  })
})

describe('thời gian bán thải', () => {
  it('giảm một nửa sau mỗi t½', () => {
    expect(remaining(0, 9)).toBe(100)
    expect(remaining(9, 9)).toBe(50)
    expect(remaining(27, 9)).toBe(12.5)
  })
  it('t½ khớp bảng trong bài học', () => {
    const rows = topics.flatMap((t) => t.sections).find((s) => s.refs.includes('B95') && Array.isArray(s.visual))!.visual as string[][]
    for (const [name, , , half] of rows.slice(1)) expect(HALF_LIVES.find((d) => d.name === name)?.label, name).toBe(half)
  })
})

describe('nhiều nấc pKa', () => {
  const T4 = [4.5, 7.8, 10.2]
  it('tổng luôn 100%, tại pKa hai dạng kế tiếp bằng nhau', () => {
    for (let pH = 0; pH <= 14; pH += 0.5) expect(speciesPercent(pH, T4).reduce((a, b) => a + b)).toBeCloseTo(100, 10)
    T4.forEach((p, i) => { const s = speciesPercent(p, T4); expect(s[i]).toBeCloseTo(s[i + 1]!, 10) })
  })
  it('một nấc thì trùng Henderson–Hasselbalch', () => {
    expect(formatNumber(speciesPercent(8, [6])[1]!, 2)).toBe('99,01')
  })
})

describe('lắp β-lactam', () => {
  const all = (core: Core) => CORES[core].slots.reduce<Build[]>((acc, s) => acc.flatMap((b) => s.groups.map((g) => ({ ...b, [s.slot]: g.id }))), [{}])
  it.each(['penam', 'cephem'] as const)('%s: thuốc mẫu dùng nhóm có thật, không trùng nhau, nguồn mở được', (core) => {
    const { slots, drugs } = CORES[core]
    for (const d of drugs) {
      expect(findDrug(core, d.build), d.name).toBe(d)
      for (const s of slots) expect(s.groups.some((g) => g.id === d.build[s.slot]), `${d.name} ${s.slot}`).toBe(true)
    }
    for (const r of [...drugs, ...slots.flatMap((s) => s.groups)].flatMap((x) => x.refs)) expect(resolveRef(r)?.kind, r).toBe('slide')
    for (const s of slots) for (const g of s.groups) expect(drugs.some((d) => d.build[s.slot] === g.id), g.name).toBe(true)
  })
  it.each(['penam', 'cephem'] as const)('%s: mọi tổ hợp vẽ được, không có hai nguyên tử đè nhau', (core) => {
    for (const b of all(core)) {
      const { atoms } = drawBetaLactam(core, b)
      atoms.forEach((a, i) => {
        expect(Number.isFinite(a.x + a.y)).toBe(true)
        for (const c of atoms.slice(i + 1)) expect(Math.hypot(a.x - c.x, a.y - c.y), JSON.stringify([b, a, c])).toBeGreaterThan(0.4)
      })
    }
  })
})

it('roundTo không để lại sai số dấu phẩy động', () => expect([roundTo(7.3400001, 0.1), roundTo(0.30000004, 0.1), roundTo(47.2, 15)]).toEqual([7.3, 0.3, 45]))
