import type { ComponentType } from 'react'
import type { AnswerValue, Question, QuizItem } from '../lib/types'

export interface QuestionViewProps<Q extends Question = Question> {
  question: Q
  item: QuizItem
  answer: AnswerValue | null
  /** true: hiện đúng/sai và khóa lựa chọn. */
  reveal: boolean
  onAnswer: (value: AnswerValue) => void
}

interface QuestionKind<Q extends Question> {
  View: ComponentType<QuestionViewProps<Q>>
  /** Nội dung câu trả lời bằng chữ, dùng ở trang xem lại. */
  describe: (q: Q, answer: AnswerValue) => string
  correct: (q: Q) => string
  /** Phím tắt: vị trí trên màn hình → giá trị trả lời (chỉ số gốc). */
  fromKey: (item: QuizItem, position: number) => AnswerValue | null
}

export const LETTERS = 'ABCDEFGH'

function SingleView({ question, item, answer, reveal, onAnswer }: QuestionViewProps<Extract<Question, { type: 'single' }>>) {
  return (
    <div className="options" role="group" aria-label="Phương án">
      {item.order.map((original, position) => {
        const ok = reveal && original === question.correctIndex
        const bad = reveal && original === answer && !ok
        return (
          <button
            key={original}
            type="button"
            className={`option${ok ? ' ok' : ''}${bad ? ' bad' : ''}`}
            aria-pressed={answer === original}
            aria-disabled={reveal || undefined}
            onClick={() => !reveal && onAnswer(original)}
          >
            <b>{LETTERS[position]}</b>
            <span>{question.options[original]}</span>
            {ok && <strong className="note">✓ {answer === original ? 'Bạn chọn đúng' : 'Đáp án đúng'}</strong>}
            {bad && <strong className="note">✕ Bạn chọn</strong>}
          </button>
        )
      })}
    </div>
  )
}

export const kinds: { [T in Question['type']]: QuestionKind<Extract<Question, { type: T }>> } = {
  single: {
    View: SingleView,
    describe: (q, a) => q.options[a] ?? 'Phương án không còn trong dữ liệu',
    correct: (q) => q.options[q.correctIndex]!,
    fromKey: (item, position) => item.order[position] ?? null,
  },
}
