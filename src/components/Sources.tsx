import { useState } from 'react'
import { resolveRef, type RefInfo } from '../lib/data'
import { SlideViewer } from './SlideViewer'

type Slide = Extract<RefInfo, { kind: 'slide' }>

export function Sources({ refs, label = 'Nguồn' }: { refs: string[]; label?: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const infos = refs.map(resolveRef).filter((r) => r !== null)
  const slides = infos.filter((r): r is Slide => r.kind === 'slide')
  const links = infos.filter((r) => r.kind === 'link')
  return (
    <div className="sources">
      <span className="muted small">{label}</span>
      {slides.map((s, i) => (
        <button key={s.code} type="button" className="chip" title={`${s.title}, ${s.place}`} aria-label={`Mở slide ${s.code}, ${s.title}, ${s.place}`} onClick={() => setOpen(i)}>
          {s.code}
        </button>
      ))}
      {links.map((l) => (
        <a key={l.code} className="chip link" href={l.url} target="_blank" rel="noopener noreferrer">
          <span>
            <strong>{l.title}</strong>
            {l.section && <span className="small"> {l.section}</span>}
            <span className="small muted"> (mở trên {l.site})</span>
          </span>
        </a>
      ))}
      {open !== null && <SlideViewer slides={slides} start={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

/** Ảnh slide đặt ngay trong bài, chỉ nạp khi cuộn tới. */
export function SlideFigure({ code }: { code: string }) {
  const [open, setOpen] = useState(false)
  const info = resolveRef(code)
  if (info?.kind !== 'slide') return null
  const caption = info.caption ?? 'Hình minh họa'
  return (
    <figure className="slide-fig">
      <button type="button" onClick={() => setOpen(true)} aria-label={`Phóng to slide ${code}: ${caption}`}>
        <img src={info.src} alt={`Slide ${code}: ${caption}`} loading="lazy" width={1350} height={760} />
      </button>
      <figcaption>
        {caption}. Nguồn: {info.title}, {info.place}. Bấm ảnh để phóng to.
      </figcaption>
      {open && <SlideViewer slides={[info]} start={0} onClose={() => setOpen(false)} />}
    </figure>
  )
}
