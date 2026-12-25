import { useState } from 'react'
import { LETTERS, kinds } from '../components/questionTypes'
import { Sources } from '../components/Sources'
import { beginPracticeWith } from '../lib/actions'
import { getQuestion, questionNo, topics } from '../lib/data'
import { formatClock, formatDate, formatNumber } from '../lib/format'
import { score, tally } from '../lib/grading'
import { useAppState } from '../lib/store'
import type { ResultItem, Status } from '../lib/types'

const STATUS: Record<Status, string> = { correct: '✓ Đúng', wrong: '✕ Sai', blank: 'Bỏ trống' }

export function ResultPage({ id }: { id: string }) {
  const { history } = useAppState()
  const [filter, setFilter] = useState<Status | 'all'>('all')
  const r = history.find((h) => h.id === id)
  if (!r)
    return (
      <div className="wrap pad narrow">
        <h1>Không tìm thấy kết quả này</h1>
        <p>Kết quả có thể đã bị xóa hoặc nằm trên trình duyệt khác.</p>
        <a className="inline-link" href="#/thi-thu">
          Về trang thi thử
        </a>
      </div>
    )

  const t = tally(r.items)
  const wrongIds = r.items.filter((i) => i.status === 'wrong').map((i) => i.qid)
  const byTopic = topics.map((x) => ({ x, t: tally(r.items.filter((i) => i.topic === x.id)) })).filter((g) => g.t.total)
  const tabs: [Status | 'all', string, number][] = [
    ['all', 'Tất cả', t.total],
    ['wrong', 'Sai', t.wrong],
    ['blank', 'Bỏ trống', t.blank],
    ['correct', 'Đúng', t.correct],
  ]

  return (
    <>
      <section className="result-head">
        <div className="wrap result-row">
          <div>
            <h1>Kết quả thi thử</h1>
            <p className="score">
              {formatNumber(score(t), 1)}
              <span> / 10</span>
            </p>
          </div>
          <dl className="figures">
            <div><dt>Đúng</dt><dd>{t.correct}</dd></div>
            <div><dt>Sai</dt><dd>{t.wrong}</dd></div>
            <div><dt>Bỏ trống</dt><dd>{t.blank}</dd></div>
            <div><dt>Thời gian làm</dt><dd>{formatClock(r.finishedAt - r.startedAt)}</dd></div>
          </dl>
          <div className="row">
            {wrongIds.length > 0 && (
              <button type="button" className="btn danger solid" onClick={() => beginPracticeWith('Câu sai trong bài thi', wrongIds)}>
                Luyện {wrongIds.length} câu sai
              </button>
            )}
            <a className="btn danger" href="#/thi-thu">
              Thi đề khác
            </a>
          </div>
          <p className="small full">
            {r.label}, {formatDate(r.startedAt)}.{r.auto && ' Hết giờ, bài đã tự nộp.'}
          </p>
        </div>
      </section>
      <div className="wrap cols pad">
        <section className="col-nav">
          <h2>Số câu đúng theo chủ đề</h2>
          <ul className="topic-bars">
            {byTopic.map(({ x, t: g }) => (
              <li key={x.id}>
                <div className="row between nowrap">
                  <span>{x.title}</span>
                  <strong>
                    {g.correct}/{g.total}
                  </strong>
                </div>
                <div className="bar" aria-hidden="true">
                  <span style={{ width: `${(g.correct / g.total) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="col-main">
          <h2>Xem lại từng câu</h2>
          <div className="row" role="group" aria-label="Lọc câu">
            {tabs.map(([key, name, n]) => (
              <button key={key} type="button" className={`btn${filter === key ? ' solid' : ''}`} aria-pressed={filter === key} disabled={!n} onClick={() => setFilter(key)}>
                {name} {n}
              </button>
            ))}
          </div>
          {r.items.map((it, i) => (filter === 'all' || it.status === filter) && <ReviewItem key={it.qid} item={it} n={i + 1} />)}
        </section>
      </div>
    </>
  )
}

function ReviewItem({ item, n }: { item: ResultItem; n: number }) {
  const q = getQuestion(item.qid)
  if (!q)
    return (
      <article className="review">
        <p>Câu số {item.qid} không còn trong dữ liệu.</p>
      </article>
    )
  const kind = kinds[q.type]
  const letter = (value: number) => LETTERS[item.order.indexOf(value)]
  return (
    <article className="review">
      <div className="row between">
        <span className="small muted">
          Câu {n} trong đề, câu gốc số {questionNo(q)}
        </span>
        <strong className={item.status === 'correct' ? 'good' : item.status === 'wrong' ? 'bad' : 'muted'}>{STATUS[item.status]}</strong>
      </div>
      <h3>{q.stem}</h3>
      <p>
        Bạn chọn: <strong>{item.answer === null ? 'Bỏ trống' : `${letter(item.answer)}. ${kind.describe(q, item.answer)}`}</strong>
      </p>
      <p>
        Đáp án:{' '}
        <strong className="good">
          {letter(q.correctIndex)}. {kind.correct(q)}
        </strong>
      </p>
      <p className="prose">{q.answer}</p>
      <Sources refs={q.refs} />
      <a className="inline-link" href={`#/tra-cuu?cau=${q.id}`}>
        Xem câu tự luận số {questionNo(q)}
      </a>
    </article>
  )
}
