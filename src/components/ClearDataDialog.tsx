import { useState } from 'react'
import { clearData, type ClearChoice } from '../lib/state'
import { update } from '../lib/store'
import { Dialog } from './Dialog'

const ITEMS: [keyof ClearChoice, string][] = [
  ['learned', 'Dấu “đã học” của các mục bài học'],
  ['results', 'Kết quả luyện tập, lượt đang luyện và lịch sử thi thử'],
  ['saved', 'Danh sách câu đã lưu'],
]

export function ClearDataDialog({ onClose }: { onClose: () => void }) {
  const [choice, setChoice] = useState<ClearChoice>({ learned: true, results: true, saved: true })
  return (
    <Dialog label="Xóa dữ liệu học tập" onClose={onClose}>
      <h2>Xóa dữ liệu học tập?</h2>
      <p>Chọn phần muốn xóa khỏi trình duyệt này. Không khôi phục lại được.</p>
      {ITEMS.map(([key, label]) => (
        <label key={key} className="check">
          <input type="checkbox" checked={choice[key]} onChange={(e) => setChoice({ ...choice, [key]: e.target.checked })} />
          {label}
        </label>
      ))}
      <div className="row end gap-top">
        <button type="button" className="btn" onClick={onClose}>
          Giữ lại
        </button>
        <button
          type="button"
          className="btn danger solid"
          disabled={!Object.values(choice).some(Boolean)}
          onClick={() => {
            update((s) => clearData(s, choice))
            onClose()
          }}
        >
          Xóa phần đã chọn
        </button>
      </div>
    </Dialog>
  )
}
