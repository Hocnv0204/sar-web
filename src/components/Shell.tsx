import { useEffect, useState, type ReactNode } from 'react'
import { useSaveFailed } from '../lib/store'
import { ClearDataDialog } from './ClearDataDialog'

const NAV = [
  ['', 'Tổng quan'],
  ['hoc', 'Bài học'],
  ['luyen-tap', 'Luyện tập'],
  ['thi-thu', 'Thi thử'],
  ['tra-cuu', 'Tra cứu'],
  ['thi-nghiem', 'Thí nghiệm'],
] as const

const ALIAS: Record<string, string> = { cau: 'luyen-tap', 'ket-qua': 'thi-thu', 'cong-cu-ph': 'thi-nghiem' }

export function Shell({ page, locked, children }: { page: string; locked: boolean; children: ReactNode }) {
  const saveFailed = useSaveFailed()
  const [clearing, setClearing] = useState(false)
  const current = ALIAS[page] ?? page
  const name = locked ? 'Đang thi' : (NAV.find(([p]) => p === current)?.[1] ?? 'Tổng quan')

  useEffect(() => {
    document.title = `${name} · Ôn tập SAR`
  }, [name])

  return (
    <>
      <a className="skip" href="#noi-dung" onClick={(e) => { e.preventDefault(); document.getElementById('noi-dung')?.focus() }}>
        Tới nội dung chính
      </a>
      <header className="top">
        <div className="wrap top-row">
          <a className="brand" href="#/">
            <svg width="26" height="28" viewBox="0 0 26 28" aria-hidden="true">
              <path d="M13 2 23.4 8v12L13 26 2.6 20V8Z" fill="none" stroke="#2b2f77" strokeWidth="2.6" strokeLinejoin="round" />
              <path d="m13 7.4 5.7 3.3m0 6.6L13 20.6m-5.7-3.3v-6.6" stroke="#b8234f" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
            Ôn tập SAR
          </a>
          {!locked && (
            <nav aria-label="Chính" className="nav">
              {NAV.map(([p, label]) => (
                <a key={p} href={`#/${p}`} aria-current={current === p ? 'page' : undefined}>
                  <span>{label}</span>
                </a>
              ))}
            </nav>
          )}
        </div>
      </header>
      {saveFailed && (
        <p role="alert" className="banner">
          Trình duyệt không cho lưu dữ liệu. Tiến độ sẽ mất khi đóng trang; hãy tắt chế độ ẩn danh hoặc giải phóng bộ nhớ.
        </p>
      )}
      <main id="noi-dung" tabIndex={-1}>
        {children}
      </main>
      {!locked && (
        <footer className="foot">
          <div className="wrap foot-row">
            <span>Tiến độ chỉ lưu trên trình duyệt này. Công cụ tự học, không dùng cho thi bảo mật.</span>
            <button type="button" className="btn text danger" onClick={() => setClearing(true)}>
              Xóa dữ liệu học tập
            </button>
          </div>
        </footer>
      )}
      {clearing && <ClearDataDialog onClose={() => setClearing(false)} />}
    </>
  )
}
