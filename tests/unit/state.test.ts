import { describe, expect, it } from 'vitest'
import { getQuestion, questions } from '../../src/lib/data'
import { tally } from '../../src/lib/grading'
import { buildItems } from '../../src/lib/quiz'
import * as st from '../../src/lib/state'

const T0 = 1_800_000_000_000
const right = (id: number) => getQuestion(id)!.correctIndex
const wrong = (id: number) => (right(id) + 1) % 4

function exam(n = 4, minutes = 10) {
  return st.startExam(st.emptyState(), 'Đề thử', buildItems(questions, n, true), minutes, T0)
}

describe('thi thử', () => {
  it('đặt mốc hết hạn tuyệt đối và không thay bài đang làm', () => {
    const s = exam()
    expect(s.exam!.deadline).toBe(T0 + 600_000)
    expect(st.startExam(s, 'Đề khác', buildItems(questions, 2, true), 5, T0 + 1)).toBe(s)
  })

  it('lưu rồi đọc lại giữ nguyên thứ tự câu, phương án, lựa chọn, dấu và thời gian', () => {
    let s = exam()
    const [a, b] = s.exam!.items
    s = st.answerExam(s, a!.qid, 0, T0 + 1000)
    s = st.flagExam(s, b!.qid, T0 + 2000)
    s = st.goExam(s, 2, T0 + 3000)
    expect(st.parseState(JSON.stringify(s))).toEqual(s)
  })

  it('tính đúng, sai, bỏ trống và thời gian khi nộp sớm', () => {
    let s = exam()
    const ids = s.exam!.items.map((i) => i.qid)
    s = st.answerExam(s, ids[0]!, right(ids[0]!), T0 + 1)
    s = st.answerExam(s, ids[1]!, wrong(ids[1]!), T0 + 2)
    s = st.submitExam(s, s.exam!.id, T0 + 60_000)
    const r = s.history[0]!
    expect(tally(r.items)).toEqual({ correct: 1, wrong: 1, blank: 2, total: 4 })
    expect(r.finishedAt - r.startedAt).toBe(60_000)
    expect(r.auto).toBe(false)
    expect(s.stats[ids[1]!]).toMatchObject({ wrong: 1, last: 'wrong' })
    expect(s.stats[ids[2]!]).toBeUndefined()
  })

  it('hết giờ: khóa bài, tự nộp đúng một lần, thời gian làm không vượt thời lượng', () => {
    const s = exam()
    const { id, items } = s.exam!
    const late = T0 + 9_999_999
    expect(st.answerExam(s, items[0]!.qid, 0, late)).toBe(s)
    const once = st.submitExam(s, id, late)
    expect(once.history).toHaveLength(1)
    expect(once.history[0]).toMatchObject({ auto: true, finishedAt: T0 + 600_000 })
    expect(st.submitExam(once, id, late + 1)).toBe(once)
    // Tab khác còn giữ bài cũ nhưng lịch sử đã có kết quả
    const stale = st.submitExam({ ...once, exam: s.exam }, id, late)
    expect(stale.history).toHaveLength(1)
    expect(stale.stats).toEqual(once.stats)
  })
})

describe('luyện tập', () => {
  it('câu sai vào danh sách làm lại, làm đúng thì ra khỏi danh sách nhưng vẫn là câu từng sai', () => {
    let s = st.startPractice(st.emptyState(), 'x', [{ qid: 73, order: [2, 0, 1, 3] }])
    s = st.answerPractice(s, 73, wrong(73), T0)
    expect(s.stats[73]).toMatchObject({ wrong: 1, correct: 0, last: 'wrong' })
    expect(st.answerPractice(s, 73, right(73), T0)).toBe(s) // đã khóa sau khi trả lời
    s = st.answerPractice(st.retryPractice(s, 73), 73, right(73), T0 + 1)
    expect(s.stats[73]).toMatchObject({ wrong: 1, correct: 1, last: 'correct' })
  })
})

describe('dữ liệu đã lưu', () => {
  it.each([null, '', '{hỏng', '[]', '{"version":99}', '{"version":1,"stats":5,"exam":{"items":[]},"history":[1]}'])('không sập với %s', (text) => {
    expect(st.parseState(text)).toEqual(st.emptyState())
  })
  it('bỏ lượt đang dở nếu câu không còn trong dữ liệu', () => {
    const s = exam()
    s.exam!.items[0]!.qid = 999999
    expect(st.parseState(JSON.stringify(s)).exam).toBeNull()
  })
  it('chỉ xóa phần được chọn', () => {
    const s = { ...st.emptyState(), saved: [1], learned: { '0/a': true as const }, stats: { 1: { correct: 1, wrong: 0, last: 'correct' as const, at: 0 } } }
    const c = st.clearData(s, { learned: false, results: true, saved: false })
    expect(c.saved).toEqual([1])
    expect(c.learned).toEqual({ '0/a': true })
    expect(c.stats).toEqual({})
  })
})
