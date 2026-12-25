export type Kind = 'acid' | 'base'

/** % dạng ion hóa của chất đơn chức (A⁻ với acid, BH⁺ với base). pKa của base là pKa của acid liên hợp. */
export function ionizedPercent(kind: Kind, pH: number, pKa: number): number {
  return 100 / (1 + 10 ** (kind === 'acid' ? pKa - pH : pH - pKa))
}
