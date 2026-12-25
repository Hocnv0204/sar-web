import { useMemo, useState } from 'react'
import { Dialog } from '../components/Dialog'
import { NumberField, PartSelect, TopicSelect } from '../components/fields'
import { QuestionCard } from '../components/QuestionCard'
import { MAX_MINUTES } from '../config'
import { finishExam } from '../lib/actions'
import { getQuestion, partName, questions, topicTitle } from '../lib/data'
import { formatClock } from '../lib/format'
import { ALL, buildItems, clampCount, selectQuestions } from '../lib/quiz'
import { answerExam, cancelExam, clearExamAnswer, flagExam, goExam, startExam } from '../lib/state'
import { update, useAppState } from '../lib/store'
import type { Exam } from '../lib/types'
import { HistoryList } from './Overview'

export const ExamPage = ({ exam, now }: { exam: Exam | null; now: number }) => (exam ? <Sitting exam={exam} now={now} /> : <Setup />)

function Setup() {
  const state = useAppState()
  const [topic, setTopic] = useState<number | null>(null)
  const [part, setPart] = useState<number | null>(null)
  const [count, setCount] = useState(20)
  const [minutes, setMinutes] = useState(30)
  const [shuffled, setShuffled] = useState(true)
  const pool = useMemo(() => selectQuestions(questions, { ...ALL, topic, part }, state), [topic, part, state])
  const n = clampCount(count, pool.length)
  const label = [topic === null ? 'Tất cả chủ đề' : topicTitle(topic), part !== null && partName(part)].filter(Boolean).join(', ')

  return (
    <div className="wrap cols pad">
      <section className="col-main form-width">
        <h1>Tạo đề thi thử</h1>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            update((s) => startExam(s, label, buildItems(pool, n, shuffled), minutes, Date.now()))
            window.scrollTo(0, 0)
          }}
        >
          <TopicSelect value={topic} onChange={setTopic} />
          <PartSelect value={part} onChange={setPart} />
          <div className="two">
            <NumberField label={`Số câu (có ${pool.length} câu)`} value={count} min={1} max={pool.length} onChange={setCount} />
            <NumberField label="Thời lượng (phút)" value={minutes} min={1} max={MAX_MINUTES} onChange={setMinutes} />
          </div>
          <label className="check">
            <input type="checkbox" checked={shuffled} onChange={(e) => setShuffled(e.target.checked)} />
            Đảo thứ tự phương án
          </label>
          <p className="muted">
            Câu hỏi không lặp. Đáp án, lời giải và nguồn chỉ mở sau khi nộp. Tải lại trang không làm mất bài và đồng hồ vẫn chạy. Hết giờ, bài tự nộp.
          </p>
          <button type="submit" className="btn solid big-btn" disabled={!pool.length}>
            {pool.length ? `Bắt đầu, ${n} câu trong ${minutes} phút` : 'Phạm vi này không có câu nào'}
          </button>
        </form>
      </section>
      <section className="col-side">
        <h2>Lịch sử thi thử</h2>
        <HistoryList />
      </section>
    </div>
  )
}

