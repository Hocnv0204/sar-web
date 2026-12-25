import { PART_GROUPS, PARTS, SLIDE_CAPTIONS, type Part } from '../config'
import docsJson from '../data/docs.json'
import sarJson from '../data/sar.json'
import { slugify } from './search'
import type { Question, RawSection, Source, Topic } from './types'

const raw = sarJson as unknown as {
  sources: Record<string, Source>
  topics: { id: number; title: string; sections: RawSection[] }[]
  questions: Question[]
}

export const sources = raw.sources
export const topics: Topic[] = raw.topics.map((t) => ({ ...t, sections: t.sections.map((s) => ({ ...s, id: s.id ?? slugify(s.heading) })) }))
export const questions = raw.questions
export const docs = docsJson as string[]

const byId = new Map(questions.map((q) => [q.id, q]))
export const getQuestion = (id: number) => byId.get(id)
export const getTopic = (id: number) => topics.find((t) => t.id === id)
export const topicTitle = (id: number) => getTopic(id)?.title ?? `Chủ đề ${id}`
export const partOf = (id: number) => PARTS.find((p) => id >= p.from && id <= p.to)
/** Số hiệu hiển thị cho người học, khớp với file Word. */
export const questionNo = (q: Question) => q.code ?? String(q.id)
export function partLabel(p: Part) {
  const no = (id: number) => { const q = getQuestion(id); return q ? questionNo(q) : id }
  return `${p.name}, câu ${no(p.from)}–${no(p.to)}`
}
/** Tìm cả phần đơn lẫn lựa chọn gộp của bộ lọc. */
const findPart = (id: number) => [...PARTS, ...PART_GROUPS].find((p) => p.id === id)
export const partName = (id: number) => findPart(id)?.name ?? `Phần ${id}`
export function inPart(qid: number, partId: number) {
  const p = findPart(partId)
  return !!p && qid >= p.from && qid <= p.to
}
export const sectionKey = (topicId: number, sectionId: string) => `${topicId}/${sectionId}`
export const sectionCount = topics.reduce((n, t) => n + t.sections.length, 0)

const CELLS = ['trên trái', 'trên phải', 'giữa trái', 'giữa phải', 'dưới trái', 'dưới phải']
/** Slide PowerPoint: số slide. PDF in 6 slide mỗi trang: số trang và vị trí, đúng cách ghi nguồn trong file Word. */
function placeOf(s: Source, n: number) {
  if (!s.pages || !s.count || Math.ceil(s.count / 6) !== s.pages) return `slide ${n}`
  return `trang ${Math.ceil(n / 6)}, ${CELLS[(n - 1) % 6]}`
}

export type RefInfo =
  | { kind: 'slide'; code: string; place: string; title: string; src: string; caption?: string }
  | { kind: 'link'; code: string; title: string; section: string; url: string; site: string }

const SITES: Record<string, string> = { 'dailymed.nlm.nih.gov': 'DailyMed', 'pubmed.ncbi.nlm.nih.gov': 'PubMed', 'pmc.ncbi.nlm.nih.gov': 'PubMed Central' }
function siteName(url: string) {
  const host = new URL(url).hostname.replace(/^www\./, '')
  return SITES[host] ?? host
}

export function resolveRef(code: string): RefInfo | null {
  const direct = sources[code]
  if (direct?.url) return { kind: 'link', code, title: direct.title, section: direct.section ?? '', url: direct.url, site: siteName(direct.url) }
  const m = /^([A-Z]+)(\d+)$/.exec(code)
  const deck = m && sources[m[1]!]
  if (!m || !deck || deck.url) return null // nguồn có url không có slide
  return { kind: 'slide', code, place: placeOf(deck, Number(m[2])), title: deck.title, src: `${import.meta.env.BASE_URL}slides/${code}.jpg`, caption: SLIDE_CAPTIONS[code] }
}
