// Kiểm tra dữ liệu học tập. Dùng trong `npm run sync`, hoặc chạy riêng: npm run check:data
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const APP = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const isJpeg = (file) => {
  const b = readFileSync(file)
  return b.length > 4 && b[0] === 0xff && b[1] === 0xd8 && b.includes(Buffer.from([0xff, 0xd9]))
}

/** Trả về danh sách lỗi; rỗng nghĩa là dữ liệu dùng được. */
export function validate(data, slidesDir) {
  const errors = []
  const bad = (msg) => errors.push(msg)
  const topicIds = new Set()
  const checked = new Set()

  const checkRef = (ref, where) => {
    if (checked.has(ref)) return
    checked.add(ref)
    const source = data.sources[ref]
    if (source) {
      if (!/^https:\/\//.test(source.url ?? '')) bad(`${where}: nguồn ${ref} thiếu url https`)
      return
    }
    const m = /^([A-Z]+)(\d+)$/.exec(ref)
    if (!m || !data.sources[m[1]] || data.sources[m[1]].url) return bad(`${where}: nguồn ${ref} không có trong sources`)
    const count = data.sources[m[1]].count
    if (count && (+m[2] < 1 || +m[2] > count)) bad(`${where}: ${ref} vượt quá ${count} slide`)
    const file = join(slidesDir, `${ref}.jpg`)
    if (!existsSync(file)) bad(`${where}: thiếu ảnh slides/${ref}.jpg`)
    else if (!isJpeg(file)) bad(`${where}: slides/${ref}.jpg không phải ảnh JPEG hợp lệ`)
  }

  for (const t of data.topics) {
    if (topicIds.has(t.id)) bad(`Chủ đề ${t.id}: trùng id`)
    topicIds.add(t.id)
    for (const s of t.sections) {
      const where = `Chủ đề ${t.id}, mục "${s.heading}"`
      if (!s.heading || !s.text) bad(`${where}: thiếu heading hoặc text`)
      if (Array.isArray(s.visual) && s.visual.some((r) => r.length !== s.visual[0].length)) bad(`${where}: các dòng bảng không cùng số cột`)
      s.refs.forEach((r) => checkRef(r, where))
      if (s.image) checkRef(s.image, where)
    }
  }

  const ids = new Set()
  for (const q of data.questions) {
    const where = `Câu ${q.id}`
    if (!Number.isInteger(q.id) || q.id < 1) bad(`${where}: id phải là số nguyên dương`)
    if (ids.has(q.id)) bad(`${where}: trùng id`)
    ids.add(q.id)
    if (!topicIds.has(q.topic)) bad(`${where}: chủ đề ${q.topic} không tồn tại`)
    for (const k of ['original', 'answer', 'stem']) if (!q[k]) bad(`${where}: thiếu ${k}`)
    if (!q.refs?.length) bad(`${where}: chưa có nguồn`)
    q.refs?.forEach((r) => checkRef(r, where))
    if (q.type === 'single') {
      if (q.options?.length !== 4) bad(`${where}: cần đúng 4 phương án`)
      else if (new Set(q.options).size !== 4) bad(`${where}: có phương án trùng nhau`)
      if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex >= (q.options?.length ?? 0)) bad(`${where}: correctIndex không hợp lệ`)
    }
  }
  return errors
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const data = JSON.parse(readFileSync(join(APP, 'src/data/sar.json'), 'utf8'))
  const errors = validate(data, join(APP, 'public/slides'))
  if (errors.length) {
    console.error(errors.join('\n'))
    process.exit(1)
  }
  console.log(`Dữ liệu hợp lệ: ${data.topics.length} chủ đề, ${data.questions.length} câu hỏi.`)
}