function Sitting({ exam, now }: { exam: Exam; now: number }) {
  const [asking, setAsking] = useState(false)
  const item = exam.items[exam.current]!
  const q = getQuestion(item.qid)!
  const answer = exam.answers[q.id] ?? null
  const flagged = exam.flags.includes(q.id)
  const left = Math.min(exam.deadline - now, exam.deadline - exam.startedAt)
  const blanks = exam.items.flatMap((it, i) => (exam.answers[it.qid] === undefined ? [i] : []))
  const go = (to: number) => update((s) => goExam(s, to, Date.now()))
  const warning = left <= 60_000 ? 'Còn dưới 1 phút.' : left <= 300_000 && exam.deadline - exam.startedAt > 300_000 ? 'Còn dưới 5 phút.' : ''

  return (
    <>
      <div className="exam-bar">
        <div className="wrap exam-row">
          <span className="exam-label">
            {exam.label}, {exam.items.length} câu
          </span>
          <span role="timer" aria-label="Thời gian còn lại" className={`clock${left <= 60_000 ? ' low' : ''}`}>
            {formatClock(left)}
          </span>
          <button type="button" className="btn white" onClick={() => setAsking(true)}>
            Nộp bài
          </button>
        </div>
      </div>
      <p className="sr" role="status">
        {warning}
      </p>
      <div className="wrap cols pad">
        <div className="col-main">
          <div className="row between">
            <span className="strong">
              Câu {exam.current + 1} trên {exam.items.length}
            </span>
            <button type="button" className={`btn danger${flagged ? ' flagged' : ''}`} aria-pressed={flagged} onClick={() => update((s) => flagExam(s, q.id, Date.now()))}>
              {flagged ? '⚑ Đã đánh dấu xem lại' : 'Đánh dấu xem lại'}
            </button>
          </div>
          <QuestionCard question={q} item={item} answer={answer} reveal={false} onAnswer={(v) => update((s) => answerExam(s, q.id, v, Date.now()))} onStep={(d) => go(exam.current + d)}>
            <div className="row between gap-top">
              <button type="button" className="btn" disabled={exam.current === 0} onClick={() => go(exam.current - 1)}>
                Câu trước
              </button>
              <div className="row">
                {answer !== null && (
                  <button type="button" className="btn text" onClick={() => update((s) => clearExamAnswer(s, q.id, Date.now()))}>
                    Bỏ chọn
                  </button>
                )}
                {exam.current < exam.items.length - 1 ? (
                  <button type="button" className="btn solid" onClick={() => go(exam.current + 1)}>
                    Câu sau
                  </button>
                ) : (
                  <button type="button" className="btn solid" onClick={() => setAsking(true)}>
                    Nộp bài
                  </button>
                )}
              </div>
            </div>
          </QuestionCard>
        </div>
        <nav aria-label="Bảng câu hỏi" className="col-side">
          <h2>Bảng câu hỏi</h2>
          <p className="muted">
            Đã làm {exam.items.length - blanks.length}, bỏ trống {blanks.length}, xem lại {exam.flags.length}
          </p>
          <div className="cells">
            {exam.items.map((it, i) => {
              const done = exam.answers[it.qid] !== undefined
              const mark = exam.flags.includes(it.qid)
              return (
                <button
                  key={it.qid}
                  type="button"
                  className={done ? 'done' : ''}
                  aria-current={i === exam.current ? 'true' : undefined}
                  aria-label={`Câu ${i + 1}, ${done ? 'đã làm' : 'bỏ trống'}${mark ? ', cần xem lại' : ''}`}
                  onClick={() => go(i)}
                >
                  {i + 1}
                  {mark && <span aria-hidden="true">⚑</span>}
                </button>
              )
            })}
          </div>
          <p className="small muted">Ô nền xanh là câu đã chọn đáp án, viền hồng là câu đang mở. Dấu ⚑ là câu cần xem lại.</p>
        </nav>
      </div>
      {asking && (
        <Dialog label="Nộp bài" onClose={() => setAsking(false)}>
          <h2>{blanks.length ? `Còn ${blanks.length} câu bỏ trống` : 'Nộp bài?'}</h2>
          <p>
            {blanks.length
              ? `Câu ${blanks.slice(0, 12).map((i) => i + 1).join(', ')}${blanks.length > 12 ? '…' : ''} chưa có đáp án và sẽ không có điểm. `
              : 'Bạn đã trả lời đủ các câu. '}
            {exam.flags.length > 0 && `Bạn còn ${exam.flags.length} câu đánh dấu xem lại. `}
            Sau khi nộp, bạn không đổi được lựa chọn.
          </p>
          <div className="row end gap-top">
            <button type="button" className="btn danger" onClick={() => finishExam(exam.id)}>
              Nộp bài ngay
            </button>
            <button
              type="button"
              className="btn solid"
              onClick={() => {
                setAsking(false)
                if (blanks.length) go(blanks[0]!)
              }}
            >
              {blanks.length ? 'Làm câu bỏ trống' : 'Làm tiếp'}
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}

/** Trong lúc thi, mọi trang khác bị khóa vì chúng hiện lời giải và nguồn. */
export function ExamLock({ exam, now }: { exam: Exam; now: number }) {
  const [asking, setAsking] = useState(false)
  return (
    <div className="wrap pad narrow">
      <h1>Bạn đang làm bài thi</h1>
      <p className="prose">Bài học và lời giải tạm khóa đến khi bạn nộp bài. Đồng hồ vẫn chạy, còn {formatClock(exam.deadline - now)}.</p>
      <div className="row">
        <a className="btn solid" href="#/thi-thu">
          Quay lại bài thi
        </a>
        <button type="button" className="btn danger" onClick={() => setAsking(true)}>
          Hủy bài thi
        </button>
      </div>
      {asking && (
        <Dialog label="Hủy bài thi" onClose={() => setAsking(false)}>
          <h2>Hủy bài thi này?</h2>
          <p>Lựa chọn trong bài sẽ mất và không được chấm điểm.</p>
          <div className="row end gap-top">
            <button type="button" className="btn danger" onClick={() => update(cancelExam)}>
              Hủy bài thi
            </button>
            <button type="button" className="btn solid" onClick={() => setAsking(false)}>
              Giữ bài thi
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
