// Cần mạng: kiểm tra các liên kết nhãn thuốc trong sources còn mở được.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { APP } from './validate.mjs'

const { sources } = JSON.parse(readFileSync(join(APP, 'src/data/sar.json'), 'utf8'))
const plain = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
// Từ đủ riêng để nhận ra đúng trang: bỏ tên website và các từ chung.
const COMMON = new Set(['dailymed', 'injection', 'tablets', 'sodium', 'pharm', 'pharmacol', 'chemother', 'antimicrob', 'agents'])
const keywords = (title) => plain(title).match(/[a-z][a-z0-9-]{4,}/g)?.filter((w) => !COMMON.has(w)) ?? []

const check = async ([code, s]) => {
  try {
    // PubMed từ chối truy cập tự động: không gọi, chỉ nhắc tự mở bằng trình duyệt.
    if (new URL(s.url).hostname === 'pubmed.ncbi.nlm.nih.gov') return ['Cần tự mở', code, s.url, s.title]
    const res = await fetch(s.url, { signal: AbortSignal.timeout(30000) })
    const text = plain(await res.text())
    const found = keywords(s.title).some((w) => text.includes(w))
    // Một số trang trả về trang chống bot (vẫn là 2xx): không kết luận được, cần mở bằng trình duyệt.
    return [!res.ok ? 'LỖI' : found ? 'Mở được' : 'Cần tự mở', code, `HTTP ${res.status}`, s.title]
  } catch (e) {
    return ['LỖI', code, e.message, s.title]
  }
}
const results = await Promise.all(Object.entries(sources).filter(([, s]) => s.url).map(check))
for (const r of results) console.log(r.join('  '))
process.exit(results.some((r) => r[0] === 'LỖI') ? 1 : 0)
