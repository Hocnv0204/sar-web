import { useMemo, useState } from 'react'
import { NumberField, PartSelect, SaveButton, TopicSelect } from '../components/fields'
import { QuestionCard } from '../components/QuestionCard'
import { beginPractice, beginPracticeWith } from '../lib/actions'
import { getQuestion, partName, questionNo, questions, topicTitle } from '../lib/data'
import { grade } from '../lib/grading'
import { ALL, buildItems, clampCount, selectQuestions, type Filter, type Pool } from '../lib/quiz'
import { answerPractice, goPractice, recordAnswer, retryPractice, toggleSaved } from '../lib/state'
import { update, useAppState } from '../lib/store'
import type { AnswerValue, Practice } from '../lib/types'

const POOLS: [Pool, string][] = [
  ['all', 'Tất cả câu'],
  ['redo', 'Câu sai chưa làm lại đúng'],
  ['wrong', 'Câu từng trả lời sai'],
  ['saved', 'Câu đã lưu'],
]

export function PracticePage() {
  const { practice } = useAppState()
  return (
    <div className="wrap cols pad">
      <Setup key={practice?.id ?? 'moi'} running={!!practice} />
      <div className="col-main">
        {!practice ? (
          <>
            <h1>Luyện tập</h1>
            <p className="prose">Chọn bộ câu rồi bấm “Bắt đầu lượt mới”. Sau mỗi lựa chọn, bạn thấy ngay đúng hay sai, lời giải và nguồn.</p>
          </>
        ) : practice.current >= practice.items.length ? (
          <Summary practice={practice} />
        ) : (
          <Running practice={practice} />
        )}
      </div>
    </div>
  )
}

function Setup({ running }: { running: boolean }) {
  const state = useAppState()
  const [filter, setFilter] = useState<Filter>(ALL)
  const [count, setCount] = useState(10)
  const [shuffled, setShuffled] = useState(true)
  const [open, setOpen] = useState(() => !running || window.matchMedia('(min-width: 900px)').matches)
  const available = useMemo(() => selectQuestions(questions, filter, state).length, [filter, state])

  const label = [filter.topic === null ? 'Tất cả chủ đề' : topicTitle(filter.topic), filter.part !== null && partName(filter.part), filter.pool !== 'all' && POOLS.find(([p]) => p === filter.pool)![1].toLowerCase()]
    .filter(Boolean)
    .join(', ')

  return (
    <aside className="col-nav card soft">
      <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary>Chọn câu để luyện</summary>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            beginPractice(label, filter, count, shuffled)
          }}
        >
          <TopicSelect value={filter.topic} onChange={(topic) => setFilter({ ...filter, topic })} />
          <PartSelect value={filter.part} onChange={(part) => setFilter({ ...filter, part })} />
          <fieldset>
            <legend>Lấy từ</legend>
            {POOLS.map(([pool, name]) => (
              <label key={pool} className="check">
                <input type="radio" name="nguon-cau" checked={filter.pool === pool} onChange={() => setFilter({ ...filter, pool })} />
                {name}
              </label>
            ))}
          </fieldset>
          <NumberField label={`Số câu (có ${available} câu)`} value={count} min={1} max={available} onChange={setCount} />
          <label className="check">
            <input type="checkbox" checked={shuffled} onChange={(e) => setShuffled(e.target.checked)} />
            Đảo thứ tự phương án
          </label>
          <button type="submit" className={`btn${running ? '' : ' solid'}`} disabled={!available}>
            {available ? `Bắt đầu lượt mới, ${clampCount(count, available)} câu` : 'Không có câu phù hợp'}
          </button>
        </form>
      </details>
    </aside>
  )
}

