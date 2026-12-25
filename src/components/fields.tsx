import { useId, useState, type ReactNode } from 'react'
import { PART_GROUPS, PARTS } from '../config'
import { partLabel, topics } from '../lib/data'

export function TopicSelect({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>Chủ đề</label>
      <select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}>
        <option value="">Cả {topics.length} chủ đề</option>
        {topics.map((t) => (
          <option key={t.id} value={t.id}>
            {t.title}
          </option>
        ))}
      </select>
    </div>
  )
}

export function PartSelect({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>Phần đề</label>
      <select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}>
        <option value="">Tất cả các phần</option>
        {[...PART_GROUPS, ...PARTS].map((p) => (
          <option key={p.id} value={p.id}>
            {partLabel(p)}
          </option>
        ))}
      </select>
    </div>
  )
}

/** Cho gõ tự do, chỉ ép về khoảng hợp lệ khi rời ô; giá trị báo ra ngoài luôn hợp lệ. */
export function NumberField({ label, value, min, max, step = 1, onChange, hint }: { label: ReactNode; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; hint?: string }) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const clamp = (n: number) => Math.min(max, Math.max(min, n))
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        inputMode={step < 1 ? 'decimal' : 'numeric'}
        min={min}
        max={max}
        step={step}
        disabled={max < min}
        value={draft ?? String(clamp(value))}
        onChange={(e) => {
          setDraft(e.target.value)
          const n = step < 1 ? e.target.valueAsNumber : Math.floor(e.target.valueAsNumber)
          if (Number.isFinite(n)) onChange(clamp(n))
        }}
        onBlur={() => setDraft(null)}
      />
      {hint && <p className="small muted">{hint}</p>}
    </div>
  )
}

/** Ô số kèm thanh trượt, cùng một giá trị. */
export function Slider({ label, value, min = 0, max = 14, step = 0.1, onChange }: { label: string; value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void }) {
  return (
    <div className="slider">
      <NumberField label={label} value={value} min={min} max={max} step={step} onChange={onChange} />
      <input type="range" aria-label={`${label}, thanh trượt`} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  )
}

/** Hàng nút chọn một trong vài phương án. */
export function Switch<T extends string>({ label, options, value, onChange }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="switch" role="group" aria-label={label}>
      {options.map(([id, name]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
          {name}
        </button>
      ))}
    </div>
  )
}

export function SaveButton({ saved, onToggle }: { saved: boolean; onToggle: () => void }) {
  return (
    <button type="button" className={`btn${saved ? ' tint' : ''}`} aria-pressed={saved} onClick={onToggle}>
      {saved ? 'Đã lưu' : 'Lưu câu'}
    </button>
  )
}
