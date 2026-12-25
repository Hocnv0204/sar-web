import { useState } from 'react'
import { Slider, Switch } from '../../components/fields'
import { Plot } from '../../components/Plot'
import { Sources } from '../../components/Sources'
import { PH_TICKS } from '../../config'
import { formatNumber, roundTo } from '../../lib/format'
import { ionizedPercent } from '../../lib/ionization'
import { logD, partition, splitDots, type Solute } from '../../lib/labs'

const DOTS = 40
const COLUMNS = 10
const Y_MIN = -4
const Y_MAX = 6

export function PartitionLab() {
  const [kind, setKind] = useState<Solute>('base')
  const [logP, setLogP] = useState(3)
  const [pKa, setPKa] = useState(9)
  const [pH, setPH] = useState(7.4)
  const d = logD(kind, logP, pH, pKa)
  const share = partition(kind, logP, pH, pKa)
  const [neutral, ion] = kind === 'acid' ? ['HA', 'A⁻'] : kind === 'base' ? ['B', 'BH⁺'] : ['Chất tan', '']
  const ionized = kind === 'none' ? 0 : ionizedPercent(kind, pH, pKa)

  return (
    <>
      <h1>Bình chiết octanol – nước</h1>
      <p className="muted">Hai lớp có thể tích bằng nhau, đã lắc tới cân bằng. Chỉ dạng trung hòa vào được octanol.</p>
      <div className="cols gap-top">
        <section aria-label="Điều khiển" className="col-nav stack">
          <Switch label="Loại chất" options={[['acid', 'Acid HA'], ['base', 'Base B'], ['none', 'Không ion hóa']]} value={kind} onChange={setKind} />
          <Slider label="logP" value={logP} min={-1} max={5} onChange={setLogP} />
          {kind !== 'none' && <Slider label={kind === 'acid' ? 'pKa của acid' : 'pKa của acid liên hợp BH⁺'} value={pKa} onChange={setPKa} />}
          <Slider label="pH lớp nước" value={pH} onChange={setPH} />
          <div className="row">
            <button type="button" className="btn" onClick={() => setPH(1.5)}>Dịch vị, pH 1,5</button>
            <button type="button" className="btn" onClick={() => setPH(7.4)}>Huyết tương, pH 7,4</button>
            {kind !== 'none' && <button type="button" className="btn" onClick={() => setPH(pKa)}>pH = pKa</button>}
          </div>
        </section>
        <section aria-label="Kết quả" className="col-main">
          <div className="ion-row" role="status">
            <div className="neutral left">
              <span>logP, chỉ dạng trung hòa</span>
              <strong>{formatNumber(logP, 1)}</strong>
            </div>
            <div className="ion right">
              <span>logD ở pH {formatNumber(pH, 1)}</span>
              <strong data-testid="logd">{formatNumber(d, 2)}</strong>
            </div>
          </div>
          <p className="gap-small">
            {kind === 'none'
              ? 'Chất không ion hóa: logD bằng logP ở mọi pH.'
              : `${formatNumber(ionized, 1)}% phân tử trong nước đang ion hóa, nên logD thấp hơn logP ${formatNumber(logP - d, 2)} đơn vị.`}
          </p>
          <div className="lab-pair">
            <Flask share={share} neutral={neutral!} ion={ion!} />
            <Plot
              label={`Đồ thị logD theo pH từ 0 đến 14, logP bằng ${formatNumber(logP, 1)}`}
              xLabel="pH lớp nước" xMax={14} xTicks={PH_TICKS} yMin={Y_MIN} yMax={Y_MAX} yTicks={[-4, -2, 0, 2, 4, 6]} yFormat={(v) => formatNumber(v, 0)}
              onPick={(v) => setPH(roundTo(v, 0.1))}
            >
              {({ x, y, top, bottom, clip, path }) => (
                <>
                  <line x1={x(0)} x2={x(14)} y1={y(logP)} y2={y(logP)} className="pka" />
                  <text x={x(kind === 'base' ? 0 : 14)} y={y(logP) - 8} dx={kind === 'base' ? 6 : 0} textAnchor={kind === 'base' ? 'start' : 'end'}>logP</text>
                  <path clipPath={clip} d={path(Array.from({ length: 141 }, (_, i) => [i / 10, logD(kind, logP, i / 10, pKa)]))} className="line" />
                  <line x1={x(pH)} x2={x(pH)} y1={top} y2={bottom} className="ph" />
                  {d >= Y_MIN && <circle cx={x(pH)} cy={y(d)} r="8" className="dot" />}
                  <text x={x(0)} y={top - 10}>logD</text>
                </>
              )}
            </Plot>
          </div>
        </section>
      </div>
      <section className="card pink gap-top">
        <h2>Giới hạn của mô hình</h2>
        <p className="prose">
          Slide định nghĩa P và D nhưng không ghi sẵn công thức tính. Theo sơ đồ slide A100, dạng ion hóa ở lại lớp nước, nên suy ra logD = logP + log₁₀(phần trung hòa trong nước). Thực tế ion có thể vào octanol một ít, vì vậy logD đo được ở pH xa pKa thường không giảm mãi như đường này. Không suy luận độ tan hay hấp thu chỉ từ logP.
        </p>
        <Sources refs={['A96', 'A99', 'A100', 'A102']} />
      </section>
    </>
  )
}

function Flask({ share, neutral, ion }: { share: ReturnType<typeof partition>; neutral: string; ion: string }) {
  const counts = splitDots([share.octanol, share.neutral, share.ion], DOTS)
  const layers = [
    { key: 'octanol', count: counts[0]! },
    { key: 'neutral', count: counts[1]! },
    { key: 'ion', count: counts[2]! },
  ]
  // Mỗi lớp là lưới 10 × 4; trong nước, dạng ion xếp sau dạng trung hòa.
  const dots = layers.flatMap(({ key, count }, l) => Array.from({ length: count }, (_, i) => ({ key, slot: i + (l === 2 ? counts[1]! : 0) })))
  const pc = (v: number) => `${formatNumber(v, v > 0 && v < 1 ? 2 : 1)}%`
  return (
    <figure className="flask">
      <svg viewBox="0 0 300 250" role="img" aria-label={`Trong octanol ${pc(share.octanol)}, trong nước ${pc(100 - share.octanol)}`}>
        <rect x="2" y="16" width="296" height="112" className="oil" />
        <rect x="2" y="128" width="296" height="112" className="water" />
        <path d="M2 2V240Q2 248 10 248H290Q298 248 298 240V2" className="glass" />
        <text x="14" y="36">Octanol</text>
        <text x="14" y="148">Nước</text>
        {dots.map((o, i) => (
          <circle key={i} r="7" className={`mol-dot ${o.key}`} style={{ transform: `translate(${25 + (o.slot % COLUMNS) * 27.7}px, ${(o.key === 'octanol' ? 52 : 164) + Math.floor(o.slot / COLUMNS) * 20}px)` }} />
        ))}
      </svg>
      <ul className="legend">
        <li><i className="mol-dot octanol" /><span>{neutral} trong octanol</span><strong>{pc(share.octanol)}</strong></li>
        <li><i className="mol-dot neutral" /><span>{neutral} trong nước</span><strong>{pc(share.neutral)}</strong></li>
        {ion && <li><i className="mol-dot ion" /><span>{ion} trong nước</span><strong>{pc(share.ion)}</strong></li>}
      </ul>
      <figcaption className="small muted">Mỗi chấm ứng với 2,5% số phân tử, đã làm tròn.</figcaption>
    </figure>
  )
}