function Running({ practice }: { practice: Practice }) {
  const { saved } = useAppState()
  const item = practice.items[practice.current]!
  const q = getQuestion(item.qid)!
  const answer = practice.answers[q.id] ?? null
  const last = practice.current === practice.items.length - 1
  const go = (to: number) => update((s) => goPractice(s, to))

  return (
    <>
      <div className="row between">
        <span className="strong">
          Câu {practice.current + 1} trên {practice.items.length}
          <span className="muted normal"> · {practice.label}</span>
        </span>
        <SaveButton saved={saved.includes(q.id)} onToggle={() => update((s) => toggleSaved(s, q.id))} />
      </div>
      <div className="bar" role="progressbar" aria-label="Tiến độ lượt luyện" aria-valuemin={0} aria-valuemax={practice.items.length} aria-valuenow={practice.current + 1}>
        <span style={{ width: `${((practice.current + 1) / practice.items.length) * 100}%` }} />
      </div>
      <QuestionCard
        question={q}
        item={item}
        answer={answer}
        reveal={answer !== null}
        onAnswer={(v) => update((s) => answerPractice(s, q.id, v, Date.now()))}
        onStep={(d) => go(Math.min(practice.items.length - 1, practice.current + d))}
      >
        {answer === null && <p className="muted">Lời giải và slide nguồn mở ra sau khi bạn chọn đáp án. Có thể bấm phím 1–4 hoặc A–D.</p>}
        <div className="row between gap-top">
          <button type="button" className="btn" disabled={practice.current === 0} onClick={() => go(practice.current - 1)}>
            Câu trước
          </button>
          <div className="row">
            {answer !== null && (
              <button type="button" className="btn" onClick={() => update((s) => retryPractice(s, q.id))}>
                Làm lại câu này
              </button>
            )}
            <button type="button" className="btn solid" onClick={() => go(practice.current + 1)}>
              {last ? 'Xem tổng kết' : answer === null ? 'Bỏ qua' : 'Câu tiếp theo'}
            </button>
          </div>
        </div>
      </QuestionCard>
    </>
  )
}

function Summary({ practice }: { practice: Practice }) {
  const rows = practice.items.map((it) => ({ q: getQuestion(it.qid)!, status: grade(getQuestion(it.qid)!, practice.answers[it.qid]) }))
  const wrong = rows.filter((r) => r.status === 'wrong')
  const skipped = rows.filter((r) => r.status === 'blank')
  const right = rows.length - wrong.length - skipped.length
  return (
    <>
      <h1>Xong lượt luyện</h1>
      <p className="big">
        {right}
        <span> / {rows.length} câu đúng</span>
      </p>
      <p>
        {wrong.length} câu sai, {skipped.length} câu bỏ qua. {practice.label}.
      </p>
      <div className="row">
        {wrong.length > 0 && (
          <button type="button" className="btn solid" onClick={() => beginPracticeWith('Làm lại câu sai', wrong.map((r) => r.q.id))}>
            Làm lại {wrong.length} câu sai
          </button>
        )}
        {skipped.length > 0 && (
          <button type="button" className="btn" onClick={() => beginPracticeWith('Câu đã bỏ qua', skipped.map((r) => r.q.id))}>
            Làm {skipped.length} câu bỏ qua
          </button>
        )}
        <button type="button" className="btn" onClick={() => update((s) => goPractice(s, 0))}>
          Xem lại từ đầu
        </button>
      </div>
      {wrong.length > 0 && (
        <>
          <h2 className="gap-top">Câu sai trong lượt này</h2>
          <ul className="plain-list">
            {wrong.map(({ q }) => (
              <li key={q.id}>
                <a href={`#/tra-cuu?cau=${q.id}`}>
                  Câu {questionNo(q)}. {q.stem}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

/** Làm riêng một câu, mở từ trang tra cứu; không ảnh hưởng lượt luyện đang dở. */
export function SingleQuestionPage({ id }: { id: number }) {
  const { saved } = useAppState()
  const q = getQuestion(id)
  const [item] = useState(() => (q ? buildItems([q], 1, true)[0]! : null))
  const [answer, setAnswer] = useState<AnswerValue | null>(null)
  if (!q || !item)
    return (
      <div className="wrap pad narrow">
        <h1>Không có câu {id || 'này'}</h1>
        <a className="inline-link" href="#/tra-cuu">
          Về trang tra cứu
        </a>
      </div>
    )
  return (
    <div className="wrap pad narrow">
      <div className="row between">
        <span className="strong">Câu ABCD số {questionNo(q)}</span>
        <SaveButton saved={saved.includes(q.id)} onToggle={() => update((s) => toggleSaved(s, q.id))} />
      </div>
      <QuestionCard
        question={q}
        item={item}
        answer={answer}
        reveal={answer !== null}
        onAnswer={(v) => {
          setAnswer(v)
          update((s) => recordAnswer(s, q.id, v, Date.now()))
        }}
      >
        <div className="row between gap-top">
          <a className="btn" href={answer === null ? '#/tra-cuu' : `#/tra-cuu?cau=${q.id}`}>
            Về trang tra cứu
          </a>
          {answer !== null && (
            <button type="button" className="btn solid" onClick={() => setAnswer(null)}>
              Làm lại câu này
            </button>
          )}
        </div>
      </QuestionCard>
    </div>
  )
}
