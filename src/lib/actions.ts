import { questions } from './data'
import { ALL, buildItems, selectQuestions, type Filter } from './quiz'
import { navigate } from './router'
import { startPractice, submitExam } from './state'
import { getState, update } from './store'

export function beginPractice(label: string, filter: Partial<Filter>, count = Infinity, shuffleOptions = true) {
  const pool = selectQuestions(questions, { ...ALL, ...filter }, getState())
  if (!pool.length) return
  const items = buildItems(pool, Math.min(count, pool.length), shuffleOptions)
  update((s) => startPractice(s, label, items))
  navigate('/luyen-tap')
}

export function beginPracticeWith(label: string, ids: number[]) {
  const pool = questions.filter((q) => ids.includes(q.id))
  update((s) => startPractice(s, label, buildItems(pool, pool.length, true)))
  navigate('/luyen-tap')
}

export function finishExam(id: string) {
  update((s) => submitExam(s, id, Date.now()))
  navigate(`/ket-qua/${id}`)
}
