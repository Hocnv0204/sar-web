import type { Question } from './types'

const GREEK: Record<string, string> = { α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta' }

/** Bỏ dấu tiếng Việt, đưa chỉ số trên/dưới về ký tự thường, đọc chữ Hy Lạp thành tên, coi gạch nối như dấu cách. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[αβγδ]/g, (c) => GREEK[c]!)
    .replace(/[-−–—\u2010\u2011]/g, ' ')
    .replace(/betalactam/g, 'beta lactam')
    .replace(/\s+/g, ' ')
    .trim()
}

export const slugify = (text: string) => normalize(text).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const cache = new WeakMap<Question, string>()
function haystack(q: Question) {
  let h = cache.get(q)
  if (h === undefined) cache.set(q, (h = normalize(`${q.original} ${q.answer}`)))
  return h
}

/** Chỉ gõ số ("73", "câu 73") hoặc mã ("C01", "p5") thì tìm theo số câu; còn lại phải khớp mọi từ. */
export function searchQuestions(list: Question[], query: string): Question[] {
  const q = normalize(query)
  if (!q) return list
  const code = /^(?:cau )?([a-z])0*(\d+)$/.exec(q)
  if (code) {
    const hit = list.filter((x) => x.code && x.code.toLowerCase().replace(/^([a-z])0+/, '$1') === code[1]! + code[2]!)
    if (hit.length) return hit
  }
  const num = /^(?:cau )?(\d+)$/.exec(q)
  if (num) {
    const hit = list.filter((x) => x.id === Number(num[1]))
    if (hit.length || q.startsWith('cau')) return hit
  }
  const words = q.split(' ')
  return list.filter((x) => words.every((w) => haystack(x).includes(w)))
}
