import { useState } from 'react'
import { Slider, Switch } from '../components/fields'
import { Plot } from '../components/Plot'
import { Sources } from '../components/Sources'
import { PH_TICKS, PH_TOOL_REFS } from '../config'
import { formatNumber, roundTo } from '../lib/format'
import { ionizedPercent, type Kind } from '../lib/ionization'

const PRESETS: { name: string; kind: Kind; pH: number; pKa: number }[] = [
  { name: 'Câu 73', kind: 'acid', pH: 8, pKa: 6 },
  { name: 'Câu 74', kind: 'base', pH: 5, pKa: 7 },
  { name: 'Câu 75', kind: 'base', pH: 9, pKa: 7 },
]

export function PhTool() {
  const [kind, setKind] = useState<Kind>('acid')
  const [pH, setPH] = useState(7.4)
  const [pKa, setPKa] = useState(6.8)
  const ion = ionizedPercent(kind, pH, pKa)
  const names = kind === 'acid' ? { ion: 'A⁻', neutral: 'HA', pKa: 'pKa của acid' } : { ion: 'BH⁺', neutral: 'B', pKa: 'pKa của acid liên hợp BH⁺' }

  return (
    <>
      <h1>pH, pKa và phần trăm ion hóa</h1>
      <p className="muted">Dành cho chất đơn chức, một nấc ion hóa.</p>
      <div className="cols gap-top">
        <section aria-label="Điều khiển" className="col-nav stack">
          <Switch label="Loại chất" options={[['acid', 'Acid HA'], ['base', 'Base B']]} value={kind} onChange={setKind} />
          <Slider label="pH môi trường" value={pH} onChange={setPH} />
          <Slider label={names.pKa} value={pKa} onChange={setPKa} />
          <div>
            <p className="strong">Thử số liệu của câu</p>
            <div className="row">
              {PRESETS.map((p) => (
                <button key={p.name} type="button" className="btn" onClick={() => { setKind(p.kind); setPH(p.pH); setPKa(p.pKa) }}>
                  {p.name}
                </button>
              ))}
              <button type="button" className="btn" onClick={() => setPH(pKa)}>
                pH = pKa
              </button>
            </div>
          </div>
        </section>
        <section aria-label="Kết quả" className="col-main">
          <div className="ion-row" role="status">
            <div className="ion">
              <span>Ion hóa, {names.ion}</span>
              <strong data-testid="ion">{formatNumber(ion, 2)}%</strong>
            </div>
            <div className="neutral">
              <span>Trung hòa, {names.neutral}</span>
              <strong data-testid="neutral">{formatNumber(100 - ion, 2)}%</strong>
            </div>
          </div>
          <div className="ratio" aria-hidden="true">
            <span style={{ width: `${ion}%` }} />
          </div>
          <Curve kind={kind} pH={pH} pKa={pKa} onPick={(v) => setPH(roundTo(v, 0.1))} />
          <p className="formula-line">
            {kind === 'acid' ? '% ion hóa = 100 / (1 + 10^(pKa − pH))' : '% ion hóa = 100 / (1 + 10^(pH − pKa))'}
          </p>
        </section>
      </div>
      <section className="card pink gap-top">
        <h2>Phần trăm ion hóa không phải phần trăm hấp thu</h2>
        <p className="prose">Dạng trung hòa thường khuếch tán thụ động tốt hơn qua lipid. Hấp thu còn phụ thuộc độ tan, tính thấm và công thức bào chế.</p>
        <Sources refs={PH_TOOL_REFS} />
      </section>
    </>
  )
}

function Curve({ kind, pH, pKa, onPick }: { kind: Kind; pH: number; pKa: number; onPick: (pH: number) => void }) {
  const points = Array.from({ length: 141 }, (_, i): [number, number] => [i / 10, ionizedPercent(kind, i / 10, pKa)])
  return (
    <Plot
      label={`Đồ thị phần trăm ion hóa theo pH từ 0 đến 14, với pKa ${formatNumber(pKa, 1)}`}
      xLabel="pH môi trường" xMax={14} xTicks={PH_TICKS} yMax={100} yTicks={[0, 50, 100]} yFormat={(v) => `${v}%`} onPick={onPick}
    >
      {({ x, y, top, bottom, path }) => (
        <>
          <path d={`${path([[0, 0], ...points, [14, 0]])}Z`} className="area" />
          <path d={path(points)} className="line" />
          <line x1={x(pKa)} x2={x(pKa)} y1={top} y2={bottom} className="pka" />
          <text x={x(pKa)} y={top - 10} textAnchor="middle">pKa</text>
          <line x1={x(pH)} x2={x(pH)} y1={top} y2={bottom} className="ph" />
          <circle cx={x(pH)} cy={y(ionizedPercent(kind, pH, pKa))} r="9" className="dot" />
        </>
      )}
    </Plot>
  )
}
