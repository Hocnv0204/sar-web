import { useEffect, useRef, useState } from 'react'
import type { RefInfo } from '../lib/data'
import { Dialog } from './Dialog'

type Slide = Extract<RefInfo, { kind: 'slide' }>
const MAX = 400

export function SlideViewer({ slides, start, onClose }: { slides: Slide[]; start: number; onClose: () => void }) {
  const [at, setAt] = useState(start)
  const [zoom, setZoom] = useState(100)
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading')
  const stage = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
  const slide = slides[at]!
  const multi = slides.length > 1

  const go = (step: number) => {
    if (!multi) return
    setAt((at + step + slides.length) % slides.length)
    setZoom(100)
    setStatus('loading')
  }
  const change = (d: number) => setZoom((z) => Math.min(MAX, Math.max(100, z + d)))

  // Giữ tâm ảnh đứng yên khi đổi mức phóng.
  const lastZoom = useRef(zoom)
  useEffect(() => {
    const el = stage.current!
    const k = zoom / lastZoom.current
    lastZoom.current = zoom
    el.scrollLeft = (el.scrollLeft + el.clientWidth / 2) * k - el.clientWidth / 2
    el.scrollTop = (el.scrollTop + el.clientHeight / 2) * k - el.clientHeight / 2
  }, [zoom])

  return (
    <Dialog label={`Slide ${slide.code}`} className="viewer" onClose={onClose}>
      <div
        className="viewer-in"
        onKeyDown={(e) => {
          if (e.key === '+' || e.key === '=') change(50)
          else if (e.key === '-') change(-50)
          else if (e.key === 'ArrowRight' && zoom === 100) go(1)
          else if (e.key === 'ArrowLeft' && zoom === 100) go(-1)
          else return
          e.preventDefault()
        }}
      >
        <div className="viewer-bar">
          <div>
            <h2>
              {slide.code}, {slide.place}
            </h2>
            <p className="small">{slide.title}</p>
          </div>
          <div className="row">
            <button type="button" className="btn dark" aria-label="Thu nhỏ" disabled={zoom <= 100} onClick={() => change(-50)}>
              −
            </button>
            <output className="zoom">{zoom}%</output>
            <button type="button" className="btn dark" aria-label="Phóng to" disabled={zoom >= MAX} onClick={() => change(50)}>
              +
            </button>
            <button type="button" className="btn dark" onClick={onClose}>
              Đóng
            </button>
          </div>
        </div>
        <div
          ref={stage}
          className="stage"
          tabIndex={0}
          role="region"
          aria-label="Ảnh slide, cuộn để xem khi phóng to"
          onDoubleClick={() => setZoom(zoom === 100 ? 200 : 100)}
          onPointerDown={(e) => {
            if (e.pointerType !== 'mouse' || zoom === 100) return
            drag.current = { x: e.clientX, y: e.clientY, left: e.currentTarget.scrollLeft, top: e.currentTarget.scrollTop }
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (!drag.current) return
            e.currentTarget.scrollLeft = drag.current.left - (e.clientX - drag.current.x)
            e.currentTarget.scrollTop = drag.current.top - (e.clientY - drag.current.y)
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          {status === 'loading' && <p className="stage-msg">Đang tải ảnh…</p>}
          {status === 'error' && (
            <p className="stage-msg" role="alert">
              Không mở được ảnh {slide.code}. Hãy xem {slide.place} trong file gốc.
            </p>
          )}
          <img
            key={slide.code}
            src={slide.src}
            alt={`Ảnh ${slide.code}: ${slide.title}, ${slide.place}`}
            draggable={false}
            style={{ '--zoom': zoom / 100, visibility: status === 'ok' ? 'visible' : 'hidden' } as React.CSSProperties}
            onLoad={() => setStatus('ok')}
            onError={() => setStatus('error')}
          />
        </div>
        <div className="viewer-bar">
          <p className="small">
            Ảnh chuyển từ {/\.pptx?$/i.test(slide.title) ? 'PowerPoint' : 'tài liệu gốc'} có thể lệch bố cục. Hãy đối chiếu {slide.place} trong file gốc.
          </p>
          {multi && (
            <div className="row">
              <button type="button" className="btn dark" onClick={() => go(-1)}>
                Trước
              </button>
              <span>
                {at + 1}/{slides.length}
              </span>
              <button type="button" className="btn dark" onClick={() => go(1)}>
                Sau
              </button>
            </div>
          )}
        </div>
      </div>
    </Dialog>
  )
}
