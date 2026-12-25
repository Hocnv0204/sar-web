import { ionizedPercent, type Kind } from './ionization'

/* Bình chiết octanol – nước */

export type Solute = Kind | 'none'

/** Giả định của sơ đồ A100: chỉ dạng trung hòa vào được octanol, nên D = P × phần trung hòa trong nước. */
export function logD(kind: Solute, logP: number, pH: number, pKa: number): number {
  return logP + Math.log10(kind === 'none' ? 1 : 1 - ionizedPercent(kind, pH, pKa) / 100)
}

/** Phần trăm chất ở từng nơi khi hai lớp có thể tích bằng nhau. */
export function partition(kind: Solute, logP: number, pH: number, pKa: number) {
  const d = 10 ** logD(kind, logP, pH, pKa)
  const water = 100 / (1 + d)
  const ion = kind === 'none' ? 0 : (water * ionizedPercent(kind, pH, pKa)) / 100
  return { octanol: 100 - water, neutral: water - ion, ion }
}

/** Chia `total` chấm theo tỷ lệ, tổng luôn đủ (phần dư lớn nhất được ưu tiên). */
export function splitDots(parts: number[], total: number): number[] {
  const sum = parts.reduce((a, b) => a + b, 0)
  const exact = parts.map((p) => (p / sum) * total)
  const out = exact.map(Math.floor)
  const order = exact.map((v, i) => [v - out[i]!, i] as const).sort((a, b) => b[0] - a[0])
  const left = total - out.reduce((a, b) => a + b, 0)
  for (const [, i] of order.slice(0, left)) out[i]!++
  return out
}

/* Vị trí nhóm thế: bảng 5.2 (slide B88) và bảng 5.3 (slide B89) */

export const POSITIONS = ['Ortho', 'Meta', 'Para'] as const
export interface Substituent {
  name: string
  /** Cách viết khi nhóm nằm bên trái vòng. */
  left: string
  activity: readonly [ortho: number, meta: number, para: number]
}
export const SUBSTITUENTS: Substituent[] = [
  { name: 'Cl', left: 'Cl', activity: [5, 0.52, 0.085] },
  { name: 'NO₂', left: 'O₂N', activity: [2, 0.39, 0.028] },
  { name: 'CH₃', left: 'H₃C', activity: [1.71, 0.66, 0.09] },
  { name: 'OCH₃', left: 'H₃CO', activity: [1.71, 0.91, 0.54] },
  { name: 'OC₆H₅', left: 'C₆H₅O', activity: [2, 0.3, 0.001] },
  { name: 'NHCOCH₃', left: 'H₃COCHN', activity: [0.075, 0.13, 0.36] },
]

/* Thuốc còn lại theo thời gian: slide B95 và B98 */

export interface HalfLife {
  name: string
  /** Phút, [thấp, cao]. */
  half: readonly [number, number]
  label: string
}
const hours = (name: string, a: number, b: number): HalfLife => ({ name, half: [a * 60, b * 60], label: `${a}–${b} giờ` })
export const HALF_LIVES: HalfLife[] = [
  { name: 'Esmolol', half: [9, 9], label: 'khoảng 9 phút' },
  hours('Propranolol', 2, 5),
  hours('Metoprolol', 3, 5),
  hours('Atenolol', 6, 10),
  hours('Carvedilol', 7, 10),
  hours('Bisoprolol', 9, 12),
  hours('Sotalol', 15, 17),
  hours('Nadolol', 16, 24),
]
export const remaining = (minutes: number, half: number) => 100 * 0.5 ** (minutes / half)

/* Nhiều nấc pKa: slide A68 */

/** Phần trăm từng dạng, từ dạng còn đủ H⁺ tới dạng đã mất hết, theo các nấc phân ly kế tiếp. */
export function speciesPercent(pH: number, pKas: readonly number[]): number[] {
  const logs = [0]
  for (const pKa of pKas) logs.push(logs.at(-1)! + pH - pKa)
  const top = Math.max(...logs)
  const weights = logs.map((l) => 10 ** (l - top))
  const sum = weights.reduce((a, b) => a + b, 0)
  return weights.map((w) => (w / sum) * 100)
}
