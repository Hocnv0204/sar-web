import { useEffect, useMemo, useState } from 'react'
import { PartSelect, SaveButton, TopicSelect } from '../components/fields'
import { Sources } from '../components/Sources'
import { getQuestion, inPart, partOf, questionNo, questions, topicTitle } from '../lib/data'
import { isSupported } from '../lib/grading'
import { searchQuestions } from '../lib/search'
import { toggleSaved } from '../lib/state'
import { update, useAppState } from '../lib/store'

export function Lookup({ focusId }: { focusId: number | null }) {
  const { saved } = useAppState()
  const [query, setQuery] = useState('')
  const [topic, setTopic] = useState<number | null>(null)
  const [part, setPart] = useState<number | null>(null)
  const [onlySaved, setOnlySaved] = useState(false)
  const [open, setOpen] = useState<Set<number>>(() => new Set(focusId && getQuestion(focusId) ? [focusId] : []))

  useEffect(() => {
    if (!focusId) return
    const el = document.getElementById(`cau-${focusId}`)
    el?.scrollIntoView()
    el?.focus({ preventScroll: true })
  }, [focusId])

  const rows = useMemo(
    () =>
      searchQuestions(questions, query).filter(
        (q) => (topic === null || q.topic === topic) && (part === null || inPart(q.id, part)) && (!onlySaved || saved.includes(q.id)),
      ),
    [query, topic, part, onlySaved, saved],
  )
  const toggle = (id: number) =>
    setOpen((old) => {
      const next = new Set(old)
      if (!next.delete(id)) next.add(id)
      return next
    })

  return (
    <>
      <section className="search-head">
        <div className="wrap">
          <h1>Tra cứu {questions.length} câu tự luận</h1>
          <div className="search-row">
            <div className="field grow">
              <label htmlFor="tu-khoa">Số câu hoặc từ khóa, có dấu hay không dấu đều được</label>
              <input id="tu-khoa" type="search" value={query} placeholder="Ví dụ: 73, C01 hoặc ion hoa" onChange={(e) => setQuery(e.target.value)} />
            </div>
            <PartSelect value={part} onChange={setPart} />
            <TopicSelect value={topic} onChange={setTopic} />
          </div>
          <label className="check">
            <input type="checkbox" checked={onlySaved} onChange={(e) => setOnlySaved(e.target.checked)} />
            Chỉ hiện câu đã lưu ({saved.length})
          </label>
        </div>
      </section>
      <div className="wrap pad reading">
        <p className="muted" role="status">
          {rows.length ? `${rows.length} câu phù hợp` : 'Không có câu nào khớp. Hãy bớt từ khóa hoặc chọn lại phần và chủ đề.'}
        </p>
        {rows.map((q) => {
          const p = partOf(q.id)
          const isOpen = open.has(q.id)
          return (
            <article key={q.id} id={`cau-${q.id}`} tabIndex={-1} className="entry">
              <strong className="num">{questionNo(q)}</strong>
              <div>
                <h2>{q.original}</h2>
                <p className="small muted">{[p?.name, topicTitle(q.topic)].filter(Boolean).join(', ')}</p>
                <div className="row">
                  <button type="button" className="btn tint" aria-expanded={isOpen} aria-label={`${isOpen ? 'Đóng' : 'Mở'} lời giải câu ${questionNo(q)}`} onClick={() => toggle(q.id)}>
                    {isOpen ? 'Đóng lời giải' : 'Mở lời giải'}
                  </button>
                  <SaveButton saved={saved.includes(q.id)} onToggle={() => update((s) => toggleSaved(s, q.id))} />
                  {isSupported(q) && (
                    <a className="inline-link" href={`#/cau/${q.id}`} aria-label={`Làm câu ABCD số ${questionNo(q)}`}>
                      Làm câu ABCD
                    </a>
                  )}
                </div>
                {isOpen && (
                  <div className="explain">
                    <p className="prose">{q.answer}</p>
                    <Sources refs={q.refs} />
                  </div>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}
