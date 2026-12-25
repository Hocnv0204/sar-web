import { HISTORY_LIMIT } from '../config'
import { getQuestion } from './data'
import { grade } from './grading'
import type { AnswerValue, AppState, Exam, ExamResult, QuizItem } from './types'

export const emptyState = (): AppState => ({
  version: 1,
  learned: {},
  lastTopic: null,
  stats: {},
  saved: [],
  practice: null,
  exam: null,
  history: [],
})

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

const toggle = (list: number[], id: number) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

export const toggleSaved = (s: AppState, qid: number): AppState => ({ ...s, saved: toggle(s.saved, qid) })

export function toggleLearned(s: AppState, key: string, topic: number): AppState {
  const { [key]: was, ...rest } = s.learned
  return { ...s, lastTopic: topic, learned: was ? rest : { ...s.learned, [key]: true } }
}

export function recordAnswer(s: AppState, qid: number, answer: AnswerValue, now: number): AppState {
  const q = getQuestion(qid)
  if (!q) return s
  const status = grade(q, answer)
  if (status === 'blank') return s
  const old = s.stats[qid] ?? { correct: 0, wrong: 0 }
  const stat = {
    correct: old.correct + (status === 'correct' ? 1 : 0),
    wrong: old.wrong + (status === 'wrong' ? 1 : 0),
    last: status,
    at: now,
  }
  return { ...s, stats: { ...s.stats, [qid]: stat } }
}

/* Luyện tập */

export const startPractice = (s: AppState, label: string, items: QuizItem[]): AppState =>
  items.length ? { ...s, practice: { id: newId(), label, items, answers: {}, current: 0 } } : s

export function answerPractice(s: AppState, qid: number, answer: AnswerValue, now: number): AppState {
  if (!s.practice || s.practice.answers[qid] !== undefined) return s
  return recordAnswer({ ...s, practice: { ...s.practice, answers: { ...s.practice.answers, [qid]: answer } } }, qid, answer, now)
}

export function retryPractice(s: AppState, qid: number): AppState {
  if (!s.practice) return s
  const { [qid]: _, ...answers } = s.practice.answers
  return { ...s, practice: { ...s.practice, answers } }
}

/** current === items.length nghĩa là đã tới bảng tổng kết lượt luyện. */
export const goPractice = (s: AppState, current: number): AppState =>
  s.practice ? { ...s, practice: { ...s.practice, current: Math.min(s.practice.items.length, Math.max(0, current)) } } : s

/* Thi thử */

export function startExam(s: AppState, label: string, items: QuizItem[], minutes: number, now: number): AppState {
  if (s.exam || !items.length) return s
  const exam: Exam = { id: newId(), label, startedAt: now, deadline: now + minutes * 60_000, items, answers: {}, flags: [], current: 0 }
  return { ...s, exam }
}

/** Mọi thao tác sửa bài đều bị từ chối sau thời điểm hết hạn. */
function editExam(s: AppState, now: number, edit: (e: Exam) => Partial<Exam>): AppState {
  return s.exam && now < s.exam.deadline ? { ...s, exam: { ...s.exam, ...edit(s.exam) } } : s
}

export const answerExam = (s: AppState, qid: number, answer: AnswerValue, now: number) =>
  editExam(s, now, (e) => ({ answers: { ...e.answers, [qid]: answer } }))

export const clearExamAnswer = (s: AppState, qid: number, now: number) =>
  editExam(s, now, (e) => {
    const { [qid]: _, ...answers } = e.answers
    return { answers }
  })

export const flagExam = (s: AppState, qid: number, now: number) => editExam(s, now, (e) => ({ flags: toggle(e.flags, qid) }))

export const goExam = (s: AppState, current: number, now: number) =>
  editExam(s, now, (e) => ({ current: Math.min(e.items.length - 1, Math.max(0, current)) }))

