import { describe, expect, it } from 'vitest'
import { getQuestion, questions } from '../../src/lib/data'
import { formatClock, formatNumber } from '../../src/lib/format'
import { grade, score, tally } from '../../src/lib/grading'
import { ionizedPercent } from '../../src/lib/ionization'
import { ALL, buildItems, clampCount, selectQuestions, shuffle, type Rng } from '../../src/lib/quiz'
import { normalize, searchQuestions } from '../../src/lib/search'
import { emptyState } from '../../src/lib/state'

function seeded(seed: number): Rng {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

describe('ion hóa', () => {
  it.each(['acid', 'base'] as const)('pH = pKa cho 50%% với %s', (kind) => {
    for (const p of [0, 4.5, 7.4, 14]) expect(ionizedPercent(kind, p, p)).toBe(50)
  })
  it.each([
    [73, 'acid', 8, 6, '99,01'],
    [74, 'base', 5, 7, '99,01'],
    [75, 'base', 9, 7, '0,99'],
  ] as const)('câu %i', (_, kind, pH, pKa, expected) => {
    expect(formatNumber(ionizedPercent(kind, pH, pKa), 2)).toBe(expected)
  })
  it('khớp bảng pKa ± 1 trong bài học', () => {
    expect(formatNumber(ionizedPercent('acid', 5, 6), 1)).toBe('9,1')
    expect(formatNumber(ionizedPercent('base', 5, 6), 1)).toBe('90,9')
  })
})

describe('tạo đề', () => {
  it('đảo phương án vẫn chấm đúng theo chỉ số gốc, với mọi câu và mọi vị trí', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const items = buildItems(questions, questions.length, true, seeded(seed))
      for (const it of items) {
        const q = getQuestion(it.qid)!
        expect([...it.order].sort()).toEqual([0, 1, 2, 3])
        it.order.forEach((original) => {
          const isRightText = q.options[original] === q.options[q.correctIndex]
          expect(grade(q, original)).toBe(isRightText ? 'correct' : 'wrong')
        })
      }
    }
  })

  it('đảo thật sự làm đáp án đúng rơi vào cả bốn vị trí', () => {
    const items = buildItems(questions, questions.length, true, seeded(7))
    const positions = new Set(items.map((it) => it.order.indexOf(getQuestion(it.qid)!.correctIndex)))
    expect(positions.size).toBe(4)
  })

  it('lấy mẫu không lặp', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const ids = buildItems(questions, 60, true, seeded(seed)).map((i) => i.qid)
      expect(ids).toHaveLength(60)
      expect(new Set(ids).size).toBe(60)
    }
  })

  it('không lấy quá số câu khả dụng của chủ đề ít câu', () => {
    const pool = selectQuestions(questions, { ...ALL, topic: 3 }, emptyState())
    expect(pool).toHaveLength(questions.filter((q) => q.topic === 3).length)
    expect(buildItems(pool, 50, true)).toHaveLength(pool.length)
    expect(clampCount(50, pool.length)).toBe(pool.length)
    expect(clampCount(0, 9)).toBe(1)
    expect(clampCount(NaN, 9)).toBe(1)
    expect(clampCount(5, 0)).toBe(0)
    expect(buildItems([], 5, true)).toEqual([])
  })

  it('lọc theo phần đề, trọn bộ đề và chủ đề chỉ có một câu', () => {
    const n = (f: Partial<typeof ALL>) => selectQuestions(questions, { ...ALL, ...f }, emptyState()).length
    expect([1, 2, 3, 4, 101, 102].map((part) => n({ part }))).toEqual([76, 45, 43, 50, 121, 93])
    const single = selectQuestions(questions, { ...ALL, topic: 8 }, emptyState())
    expect(buildItems(single, 20, true)).toHaveLength(single.length)
    expect(buildItems(single.slice(0, 1), 20, true)).toHaveLength(1)
  })

  it('lọc kết hợp chủ đề, phần, câu lưu, câu sai', () => {
    const s = { ...emptyState(), saved: [73, 90], stats: { 73: { correct: 1, wrong: 1, last: 'correct' as const, at: 0 }, 74: { correct: 0, wrong: 1, last: 'wrong' as const, at: 0 } } }
    const ids = (f: Partial<typeof ALL>) => selectQuestions(questions, { ...ALL, ...f }, s).map((q) => q.id)
    expect(ids({ pool: 'saved' })).toEqual([73, 90])
    expect(ids({ pool: 'saved', part: 2 })).toEqual([90])
    expect(ids({ pool: 'wrong' })).toEqual([73, 74])
    expect(ids({ pool: 'redo' })).toEqual([74])
    expect(ids({ topic: 3, part: 1, pool: 'saved' })).toEqual([])
  })

  it('shuffle không sửa mảng gốc', () => {
    const a = [1, 2, 3, 4]
    shuffle(a)
    expect(a).toEqual([1, 2, 3, 4])
  })
})

describe('điểm', () => {
  it('câu bỏ trống nằm trong mẫu số', () => {
    const t = tally([...Array(14).fill({ status: 'correct' }), ...Array(4).fill({ status: 'wrong' }), ...Array(2).fill({ status: 'blank' })])
    expect(t).toEqual({ correct: 14, wrong: 4, blank: 2, total: 20 })
    expect(score(t)).toBe(7)
    expect(score(tally([]))).toBe(0)
  })
  it('chỉ số 0 là một câu trả lời, không phải bỏ trống', () => {
    const q = questions.find((x) => x.correctIndex === 0)!
    expect(grade(q, 0)).toBe('correct')
    expect(grade(q, null)).toBe('blank')
  })
})

describe('tra cứu', () => {
  it('bỏ dấu, chỉ số dưới và chữ Hy Lạp', () => {
    expect(normalize('Độ tan, β₁ và H₃PO₄')).toBe('do tan, beta1 va h3po4')
  })
  it('có dấu và không dấu cho cùng kết quả', () => {
    const a = searchQuestions(questions, 'ion hóa').map((q) => q.id)
    expect(a.length).toBeGreaterThan(0)
    expect(searchQuestions(questions, 'ION HOA').map((q) => q.id)).toEqual(a)
  })
  it('β-lactam, beta lactam, betalactam cho cùng kết quả', () => {
    const a = searchQuestions(questions, 'β-lactam').map((q) => q.id)
    expect(a.length).toBeGreaterThan(20)
    for (const s of ['beta lactam', 'beta-lactam', 'BETALACTAM', 'β lactam']) expect(searchQuestions(questions, s).map((q) => q.id)).toEqual(a)
  })
  it('tìm theo số câu', () => {
    expect(searchQuestions(questions, '73').map((q) => q.id)).toEqual([73])
    expect(searchQuestions(questions, 'Câu 121').map((q) => q.id)).toEqual([121])
    expect(searchQuestions(questions, 'câu 9999')).toEqual([])
    for (const s of ['C01', 'c1', 'câu C01']) expect(searchQuestions(questions, s).map((q) => q.code)).toEqual(['C01'])
    expect(searchQuestions(questions, 'khongcotunay')).toEqual([])
  })
})

it('đồng hồ làm tròn lên và không âm', () => {
  expect(formatClock(60_000)).toBe('01:00')
  expect(formatClock(1)).toBe('00:01')
  expect(formatClock(-5)).toBe('00:00')
  expect(formatClock(3_600_000)).toBe('1:00:00')
})
