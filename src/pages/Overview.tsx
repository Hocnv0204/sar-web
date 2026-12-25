import { DOC_LABELS, LABS } from '../config'
import { Propranolol } from '../components/Propranolol'
import { beginPractice } from '../lib/actions'
import { docs, questions, sectionCount, sectionKey, topics } from '../lib/data'
import { formatDate, formatDuration, formatNumber } from '../lib/format'
import { score, tally } from '../lib/grading'
import { ALL, selectQuestions } from '../lib/quiz'
import { useAppState } from '../lib/store'

/** Gom các bản Word, PDF của cùng một tài liệu. */
const baseName = (file: string) => file.replace(/\.[^.]+$/, '')
const docGroups = [...new Set(docs.map(baseName))].map((base) => [base, docs.filter((f) => baseName(f) === base)] as const)

export function Overview() {
  const s = useAppState()
  const isLearned = (t: number, sec: string) => !!s.learned[sectionKey(t, sec)]

  // Học tiếp: mục chưa học đầu tiên của chủ đề gần nhất, rồi tới các chủ đề khác.
  const recent = topics.filter((t) => t.id === s.lastTopic)
  const next = [...recent, ...topics].flatMap((t) => t.sections.map((sec, i) => ({ t, sec, i }))).find(({ t, sec }) => !isLearned(t.id, sec.id))
  const learnedTotal = topics.reduce((n, t) => n + t.sections.filter((x) => isLearned(t.id, x.id)).length, 0)

  const answered = questions.filter((q) => s.stats[q.id])
  const redo = selectQuestions(questions, { ...ALL, pool: 'redo' }, s).length
  const saved = selectQuestions(questions, { ...ALL, pool: 'saved' }, s).length
  const first = topics[0]!

  return (
    <>
      <section className="hero">
        <div className="wrap hero-row">
          <div className="hero-text">
            <p>{next ? (learnedTotal ? `Học tiếp ${next.t.title}` : `Bắt đầu với ${next.t.title}`) : 'Bạn đã học hết các mục'}</p>
            <h1>{next ? next.sec.heading : 'Ôn lại và thi thử'}</h1>
            <p>
              {next
                ? `Mục ${next.i + 1} trong ${next.t.sections.length} của chủ đề này.`
                : 'Làm một đề thi thử để xem chủ đề nào cần đọc lại.'}
            </p>
            <div className="row">
              {next ? (
                <a className="btn white" href={`#/hoc/${next.t.id}/${next.sec.id}`}>
                  {learnedTotal ? 'Học tiếp' : 'Bắt đầu học'}
                </a>
              ) : (
                <a className="btn white" href="#/thi-thu">
                  Tạo đề thi thử
                </a>
              )}
              <button type="button" className="btn dark" onClick={() => beginPractice((next?.t ?? first).title, { topic: (next?.t ?? first).id })}>
                Luyện chủ đề này
              </button>
            </div>
          </div>
          <Propranolol />
        </div>
      </section>

      <div className="wrap cols pad">
        <section className="col-main">
          <div className="section-head">
            <h2>{topics.length} chủ đề</h2>
            <span className="muted">
              {learnedTotal}/{sectionCount} mục đã học
            </span>
          </div>
          <ul className="topics">
            {topics.map((t) => {
              const qs = questions.filter((q) => q.topic === t.id)
              const done = qs.filter((q) => s.stats[q.id])
              const right = done.filter((q) => s.stats[q.id]!.last === 'correct').length
              const learned = t.sections.filter((x) => isLearned(t.id, x.id)).length
              return (
                <li key={t.id}>
                  <div className="topic-name">
                    <h3>{t.title}</h3>
                    <div className="segments" aria-hidden="true">
                      {t.sections.map((x) => (
                        <span key={x.id} className={isLearned(t.id, x.id) ? 'on' : ''} />
                      ))}
                    </div>
                  </div>
                  <div className="topic-stat small muted">
                    {learned}/{t.sections.length} mục đã học
                    <br />
                    {done.length ? `${right}/${done.length} câu đúng` : 'Chưa luyện'}
                  </div>
                  <div className="topic-actions">
                    <a className="btn" href={`#/hoc/${t.id}`} aria-label={`Học ${t.title}`}>
                      Học
                    </a>
                    <button type="button" className="btn tint" aria-label={`Luyện ${qs.length} câu ${t.title}`} onClick={() => beginPractice(t.title, { topic: t.id })}>
                      Luyện {qs.length} câu
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
          {docs.length > 0 && (
            <section className="docs">
              <h2>Tài liệu tải về</h2>
              <ul>
                {docGroups.map(([base, files]) => {
                  const name = DOC_LABELS[base] ?? base
                  return (
                    <li key={base}>
                      <span>{name}</span>
                      <span className="row">
                        {files.map((f) => {
                          const type = /\.pdf$/i.test(f) ? 'PDF' : 'Word'
                          return (
                            <a key={f} className="btn" download href={`${import.meta.env.BASE_URL}tai-lieu/${encodeURIComponent(f)}`} aria-label={`Tải ${name}, bản ${type}`}>
                              Tải {type}
                            </a>
                          )
                        })}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </section>

        <aside className="col-side">
          <section className="card pink">
            <h2>Luyện tập đến nay</h2>
            <p className="big">
              {answered.length}
              <span> / {questions.length} câu</span>
            </p>
            <p>{answered.length ? `${answered.length - redo} câu đúng ở lần gần nhất, ${redo} câu cần làm lại` : 'Bạn chưa trả lời câu nào.'}</p>
            <div className="stack">
              {redo > 0 && (
                <button type="button" className="btn danger solid" onClick={() => beginPractice('Làm lại câu sai', { pool: 'redo' })}>
                  Làm lại {redo} câu sai
                </button>
              )}
              {saved > 0 && (
                <button type="button" className="btn danger" onClick={() => beginPractice('Câu đã lưu', { pool: 'saved' })}>
                  Luyện {saved} câu đã lưu
                </button>
              )}
              {s.practice && s.practice.current < s.practice.items.length && (
                <a className="btn danger" href="#/luyen-tap">
                  Tiếp tục lượt luyện dở
                </a>
              )}
              {!s.practice && !redo && (
                <a className="btn danger solid" href="#/luyen-tap">
                  Chọn câu để luyện
                </a>
              )}
            </div>
          </section>
          <section>
            <h2>Thi thử gần đây</h2>
            <HistoryList limit={3} />
            <a className="inline-link" href="#/thi-thu">
              Tạo đề thi thử
            </a>
          </section>
          <section>
            <h2>Thí nghiệm minh họa</h2>
            <ul className="plain-list">
              {LABS.map((lab) => (
                <li key={lab.id}>
                  <a href={`#/thi-nghiem/${lab.id}`}>{lab.title}</a>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  )
}

export function HistoryList({ limit }: { limit?: number }) {
  const { history } = useAppState()
  if (!history.length) return <p className="muted">Chưa có bài thi nào.</p>
  return (
    <ul className="history">
      {history.slice(0, limit).map((h) => (
        <li key={h.id}>
          <a href={`#/ket-qua/${h.id}`}>
            <span>
              <strong>
                {h.label}, {h.items.length} câu
              </strong>
              <span className="small muted">
                {formatDate(h.startedAt)}, làm trong {formatDuration(h.finishedAt - h.startedAt)}
              </span>
            </span>
            <strong className="mark">{formatNumber(score(tally(h.items)), 1)}</strong>
          </a>
        </li>
      ))}
    </ul>
  )
}
