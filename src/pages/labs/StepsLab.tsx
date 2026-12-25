import { useMemo, useState } from 'react'
import { Slider, Switch } from '../../components/fields'
import { Drawing, Molecule } from '../../components/Molecule'
import { Plot } from '../../components/Plot'
import { Sources } from '../../components/Sources'
import { PH_TICKS } from '../../config'
import { formatNumber, formatShort, roundTo } from '../../lib/format'
import { speciesPercent } from '../../lib/labs'

interface Compound {
  name: string
  pKas: [number, number, number]
  steps: [string, string, string]
  /** Từ dạng còn đủ H⁺ tới dạng mất hết. */
  species: [string, string, string, string]
  charges: [number, number, number, number]
  draw: (lost: number) => Drawing
}

const COMPOUNDS: Record<'phosphoric' | 't4', Compound> = {
  phosphoric: {
    name: 'H₃PO₄',
    pKas: [2.14, 7.207, 12.346],
    steps: ['H₃PO₄ mất H⁺ thứ nhất', 'H₂PO₄⁻ mất H⁺ thứ hai', 'HPO₄²⁻ mất H⁺ thứ ba'],
    species: ['H₃PO₄', 'H₂PO₄⁻', 'HPO₄²⁻', 'PO₄³⁻'],
    charges: [0, -1, -2, -3],
    draw: drawPhosphoric,
  },
  t4: {
    name: 'Levothyroxin (T4)',
    pKas: [4.5, 7.8, 10.2],
    steps: ['–COOH thành –COO⁻', '–OH phenol thành –O⁻', '–NH₃⁺ thành –NH₂'],
    species: ['Cation', 'Ion lưỡng cực', 'Anion hóa trị 1', 'Anion hóa trị 2'],
    charges: [1, 0, -1, -2],
    draw: drawT4,
  },
}

const showCharge = (n: number) => (n === 0 ? '0' : `${n > 0 ? '+' : '−'}${Math.abs(n)}`)

