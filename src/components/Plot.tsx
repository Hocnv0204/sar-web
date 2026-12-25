import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from 'react'

const H = 270
const TOP = 26
const BOTTOM = H - 48
const LEFT = 48
const RIGHT = 14

export interface Scale {
  x: (v: number) => number
  y: (v: number) => number
  top: number
  bottom: number
  /** Giới hạn nét vẽ trong khung: clipPath={s.clip}. */
  clip: string
  /** Đường gấp khúc nối các điểm (x, y). */
  path: (points: [number, number][]) => string
}
interface Props {
  label: string
  xLabel: string
  xMax: number
  xTicks: number[]
  xFormat?: (v: number) => string
  yMin?: number
  yMax: number
  yTicks: number[]
  yFormat?: (v: number) => string
  /** Bấm hoặc kéo trên đồ thị để chọn giá trị x; bàn phím dùng thanh trượt đi kèm. */
  onPick?: (x: number) => void
  children: (s: Scale) => ReactNode
}

/** Khung đồ thị, vẽ theo bề rộng thật để chữ không bị thu nhỏ trên điện thoại. */
export function Plot({ label, xLabel, xMax, xTicks, xFormat = String, yMin = 0, yMax, yTicks, yFormat = String, onPick, children }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const clip = useId()
  const [width, setWidth] = useState(600)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => e && setWidth(Math.max(240, e.contentRect.width)))
    ro.observe(box.current!)
    return () => ro.disconnect()
  }, [])
  const x = (v: number) => LEFT + (v / xMax) * (width - LEFT - RIGHT)
  const y = (v: number) => BOTTOM - ((v - yMin) / (yMax - yMin)) * (BOTTOM - TOP)
  const path = (points: [number, number][]) => 'M' + points.map(([a, b]) => `${x(a).toFixed(1)} ${y(b).toFixed(1)}`).join('L')
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const at = ((e.clientX - e.currentTarget.getBoundingClientRect().left - LEFT) / (width - LEFT - RIGHT)) * xMax
    onPick?.(Math.min(xMax, Math.max(0, at)))
  }
  return (
    <div ref={box} className={`curve${onPick ? ' pick' : ''}`}>
      <svg
        width={width}
        height={H}
        role="img"
        aria-label={label}
        onPointerDown={onPick && ((e) => { e.currentTarget.setPointerCapture(e.pointerId); pick(e) })}
        onPointerMove={onPick && ((e) => e.buttons > 0 && pick(e))}
      >
        <clipPath id={clip}>
          <rect x={LEFT} y={TOP - 2} width={width - LEFT - RIGHT} height={BOTTOM - TOP + 4} />
        </clipPath>
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={LEFT} x2={width - RIGHT} y1={y(v)} y2={y(v)} className="grid" />
            <text x={LEFT - 8} y={y(v) + 5} textAnchor="end">{yFormat(v)}</text>
          </g>
        ))}
        {children({ x, y, top: TOP, bottom: BOTTOM, clip: `url(#${clip})`, path })}
        {xTicks.map((v) => (
          <text key={v} x={x(v)} y={BOTTOM + 20} textAnchor="middle">{xFormat(v)}</text>
        ))}
        <text x={x(xMax / 2)} y={H - 6} textAnchor="middle">{xLabel}</text>
      </svg>
    </div>
  )
}
