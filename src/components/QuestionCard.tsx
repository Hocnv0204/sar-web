import { useEffect, useRef, type ReactNode } from 'react'
import { questionNo } from '../lib/data'
import { grade } from '../lib/grading'
import type { AnswerValue, Question, QuizItem } from '../lib/types'
import { kinds, LETTERS } from './questionTypes'
import { Sources } from './Sources'

interface Props {
  question: Question
  item: QuizItem
  answer: AnswerValue | null
  reveal: boolean
  onAnswer: (value: AnswerValue) => void
  /** Phím ← → */
  onStep?: (step: number) => void
  children?: ReactNode
}

/** Đề bài + phương án. Lời giải và nguồn chỉ được đưa vào trang khi reveal = true. */
export function QuestionCard({ question, item, answer, reveal, onAnswer, onStep, children }: Props) {
  const kind = kinds[question.type]
  const title = useRef<HTMLHeadingElement>(null)

  const first = useRef(true)
  useEffect(() => {
    if (!first.current) title.current?.focus({ preventScroll: true })
    first.current = false
  }, [question.id])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || el.closest('input, select, textarea, dialog') || document.querySelector('dialog[open]')) return
      if (e.key === 'ArrowLeft') onStep?.(-1)
      else if (e.key === 'ArrowRight') onStep?.(1)
      else if (!reveal && e.key.length === 1) {
        const k = e.key.toUpperCase()
        const position = /[1-8]/.test(k) ? Number(k) - 1 : LETTERS.indexOf(k)
        const value = position < 0 ? null : kind.fromKey(item, position)
        if (value !== null) onAnswer(value)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <>
      <h1 ref={title} tabIndex={-1} className="stem">
        {question.stem}
      </h1>
      <kind.View question={question} item={item} answer={answer} reveal={reveal} onAnswer={onAnswer} />
      <div aria-live="polite">{reveal && <Feedback question={question} item={item} answer={answer} />}</div>
      {children}
    </>
  )
}

function Feedback({ question, item, answer }: { question: Question; item: QuizItem; answer: AnswerValue | null }) {
  const right = grade(question, answer) === 'correct'
  const kind = kinds[question.type]
  const letter = LETTERS[item.order.indexOf(question.correctIndex)]
  return (
    <section className="explain">
      <h2 className={right ? 'good' : 'bad'}>{right ? 'Đúng rồi' : `Chưa đúng. Đáp án là ${letter}: ${kind.correct(question)}`}</h2>
      <p className="prose">{question.answer}</p>
      <Sources refs={question.refs} />
      <a className="inline-link" href={`#/tra-cuu?cau=${question.id}`}>
        Xem câu tự luận số {questionNo(question)}
      </a>
    </section>
  )
}