/** Nộp bài. Gọi lại với cùng id không tạo thêm kết quả, nên hết giờ hay nhiều tab đều chỉ nộp một lần. */
export function submitExam(s: AppState, examId: string, now: number): AppState {
  const e = s.exam
  if (!e || e.id !== examId) return s
  const auto = now >= e.deadline
  const finishedAt = auto ? e.deadline : now
  const result: ExamResult = {
    id: e.id,
    label: e.label,
    startedAt: e.startedAt,
    finishedAt,
    auto,
    items: e.items.flatMap((it) => {
      const q = getQuestion(it.qid)
      if (!q) return []
      const answer = e.answers[it.qid] ?? null
      return [{ ...it, topic: q.topic, answer, status: grade(q, answer) }]
    }),
  }
  let next: AppState = { ...s, exam: null }
  if (s.history.some((h) => h.id === examId)) return next
  for (const it of result.items) if (it.answer !== null) next = recordAnswer(next, it.qid, it.answer, finishedAt)
  return { ...next, history: [result, ...s.history].slice(0, HISTORY_LIMIT) }
}

export const cancelExam = (s: AppState): AppState => ({ ...s, exam: null })

/* Xóa dữ liệu */

export interface ClearChoice {
  learned: boolean
  results: boolean
  saved: boolean
}

export function clearData(s: AppState, c: ClearChoice): AppState {
  const blank = emptyState()
  return {
    ...s,
    ...(c.learned && { learned: blank.learned, lastTopic: null }),
    ...(c.results && { stats: {}, practice: null, exam: null, history: [] }),
    ...(c.saved && { saved: [] }),
  }
}

/* Đọc lại dữ liệu đã lưu: bỏ phần hỏng thay vì làm sập ứng dụng. */

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function validItems(v: unknown): v is QuizItem[] {
  return (
    Array.isArray(v) &&
    v.length > 0 &&
    v.every((i) => isObj(i) && isNum(i.qid) && Array.isArray(i.order) && i.order.every(isNum))
  )
}
/** Lượt đang làm dở chỉ dùng tiếp được khi mọi câu còn trong bộ dữ liệu và số phương án không đổi. */
const playable = (items: QuizItem[]) =>
  items.every((i) => {
    const q = getQuestion(i.qid)
    return q && [...i.order].sort((a, b) => a - b).every((x, k) => x === k) && i.order.length === q.options.length
  })

export function parseState(text: string | null): AppState {
  const s = emptyState()
  let v: unknown
  try {
    v = JSON.parse(text ?? 'null')
  } catch {
    return s
  }
  if (!isObj(v) || v.version !== 1) return s
  if (isObj(v.learned)) s.learned = Object.fromEntries(Object.keys(v.learned).map((k) => [k, true as const]))
  if (isNum(v.lastTopic)) s.lastTopic = v.lastTopic
  if (isObj(v.stats)) {
    for (const [k, x] of Object.entries(v.stats)) {
      if (isObj(x) && isNum(x.correct) && isNum(x.wrong) && (x.last === 'correct' || x.last === 'wrong'))
        s.stats[Number(k)] = { correct: x.correct, wrong: x.wrong, last: x.last, at: isNum(x.at) ? x.at : 0 }
    }
  }
  if (Array.isArray(v.saved)) s.saved = [...new Set(v.saved.filter(isNum))]
  const p = v.practice
  if (isObj(p) && validItems(p.items) && playable(p.items) && isObj(p.answers) && isNum(p.current)) s.practice = p as unknown as AppState['practice']
  const e = v.exam
  if (isObj(e) && validItems(e.items) && playable(e.items) && isObj(e.answers) && Array.isArray(e.flags) && isNum(e.current) && isNum(e.deadline) && isNum(e.startedAt))
    s.exam = e as unknown as Exam
  if (Array.isArray(v.history))
    s.history = v.history.filter((h) => isObj(h) && typeof h.id === 'string' && validItems(h.items) && isNum(h.startedAt) && isNum(h.finishedAt)) as unknown as ExamResult[]
  return s
}
