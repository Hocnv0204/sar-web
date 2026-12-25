export interface Source {
  title: string
  count?: number
  /** Số trang của file PDF in nhiều slide trên một trang. */
  pages?: number
  section?: string
  url?: string
}

export type Visual = string | string[][]

export interface RawSection {
  id?: string
  heading: string
  text: string
  refs: string[]
  visual?: Visual | null
  /** Mã slide minh họa cho mục. */
  image?: string
}

export interface Section extends RawSection {
  id: string
}

export interface Topic {
  id: number
  title: string
  sections: Section[]
}

interface QuestionBase {
  /** Trùng số câu trong Word. Không đổi, không dùng lại: tiến độ người học bám theo id này. */
  id: number
  /** Số hiệu trong file Word nếu khác id, ví dụ C01, P50. */
  code?: string
  topic: number
  /** Câu tự luận gốc. */
  original: string
  answer: string
  stem: string
  refs: string[]
}

export interface SingleQuestion extends QuestionBase {
  type: 'single'
  options: string[]
  /** Tính từ 0, theo thứ tự phương án gốc. */
  correctIndex: number
}

/** Thêm loại câu mới: mở rộng union này, rồi khai báo ở lib/grading.ts và components/questionTypes.tsx. */
export type Question = SingleQuestion

/** Với câu `single`, là chỉ số GỐC của phương án, không phải chữ cái đang hiển thị. */
export type AnswerValue = number

export type Status = 'correct' | 'wrong' | 'blank'

export interface QuizItem {
  qid: number
  /** order[vị trí hiển thị] = chỉ số gốc của phương án. */
  order: number[]
}

export interface Exam {
  id: string
  label: string
  startedAt: number
  /** Thời điểm hết hạn tuyệt đối (ms). */
  deadline: number
  items: QuizItem[]
  answers: Record<number, AnswerValue>
  flags: number[]
  current: number
}

export interface ResultItem extends QuizItem {
  topic: number
  answer: AnswerValue | null
  status: Status
}

export interface ExamResult {
  id: string
  label: string
  startedAt: number
  finishedAt: number
  auto: boolean
  items: ResultItem[]
}

export interface Practice {
  id: string
  label: string
  items: QuizItem[]
  answers: Record<number, AnswerValue>
  current: number
}

export interface QuestionStat {
  correct: number
  wrong: number
  last: 'correct' | 'wrong'
  at: number
}

export interface AppState {
  version: 1
  learned: Record<string, true>
  lastTopic: number | null
  stats: Record<number, QuestionStat>
  saved: number[]
  practice: Practice | null
  exam: Exam | null
  history: ExamResult[]
}
