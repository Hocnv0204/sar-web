import { useEffect, useMemo, useRef } from 'react'
import { Shell } from './components/Shell'
import { finishExam } from './lib/actions'
import { parseHash, useHash } from './lib/router'
import { useAppState } from './lib/store'
import { useNow } from './lib/useNow'
import { ExamLock, ExamPage } from './pages/Exam'
import { Labs } from './pages/Labs'
import { Lesson } from './pages/Lesson'
import { Lookup } from './pages/Lookup'
import { Overview } from './pages/Overview'
import { PracticePage, SingleQuestionPage } from './pages/Practice'
import { ResultPage } from './pages/Result'

export function App() {
  const hash = useHash()
  const route = useMemo(() => parseHash(hash), [hash])
  const { exam } = useAppState()
  const now = useNow(exam !== null)
  const expired = exam !== null && now >= exam.deadline
  const [page = '', arg = '', arg2 = ''] = route.path

  // Hết giờ thì nộp, dù đang ở trang nào hoặc vừa mở lại trình duyệt.
  useEffect(() => {
    if (expired) finishExam(exam.id)
  }, [expired, exam?.id])

  const focusesQuestion = route.query.has('cau')
  // Chuyển trang: về đầu trang và đưa tiêu điểm tới nội dung cho người dùng bàn phím.
  const view = `${page}/${arg}`
  const lastView = useRef(view)
  useEffect(() => {
    if (lastView.current === view) return
    lastView.current = view
    if (arg2 || focusesQuestion) return // trang tự cuộn tới mục hoặc câu được chỉ định
    window.scrollTo(0, 0)
    document.getElementById('noi-dung')?.focus({ preventScroll: true })
  }, [view, arg2, focusesQuestion])

  let body
  if (exam) body = expired ? null : page === 'thi-thu' ? <ExamPage exam={exam} now={now} /> : <ExamLock exam={exam} now={now} />
  else if (page === 'hoc') body = <Lesson key={arg} topicId={Number(arg || 0)} sectionId={arg2} />
  else if (page === 'luyen-tap') body = <PracticePage />
  else if (page === 'cau') body = <SingleQuestionPage key={arg} id={Number(arg)} />
  else if (page === 'thi-thu') body = <ExamPage exam={null} now={now} />
  else if (page === 'ket-qua') body = <ResultPage key={arg} id={arg} />
  else if (page === 'tra-cuu') body = <Lookup key={route.query.get('cau') ?? ''} focusId={Number(route.query.get('cau')) || null} />
  else if (page === 'thi-nghiem') body = <Labs id={arg} query={route.query} />
  else if (page === 'cong-cu-ph') body = <Labs id="ion-hoa" query={route.query} /> // đường dẫn cũ
  else body = <Overview />

  return (
    <Shell page={page} locked={exam !== null}>
      {body}
    </Shell>
  )
}
