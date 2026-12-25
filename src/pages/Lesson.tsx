import { useEffect } from 'react'
import { SlideFigure, Sources } from '../components/Sources'
import { Visual } from '../components/Visual'
import { FEATURED_SLIDES, LABS } from '../config'
import { beginPractice } from '../lib/actions'
import { getTopic, questions, sectionKey, topics } from '../lib/data'
import { navigate } from '../lib/router'
import { toggleLearned } from '../lib/state'
import { update, useAppState } from '../lib/store'

export function Lesson({ topicId, sectionId }: { topicId: number; sectionId: string }) {
  const topic = getTopic(topicId) ?? topics[0]!
  const s = useAppState()
  const at = topics.indexOf(topic)
  const prev = topics[at - 1]
  const next = topics[at + 1]
  const count = questions.filter((q) => q.topic === topic.id).length
  const isLearned = (id: string) => !!s.learned[sectionKey(topic.id, id)]

  useEffect(() => {
    update((x) => (x.lastTopic === topic.id ? x : { ...x, lastTopic: topic.id }))
  }, [topic.id])

  useEffect(() => {
    if (!sectionId) return
    const el = document.getElementById(`muc-${sectionId}`)
    el?.scrollIntoView()
    el?.focus({ preventScroll: true })
  }, [sectionId])

  return (
    <div className="wrap cols pad">
      <nav aria-label="Mục trong chủ đề" className="col-nav">
        <div className="field">
          <label htmlFor="chon-chu-de">Chủ đề</label>
          <select id="chon-chu-de" value={topic.id} onChange={(e) => navigate(`/hoc/${e.target.value}`)}>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </div>
        <p className="strong">
          {topic.sections.filter((x) => isLearned(x.id)).length}/{topic.sections.length} mục đã học
        </p>
        <ol className="toc">
          {topic.sections.map((x) => (
            <li key={x.id}>
              <a href={`#/hoc/${topic.id}/${x.id}`} onClick={() => document.getElementById(`muc-${x.id}`)?.scrollIntoView()}>
                {x.heading}
                {isLearned(x.id) && <span className="small strong">Đã học</span>}
              </a>
            </li>
          ))}
        </ol>
        <button type="button" className="btn solid wide" onClick={() => beginPractice(topic.title, { topic: topic.id })}>
          Luyện ngay {count} câu
        </button>
      </nav>

      <article className="col-main">
        <h1>{topic.title}</h1>
        {topic.sections.map((x, i) => {
          // Hình của mục, cộng các slide ưu tiên; mỗi hình chỉ đặt một lần trong chủ đề.
          const earlier = topic.sections.slice(0, i).flatMap((p) => [p.image, ...p.refs.filter((r) => FEATURED_SLIDES.includes(r))])
          const featured = [...new Set([x.image, ...x.refs.filter((r) => FEATURED_SLIDES.includes(r))])].filter((r) => r !== undefined && !earlier.includes(r)) as string[]
          return (
            <section key={x.id} id={`muc-${x.id}`} tabIndex={-1} className="lesson" aria-labelledby={`h-${x.id}`}>
              <h2 id={`h-${x.id}`}>{x.heading}</h2>
              <p className="prose">{x.text}</p>
              {x.visual && <Visual data={x.visual} label={x.heading} />}
              {featured.map((r) => (
                <SlideFigure key={r} code={r} />
              ))}
              {LABS.flatMap((lab) => lab.lessons.filter((l) => l.refs.every((r) => x.refs.includes(r))).map((l) => (
                <p key={lab.id}>
                  <a className="inline-link" href={`#/thi-nghiem/${lab.id}${l.query ?? ''}`}>
                    Làm thí nghiệm: {lab.title}
                  </a>
                </p>
              )))}
              <div className="lesson-foot">
                <Sources refs={x.refs} />
                <button type="button" className="btn tint" aria-pressed={isLearned(x.id)} onClick={() => update((st) => toggleLearned(st, sectionKey(topic.id, x.id), topic.id))}>
                  {isLearned(x.id) ? '✓ Đã học, bấm để bỏ dấu' : 'Đánh dấu đã học'}
                </button>
              </div>
            </section>
          )
        })}
        <div className="pager">
          {prev ? (
            <a className="inline-link" href={`#/hoc/${prev.id}`}>
              Trước: {prev.title}
            </a>
          ) : (
            <span />
          )}
          {next && (
            <a className="inline-link" href={`#/hoc/${next.id}`}>
              Tiếp: {next.title}
            </a>
          )}
        </div>
      </article>
    </div>
  )
}
