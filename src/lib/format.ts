export const formatNumber = (n: number, digits: number) =>
  n.toLocaleString('vi-VN', { minimumFractionDigits: digits, maximumFractionDigits: digits })

/** Làm tròn về bội số của `step`, tránh sai số dấu phẩy động như 7,300000000000001. */
export const roundTo = (n: number, step: number) => Number((Math.round(n / step) * step).toFixed(4))
/** Bỏ số 0 thừa: 5; 0,52; 0,085. */
export const formatShort = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 3 })

const pad = (n: number) => String(n).padStart(2, '0')

/** Đồng hồ đếm ngược: làm tròn lên để chỉ hiện 00:00 khi thật sự hết giờ. */
export function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(s / 3600)
  return (h ? `${h}:` : '') + `${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
}

export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  const m = Math.floor(s / 60)
  return m ? `${m} phút ${pad(s % 60)} giây` : `${s} giây`
}

export const formatDate = (ms: number) =>
  new Date(ms).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
