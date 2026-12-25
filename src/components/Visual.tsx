import type { Visual as VisualData } from '../lib/types'

export function Visual({ data, label }: { data: VisualData; label: string }) {
  if (typeof data === 'string') {
    const steps = data.split(/\s*→\s*/)
    if (steps.length < 2) return <p className="formula">{data}</p>
    return (
      <ol className="flow" aria-label={`Sơ đồ: ${label}`}>
        {steps.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ol>
    )
  }
  const [head = [], ...rows] = data
  return (
    <div className="scroll" tabIndex={0} role="region" aria-label={`Bảng: ${label}`}>
      <table>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
