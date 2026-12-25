// Chép dữ liệu nguồn từ ../Ban-giao và ../Tai-lieu vào dự án. Không bao giờ ghi vào hai thư mục nguồn.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { APP, validate } from './validate.mjs'

const root = resolve(APP, process.env.SAR_SOURCE ?? '..')
const src = { json: join(root, 'Ban-giao/sar.json'), slides: join(root, 'Ban-giao/slides'), docs: join(root, 'Tai-lieu') }
const out = { data: join(APP, 'src/data'), slides: join(APP, 'public/slides'), docs: join(APP, 'public/tai-lieu') }

if (!existsSync(src.json)) {
  if (existsSync(join(out.data, 'sar.json'))) {
    console.log('Không thấy Ban-giao/sar.json, dùng bản sao đã đồng bộ trước đó.')
    process.exit(0)
  }
  console.error(`Không tìm thấy ${src.json}. Đặt sar-web/ cạnh thư mục Ban-giao/ hoặc đặt biến SAR_SOURCE.`)
  process.exit(1)
}

const data = JSON.parse(readFileSync(src.json, 'utf8'))
const errors = validate(data, src.slides)
if (errors.length) {
  console.error(`Dữ liệu nguồn có ${errors.length} lỗi:\n- ${errors.join('\n- ')}`)
  process.exit(1)
}

/** Chép các file được chọn, bỏ qua file không đổi, xóa bản sao không còn ở nguồn. */
function mirror(from, to, wanted) {
  mkdirSync(to, { recursive: true })
  const names = existsSync(from) ? readdirSync(from).filter(wanted).sort() : []
  for (const n of readdirSync(to)) if (!names.includes(n)) rmSync(join(to, n))
  for (const n of names) {
    const a = statSync(join(from, n))
    const b = existsSync(join(to, n)) ? statSync(join(to, n)) : null
    if (!b || b.size !== a.size || b.mtimeMs < a.mtimeMs) copyFileSync(join(from, n), join(to, n))
  }
  return names
}

mkdirSync(out.data, { recursive: true })
copyFileSync(src.json, join(out.data, 'sar.json'))
const slides = mirror(src.slides, out.slides, (n) => {
  const deck = /^([A-Z]+)\d+\.jpg$/.exec(n)?.[1]
  return !!deck && !!data.sources[deck] && !data.sources[deck].url // chỉ lấy slide của nguồn đã khai báo
})
const docs = mirror(src.docs, out.docs, (n) => /^[^~.].*\.(docx|pdf)$/i.test(n))
writeFileSync(join(out.data, 'docs.json'), JSON.stringify(docs, null, 2) + '\n')
console.log(`Đã đồng bộ ${data.topics.length} chủ đề, ${data.questions.length} câu, ${slides.length} ảnh slide, ${docs.length} tài liệu tải về.`)
