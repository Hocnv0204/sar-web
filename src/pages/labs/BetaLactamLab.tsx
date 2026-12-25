import { useId, useMemo, useState } from 'react'
import { drawBetaLactam } from '../../components/betaLactamDrawing'
import { Switch } from '../../components/fields'
import { Molecule } from '../../components/Molecule'
import { Sources } from '../../components/Sources'
import { CORES, findDrug, type Build, type Core } from '../../lib/betaLactam'

export function BetaLactamLab({ initialCore }: { initialCore: Core }) {
  const id = useId()
  const [core, setCore] = useState<Core>(initialCore)
  const [builds, setBuilds] = useState<Record<Core, Build>>({ penam: CORES.penam.drugs[0]!.build, cephem: CORES.cephem.drugs[0]!.build })
  const { slots, drugs, reference, name } = CORES[core]
  const build = builds[core]
  const setBuild = (b: Build) => setBuilds({ ...builds, [core]: b })
  const drug = findDrug(core, build)
  const drawing = useMemo(() => drawBetaLactam(core, build), [core, build])
  const chosen = slots.map((s) => ({ ...s, group: s.groups.find((g) => g.id === build[s.slot])! }))

  return (
    <>
      <h1>Lắp ráp kháng sinh β-lactam</h1>
      <p className="muted">Vòng β-lactam luôn được giữ nguyên vì đó là phần gắn vào PBP. Bạn đổi các nhóm quanh nó.</p>
      <div className="cols gap-top">
        <section aria-label="Điều khiển" className="col-nav stack">
          <Switch label="Khung" options={[['penam', 'Khung penam'], ['cephem', 'Khung cephem']]} value={core} onChange={setCore} />
          {slots.map((s) => (
            <div className="field" key={`${core}-${s.slot}`}>
              <label htmlFor={`${id}-${s.slot}`}>{s.label}</label>
              <select id={`${id}-${s.slot}`} value={build[s.slot]} onChange={(e) => setBuild({ ...build, [s.slot]: e.target.value })}>
                {s.groups.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
            </div>
          ))}
          <div>
            <p className="strong">Hoặc lắp theo thuốc</p>
            <div className="picks auto" role="group" aria-label="Lắp theo thuốc">
              {drugs.map((d) => (
                <button key={d.name} type="button" className="btn" aria-pressed={d === drug} onClick={() => setBuild(d.build)}>
                  {d.name}
                </button>
              ))}
            </div>
          </div>
        </section>
        <section aria-label="Kết quả" className="col-main stack">
          <div role="status">
            <h2 data-testid="ten-thuoc">{drug ? drug.name : 'Không trùng thuốc nào trong danh sách'}</h2>
            <p>{drug ? (drug.note ?? 'Công thức đang lắp trùng với thuốc này.') : 'Nhận xét bên dưới đúng cho từng nhóm riêng lẻ, không bảo đảm đúng cho cả phân tử vừa lắp.'}</p>
          </div>
          <Molecule drawing={drawing} label={`Khung ${name.toLowerCase()} mang ${chosen.map((s) => `${s.label}: ${s.group.name}`).join('; ')}`} />
          {drug && <Sources refs={drug.refs} label="Công thức theo" />}
          <h3>Tác động của từng nhóm, so với {reference}</h3>
          <ul className="effects">
            {chosen.map(({ slot, label, group }) => (
              <li key={slot}>
                <p className="small muted">{label}</p>
                <p className="strong">{group.name}</p>
                {group.up && (
                  <p className="tags">
                    {group.up.map((t) => <span key={t}>↑ {t}</span>)}
                  </p>
                )}
                <p>{group.text}</p>
                <Sources refs={group.refs} />
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className="card pink gap-top">
        <h2>Đọc mũi tên cho đúng</h2>
        <p className="prose">Bài giảng chỉ cho biết tăng hay giảm, không cho con số. Mức kháng enzym còn tùy loại β-lactamase và phổ tùy từng chủng, nên không dùng phần này để chọn thuốc điều trị.</p>
        <Sources refs={['G23', 'G46', 'G72', 'G83']} />
      </section>
    </>
  )
}