export function StepsLab() {
  const [id, setId] = useState<keyof typeof COMPOUNDS>('t4')
  const [pH, setPH] = useState(6)
  const c = COMPOUNDS[id]
  const share = speciesPercent(pH, c.pKas)
  const main = share.indexOf(Math.max(...share))
  const drawing = useMemo(() => c.draw(main), [c, main])
  const all = useMemo(() => Array.from({ length: 141 }, (_, i) => speciesPercent(i / 10, c.pKas)), [c])
  // Nhãn đặt giữa khoảng pH mà dạng đó chiếm ưu thế.
  const edges = [0, ...c.pKas, 14]

  return (
    <>
      <h1>Nhiều nấc pKa: H₃PO₄ và T4</h1>
      <p className="muted">Mỗi nhóm có thể cho H⁺ có một pKa riêng. Tăng pH thì nhóm có pKa nhỏ nhất mất H⁺ trước.</p>
      <div className="cols gap-top">
        <section aria-label="Điều khiển" className="col-nav stack">
          <Switch label="Chất" options={[['t4', 'T4'], ['phosphoric', 'H₃PO₄']]} value={id} onChange={setId} />
          <Slider label="pH môi trường" value={pH} onChange={setPH} />
          <div className="row">
            <button type="button" className="btn" onClick={() => setPH(1.5)}>Dịch vị, pH 1,5</button>
            <button type="button" className="btn" onClick={() => setPH(7.4)}>Huyết tương, pH 7,4</button>
          </div>
          <ol className="steps" aria-label="Các nấc mất H⁺">
            {c.steps.map((s, i) => (
              <li key={s} className={i < main ? 'on' : undefined}>
                <span>{s}</span>
                <strong>pKa {id === 'phosphoric' ? formatShort(c.pKas[i]!) : formatNumber(c.pKas[i]!, 2)}</strong>
                <span className="small">{i < main ? 'Đã mất H⁺' : 'Còn H⁺'}</span>
              </li>
            ))}
          </ol>
        </section>
        <section aria-label="Kết quả" className="col-main stack">
          <div className="ion-row" role="status">
            <div className="neutral left">
              <span>Dạng nhiều nhất ở pH {formatNumber(pH, 1)}</span>
              <strong data-testid="dang">{c.species[main]}</strong>
            </div>
            <div className="ion right">
              <span>Điện tích</span>
              <strong data-testid="dien-tich">{showCharge(c.charges[main]!)}</strong>
            </div>
          </div>
          <Molecule drawing={drawing} label={`Công thức ${c.name} ở dạng ${c.species[main]}, điện tích ${showCharge(c.charges[main]!)}`} />
          <Plot
            label={`Đồ thị tỷ lệ bốn dạng của ${c.name} theo pH từ 0 đến 14`}
            xLabel="pH môi trường" xMax={14} xTicks={PH_TICKS} yMax={100} yTicks={[0, 50, 100]} yFormat={(v) => `${v}%`}
            onPick={(v) => setPH(roundTo(v, 0.1))}
          >
            {({ x, y, top, bottom, path }) => (
              <>
                {c.pKas.map((p) => <line key={p} x1={x(p)} x2={x(p)} y1={top} y2={bottom} className="pka" />)}
                {c.pKas.map((p) => <text key={p} x={x(p)} y={top - 10} textAnchor="middle">pKa</text>)}
                {c.species.map((s, k) => <path key={s} d={path(all.map((v, i) => [i / 10, v[k]!]))} className={`line thin sp${k}`} />)}
                <line x1={x(pH)} x2={x(pH)} y1={top} y2={bottom} className="ph" />
                <circle cx={x(pH)} cy={y(share[main]!)} r="7" className="dot" />
                {c.species.map((s, k) => <text key={s} x={x((edges[k]! + edges[k + 1]!) / 2)} y={y(50) - 6} textAnchor="middle" className="tag">{k + 1}</text>)}
              </>
            )}
          </Plot>
          <ul className="legend two-col">
            {c.species.map((s, k) => (
              <li key={s}>
                <i className={`key sp${k}`} />
                <span>{k + 1}. {s}, điện tích {showCharge(c.charges[k]!)}</span>
                <strong>{formatNumber(share[k]!, 1)}%</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className="card pink gap-top">
        <h2>Đọc kết quả thế nào</h2>
        <p className="prose">Gần mỗi pKa có hai dạng kế tiếp cùng hiện diện đáng kể; đúng tại pKa, hai dạng gần bằng nhau. Mô hình coi các nấc phân ly nối tiếp nhau và gán mỗi pKa cho một nhóm theo hình trên slide.</p>
        <Sources refs={['A68']} />
      </section>
    </>
  )
}

const tone = (ionized: boolean) => ({ tone: ionized ? 'var' : '' })

function drawPhosphoric(lost: number) {
  const d = new Drawing()
  const p = d.atom(0, 0, 'P')
  d.add(p, 0, -1, 'O', { order: 2 })
  d.add(p, -1, 0, lost > 0 ? '⁻O' : 'HO', { anchor: 'end', ...tone(lost > 0) })
  d.add(p, 1, 0, lost > 1 ? 'O⁻' : 'OH', { anchor: 'start', ...tone(lost > 1) })
  d.add(p, 0, 1, lost > 2 ? 'O⁻' : 'OH', { anchor: 'start', ...tone(lost > 2) })
  return d
}

function drawT4(lost: number) {
  const d = new Drawing()
  const iodine = (ring: ReturnType<Drawing['ring']>, at: number[]) => at.forEach((i) => d.add(ring[i]!.id, ring[i]!.ox, ring[i]!.oy, 'I'))
  const a = d.atom(1, 0)
  d.add(a, 0, 0, lost > 1 ? '⁻O' : 'HO', { anchor: 'end', ...tone(lost > 1) })
  const first = d.ring(6, a, 1, 0, [0, 2, 4])
  iodine(first, [1, 5])
  const o = d.add(first[3]!.id, 4, 0, 'O')
  const b = d.add(o, 5, 0)
  const second = d.ring(6, b, 1, 0, [0, 2, 4])
  iodine(second, [1, 5])
  const ch2 = d.add(second[3]!.id, 7.87, 0.5)
  const ch = d.add(ch2, 8.73, 0)
  d.add(ch, 8.73, -1, lost > 2 ? 'NH₂' : 'NH₃⁺', { anchor: 'start', ...tone(lost <= 2) })
  d.add(ch, 9.6, 0.5, lost > 0 ? 'COO⁻' : 'COOH', { anchor: 'start', ...tone(lost > 0) })
  return d
}
