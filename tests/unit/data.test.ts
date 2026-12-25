import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
// @ts-expect-error script JS thuần, không có khai báo kiểu
import { validate } from '../../scripts/validate.mjs'
import raw from '../../src/data/sar.json'
import { getQuestion, partOf, questionNo, questions, resolveRef, topics } from '../../src/lib/data'
import { isSupported } from '../../src/lib/grading'

const allRefs = [...new Set([...questions.flatMap((q) => q.refs), ...topics.flatMap((t) => t.sections.flatMap((s) => [...s.refs, ...(s.image ? [s.image] : [])]))])]

describe('bộ dữ liệu', () => {
  it('không có lỗi cấu trúc', () => {
    expect(validate(raw, 'public/slides')).toEqual([])
  })

  it('giữ đủ 121 câu gốc với id duy nhất, chia đúng hai phần', () => {
    const ids = questions.map((q) => q.id)
    expect(new Set(ids).size).toBe(ids.length)
    const original = Array.from({ length: 121 }, (_, i) => i + 1)
    expect(original.every((id) => getQuestion(id))).toBe(true)
    expect(original.filter((id) => partOf(id)?.id === 1)).toHaveLength(76)
    expect(original.filter((id) => partOf(id)?.id === 2)).toHaveLength(45)
  })

  it('có đủ 214 câu, mã câu và id khớp nhau', () => {
    for (let id = 1; id <= 214; id++) expect(getQuestion(id), `câu ${id}`).toBeTruthy()
    const byCode = new Map(questions.map((q) => [q.code, q.id]))
    expect([byCode.get('C01'), byCode.get('C43'), byCode.get('P01'), byCode.get('P50')]).toEqual([122, 164, 165, 214])
  })

  it('có đủ ảnh của từng bộ slide', () => {
    const files = new Set(readdirSync('public/slides'))
    for (const [deck, n] of [['A', 107], ['B', 102], ['G', 106], ['H', 34]] as const) {
      const missing = Array.from({ length: n }, (_, i) => `${deck}${i + 1}.jpg`).filter((f) => !files.has(f))
      expect(missing).toEqual([])
    }
  })

  it('mỗi câu single có bốn lựa chọn khác nhau và một chỉ số đúng hợp lệ', () => {
    for (const q of questions.filter((x) => x.type === 'single')) {
      expect(new Set(q.options).size, `câu ${q.id}`).toBe(4)
      expect([0, 1, 2, 3], `câu ${q.id}`).toContain(q.correctIndex)
      expect(isSupported(q)).toBe(true)
    }
  })

  it.each(allRefs)('nguồn %s dẫn tới ảnh JPEG có thật hoặc liên kết https', (ref) => {
    const info = resolveRef(ref)
    expect(info).not.toBeNull()
    if (info?.kind === 'slide') {
      const file = `public/slides/${ref}.jpg`
      expect(existsSync(file)).toBe(true)
      expect(readFileSync(file).subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]))
    } else expect(info?.url).toMatch(/^https:\/\//)
  })

  it('mọi câu đều thuộc một phần và số hiệu hiển thị không trùng', () => {
    expect(questions.filter((q) => !partOf(q.id)).map((q) => q.id)).toEqual([])
    expect(new Set(questions.map(questionNo)).size).toBe(questions.length)
  })

  it('vị trí nguồn khớp cách ghi trong file Word', () => {
    expect(resolveRef('A26')).toMatchObject({ place: 'slide 26' })
    expect(resolveRef('G83')).toMatchObject({ place: 'trang 14, dưới trái' })
    expect(resolveRef('G77')).toMatchObject({ place: 'trang 13, dưới trái' })
    expect(resolveRef('H34')).toMatchObject({ place: 'trang 6, giữa phải' })
    expect(resolveRef('C')).toMatchObject({ kind: 'link' })
    expect(resolveRef('C01')).toBeNull() // mã câu, không phải mã nguồn
    expect(resolveRef('H18')).toMatchObject({ place: 'trang 3, dưới phải' })
  })

  it('id mục bài học duy nhất trong từng chủ đề', () => {
    for (const t of topics) expect(new Set(t.sections.map((s) => s.id)).size).toBe(t.sections.length)
  })

  it('kiểm tra dữ liệu phát hiện được lỗi thường gặp khi bổ sung câu', () => {
    const bad = structuredClone(raw) as typeof raw
    bad.questions[1]!.id = 1
    bad.questions[2]!.correctIndex = 4
    bad.questions[3]!.refs = ['A999']
    const errors: string[] = validate(bad, 'public/slides')
    expect(errors.some((e) => e.includes('trùng id'))).toBe(true)
    expect(errors.some((e) => e.includes('correctIndex'))).toBe(true)
    expect(errors.some((e) => e.includes('A999'))).toBe(true)
  })
})
