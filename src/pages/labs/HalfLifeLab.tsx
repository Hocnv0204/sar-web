import { useId, useState } from 'react'
import { Switch } from '../../components/fields'
import { Plot } from '../../components/Plot'
import { Sources } from '../../components/Sources'
import { formatNumber, roundTo } from '../../lib/format'
import { HALF_LIVES, remaining, type HalfLife } from '../../lib/labs'

/** Khung thời gian: phút, bước kéo, các mốc trên trục. */
const SPANS = {
  '1 giờ': { max: 60, step: 1, ticks: [0, 15, 30, 45, 60] },
  '12 giờ': { max: 720, step: 15, ticks: [0, 180, 360, 540, 720] },
  '48 giờ': { max: 2880, step: 60, ticks: [0, 720, 1440, 2160, 2880] },
}
type Span = keyof typeof SPANS

const showTime = (m: number) => {
  const h = Math.floor(m / 60)
  return [h > 0 && `${h} giờ`, (m % 60 > 0 || h === 0) && `${m % 60} phút`].filter(Boolean).join(' ')
}
const percent = (v: number) => (v > 0 && v < 0.1 ? 'dưới 0,1%' : `${formatNumber(v, v < 10 ? 1 : 0)}%`)
function showRange(minutes: number, { half: [a, b] }: HalfLife) {
  const [low, high] = [percent(remaining(minutes, a)), percent(remaining(minutes, b))]
  return low === high ? low : low.startsWith('dưới') ? `${low} đến ${high}` : `${low.slice(0, -1)}–${high}`
}

export function HalfLifeLab() {
  const id = useId()
  const [name, setName] = useState('Nadolol')
  const [span, setSpan] = useState<Span>('48 giờ')
  const [at, setAt] = useState(720)
  const drug = HALF_LIVES.find((d) => d.name === name)!
  const { max, step, ticks } = SPANS[span]
  const minutes = Math.min(at, max)
  const [a, b] = drug.half
  const curve = (half: number) => Array.from({ length: 121 }, (_, i): [number, number] => [(max * i) / 120, remaining((max * i) / 120, half)])

  return (
    <>
      <h1>Thuốc còn lại theo thời gian</h1>
      <p className="muted">Lấy nồng độ lúc bắt đầu là 100%. Cứ sau mỗi t½, lượng còn lại giảm một nửa.</p>
      <div className="cols gap-top">
        <section aria-label="Điều khiển" className="col-nav stack">
          <div className="field">
            <label htmlFor={`${id}-thuoc`}>Thuốc chẹn beta</label>
            <select
              id={`${id}-thuoc`}
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                // Esmolol hết trong vài chục phút, thuốc khác cần khung tính bằng giờ.
                if (e.target.value === 'Esmolol') setSpan('1 giờ')
                else if (span === '1 giờ') setSpan('48 giờ')
              }}
            >
              {HALF_LIVES.map((d) => (
                <option key={d.name} value={d.name}>{d.name}, t½ {d.label}</option>
              ))}
            </select>
          </div>
          <div>
            <p className="strong">Khung thời gian</p>
            <Switch label="Khung thời gian" options={(Object.keys(SPANS) as Span[]).map((s) => [s, s] as const)} value={span} onChange={setSpan} />
          </div>
          <div className="slider">
            <div className="between-line">
              <label className="strong" htmlFor={`${id}-luc`}>Thời điểm</label>
              <output htmlFor={`${id}-luc`}>{showTime(minutes)}</output>
            </div>
            <input id={`${id}-luc`} type="range" min={0} max={max} step={step} value={minutes} aria-valuetext={showTime(minutes)} onChange={(e) => setAt(Number(e.target.value))} />
          </div>
        </section>
        <section aria-label="Kết quả" className="col-main">
          <div role="status">
            <p className="strong">{name} sau {showTime(minutes)}</p>
            <p className="big" data-testid="con-lai">{showRange(minutes, drug)}</p>
            <p>
              Đã qua {a === b ? formatNumber(minutes / a, 1) : `${formatNumber(minutes / b, 1)} đến ${formatNumber(minutes / a, 1)}`} lần t½ ({drug.label}).
            </p>
          </div>
          <Plot
            label={`Đồ thị phần trăm ${name} còn lại trong ${span}, t½ ${drug.label}`}
            xLabel={span === '1 giờ' ? 'Phút' : 'Giờ'} xMax={max} xTicks={ticks} xFormat={(v) => String(span === '1 giờ' ? v : v / 60)}
            yMax={100} yTicks={[0, 25, 50, 75, 100]} yFormat={(v) => `${v}%`} onPick={(v) => setAt(roundTo(v, step))}
          >
            {({ x, y, top, bottom, path }) => (
              <>
                {a !== b && <path d={`${path([...curve(a), ...curve(b).reverse()])}Z`} className="area" />}
                <path d={path(curve(a))} className="line thin" />
                {a !== b && <path d={path(curve(b))} className="line thin" />}
                <line x1={x(minutes)} x2={x(minutes)} y1={top} y2={bottom} className="ph" />
                {[...new Set([a, b])].map((h) => <circle key={h} cx={x(minutes)} cy={y(remaining(minutes, h))} r="7" className="dot" />)}
              </>
            )}
          </Plot>
          {a !== b && <p className="small muted">Vùng tô nằm giữa t½ ngắn nhất và dài nhất trong bảng.</p>}
        </section>
      </div>
      <section className="gap-top">
        <h2>Tám thuốc tại cùng thời điểm {showTime(minutes)}</h2>
        <ul className="bars wide gap-small">
          {HALF_LIVES.map((d) => (
            <li key={d.name} className={d.name === name ? 'on' : undefined}>
              <span>{d.name}<small>t½ {d.label}</small></span>
              <span className="track" aria-hidden="true">
                <i style={{ width: `${remaining(minutes, d.half[0])}%` }} />
                <i className="range" style={{ width: `${remaining(minutes, d.half[1]) - remaining(minutes, d.half[0])}%` }} />
              </span>
              <strong>{showRange(minutes, d)}</strong>
            </li>
          ))}
        </ul>
      </section>
      <section className="card pink gap-top">
        <h2>Không dùng để tính liều</h2>
        <p className="prose">
          Mô hình giả định thuốc giảm theo một pha với t½ không đổi. Nồng độ giảm không có nghĩa tác dụng giảm cùng tốc độ: acebutolol có t½ 3–4 giờ nhưng tạo diacetolol còn hoạt tính với t½ 8–13 giờ. Esmolol mất nhanh vì ester bị esterase trong máu cắt.
        </p>
        <Sources refs={['B95', 'B96', 'B98', 'B100']} />
      </section>
    </>
  )
}
