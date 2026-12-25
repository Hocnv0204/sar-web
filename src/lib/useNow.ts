import { useEffect, useState } from 'react'

/** Giờ hiện tại, cập nhật mỗi 250 ms khi active. Thời gian còn lại luôn tính từ mốc hết hạn, không đếm lùi. */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const tick = () => setNow(Date.now())
    tick()
    const timer = setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [active])
  return now
}
