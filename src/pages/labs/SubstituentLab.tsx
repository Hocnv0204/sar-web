import { useMemo, useState } from 'react'
import { Switch } from '../../components/fields'
import { Drawing, Molecule } from '../../components/Molecule'
import { Sources } from '../../components/Sources'
import { Visual } from '../../components/Visual'
import { formatNumber, formatShort } from '../../lib/format'
import { POSITIONS, SUBSTITUENTS, type Substituent } from '../../lib/labs'

export function SubstituentLab() {
  const [name, setName] = useState(SUBSTITUENTS[0]!.name)
  const [position, setPosition] = useState<(typeof POSITIONS)[number]>('Ortho')
  const sub = SUBSTITUENTS.find((s) => s.name === name)!
  const at = POSITIONS.indexOf(position)
  const best = sub.activity.indexOf(Math.max(...sub.activity))
  const worst = sub.activity.indexOf(Math.min(...sub.activity))
  const ratio = sub.activity[best]! / sub.activity[worst]!
  const amide = name === 'NHCOCH₃'
  const drawing = useMemo(() => draw(sub, at), [sub, at])

  return (
    <>
      <h1>Đổi vị trí nhóm thế trên vòng thơm</h1>
      <p className="muted">Dãy phenoxypropanolamin chẹn beta. Chỉ nhóm thế và vị trí của nó thay đổi.</p>
      <div className="cols gap-top">
        <section aria-label="Điều khiển" className="col-nav stack">
          <div>
            <p className="strong">Nhóm thế R</p>
            <div className="picks" role="group" aria-label="Nhóm thế R">
              {SUBSTITUENTS.map((s) => (
                <button key={s.name} type="button" className="btn" aria-pressed={s.name === name} onClick={() => setName(s.name)}>
                  {s.name}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="strong">Vị trí gắn</p>
            <Switch label="Vị trí gắn" options={POSITIONS.map((p) => [p, p] as const)} value={position} onChange={setPosition} />
          </div>
        </section>
        <section aria-label="Kết quả" className="col-main stack">
          <Molecule drawing={drawing} label={`Công thức phenoxypropanolamin mang ${name} ở vị trí ${position.toLowerCase()}`} />
          <div role="status">
            <h2>
              {name} ở {position.toLowerCase()}: hoạt lực {formatShort(sub.activity[at]!)}
            </h2>
            <p>
              Trong dãy này, {POSITIONS[best]!.toLowerCase()} mạnh nhất, gấp khoảng {ratio < 10 ? formatNumber(ratio, 1) : formatNumber(ratio, 0)} lần {POSITIONS[worst]!.toLowerCase()}.{' '}
              {amide ? 'Thứ tự đảo ngược so với các nhóm còn lại, và đồng phân para chọn lọc β₁ còn ortho, meta thì không.' : 'Thứ tự ortho > meta > para.'}
            </p>
          </div>
          <ul className="bars" aria-label={`Hoạt lực tương đối của dãy ${name}`}>
            {POSITIONS.map((p, i) => (
              <li key={p} className={i === at ? 'on' : undefined}>
                <span>{p}</span>
                <span className="track" aria-hidden="true"><i style={{ width: `${(sub.activity[i]! / sub.activity[best]!) * 100}%` }} /></span>
                <strong>{formatShort(sub.activity[i]!)}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className="gap-top">
        <h2>Bảng số liệu gốc</h2>
        <p className="gap-small">Hoạt lực tương đối, chỉ so sánh trong cùng một hàng. Đây không phải tỷ lệ chọn lọc β₁/β₂.</p>
        <Visual label="Hoạt lực theo vị trí nhóm thế" data={[['R', ...POSITIONS], ...SUBSTITUENTS.map((s) => [s.name, ...s.activity.map(formatShort)])]} />
      </section>
      <section className="card pink gap-top">
        <h2>Vì sao acetamido đi ngược quy luật</h2>
        <p className="prose">Nhóm amid hoặc nhóm tương tự ở para có thể tạo thêm tương tác hydro tại thụ thể β₁, như ở atenolol và metoprolol. Quy luật này rút ra từ dãy khảo sát, không khái quát cho mọi dãy.</p>
        <Sources refs={['B88', 'B89']} />
      </section>
    </>
  )
}

function draw(sub: Substituent, at: number) {
  const d = new Drawing()
  // Vòng phenyl, đỉnh 0 ở trên nối với oxy của mạch propanolamin.
  const top = d.atom(0, -1)
  const ring = d.ring(6, top, 0, 1, [0, 2, 4])
  const o = d.add(top, 0, -2, 'O')
  const c1 = d.add(o, 0.87, -2.5)
  const c2 = d.add(c1, 1.73, -2)
  d.add(c2, 1.73, -1, 'OH', { anchor: 'start' })
  const c3 = d.add(c2, 2.6, -2.5)
  const n = d.add(c3, 3.46, -2, 'N')
  d.atom(3.46, -1.58, 'H')
  const c4 = d.add(n, 4.33, -2.5)
  d.add(c4, 4.33, -3.5, 'CH₃', { anchor: 'start' })
  d.add(c4, 5.2, -2, 'CH₃', { anchor: 'start' })
  // Đỉnh 5, 4, 3 lần lượt là ortho, meta, para phía trái.
  ;[5, 4, 3].forEach((v, i) => {
    const { id, ox, oy } = ring[v]!
    if (i === at) d.add(id, ox, oy, i === 2 ? sub.name : sub.left, { anchor: i === 2 ? 'start' : 'end', tone: 'var' })
    else d.marks.push({ x: ox * 0.82, y: oy * 0.82, text: POSITIONS[i]!.toLowerCase() })
  })
  return d
}
