import { LABS } from '../config'
import { PhTool } from './PhTool'
import { BetaLactamLab } from './labs/BetaLactamLab'
import { HalfLifeLab } from './labs/HalfLifeLab'
import { PartitionLab } from './labs/PartitionLab'
import { StepsLab } from './labs/StepsLab'
import { SubstituentLab } from './labs/SubstituentLab'

export function Labs({ id, query }: { id: string; query: URLSearchParams }) {
  const core = query.get('khung') === 'cephem' ? 'cephem' : 'penam'
  const body = {
    'ion-hoa': <PhTool />,
    'nac-pka': <StepsLab />,
    'binh-chiet': <PartitionLab />,
    'nhom-the': <SubstituentLab />,
    'thoi-gian': <HalfLifeLab />,
    'beta-lactam': <BetaLactamLab key={core} initialCore={core} />,
  }[id]
  const at = LABS.findIndex((l) => l.id === id)
  const next = LABS[at + 1]
  if (!body)
    return (
      <div className="wrap pad reading">
        <h1>Thí nghiệm minh họa</h1>
        <p className="muted">Số liệu lấy từ slide bài giảng. Mỗi thí nghiệm ghi rõ nguồn và giả định của mô hình.</p>
        <ul className="lab-list">
          {LABS.map((l) => (
            <li key={l.id}>
              <a href={`#/thi-nghiem/${l.id}`}>
                <strong>{l.title}</strong>
                <span>{l.blurb}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    )
  return (
    <div className="wrap pad">
      {body}
      <div className="pager gap-top">
        <a className="inline-link" href="#/thi-nghiem">
          Tất cả thí nghiệm
        </a>
        {next && (
          <a className="inline-link" href={`#/thi-nghiem/${next.id}`}>
            Tiếp: {next.title}
          </a>
        )}
      </div>
    </div>
  )
}
