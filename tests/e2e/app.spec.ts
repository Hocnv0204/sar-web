import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { LABS } from '../../src/config'
import docs from '../../src/data/docs.json' with { type: 'json' }
import sar from '../../src/data/sar.json' with { type: 'json' }

const KEY = 'sar-web:v1'
const byStem = new Map(sar.questions.map((q) => [q.stem, q]))
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), KEY)
const option = (page: Page, text: string) => page.locator('.option').filter({ has: page.locator('span', { hasText: new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }) })

async function current(page: Page) {
  const q = byStem.get((await page.locator('.stem').innerText()).trim())
  expect(q, 'câu đang hiện phải có trong dữ liệu').toBeTruthy()
  return q!
}
async function answer(page: Page, right: boolean) {
  const q = await current(page)
  await option(page, q.options[right ? q.correctIndex : (q.correctIndex + 1) % 4]!).click()
  return q
}
async function startExam(page: Page, count: number, minutes = 30, topic?: string) {
  await page.goto('/#/thi-thu')
  if (topic) await page.getByLabel('Chủ đề').selectOption({ label: topic })
  await page.getByLabel(/^Số câu/).fill(String(count))
  await page.getByLabel('Thời lượng (phút)').fill(String(minutes))
  await page.getByRole('button', { name: /^Bắt đầu,/ }).click()
  await expect(page.getByRole('timer')).toBeVisible()
}
async function noOverflow(page: Page) {
  const w = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth])
  expect(w[0]).toBeLessThanOrEqual(w[1]!)
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => { throw e })
})

for (const p of ['/', ...sar.topics.map((t) => `/hoc/${t.id}`), '/luyen-tap', '/cau/73', '/thi-thu', '/tra-cuu?cau=88', '/cong-cu-ph', '/thi-nghiem', ...LABS.map((l) => `/thi-nghiem/${l.id}`), '/thi-nghiem/beta-lactam?khung=cephem', '/ket-qua/khong-co'])
  test(`trang ${p}: không tràn ngang, đạt tương phản và quy tắc truy cập`, async ({ page }) => {
    await page.goto(`/#${p}`)
    await expect(page.locator('h1').first()).toBeVisible()
    await noOverflow(page)
    // Danh sách tra cứu lặp cùng một mẫu cho hàng trăm câu: chỉ quét câu đang mở và phần đầu trang.
    const axe = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    if (p.startsWith('/tra-cuu')) axe.exclude('.entry:not(#cau-88)')
    expect((await axe.analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.html}`)).toEqual([])
  })

test('học: đánh dấu, học tiếp, giữ sau khi tải lại', async ({ page }) => {
  await page.goto('/#/hoc/4')
  await page.getByRole('button', { name: 'Đánh dấu đã học' }).first().click()
  await expect(page.getByText('1/4 mục đã học')).toBeVisible()
  await page.reload()
  await expect(page.getByText('1/4 mục đã học')).toBeVisible()
  await page.goto('/#/')
  await expect(page.locator('.hero h1')).toHaveText('Đọc hai khung cấu trúc')
  await page.getByRole('link', { name: 'Học tiếp' }).click()
  await expect(page.getByRole('heading', { name: 'Đọc hai khung cấu trúc' })).toBeInViewport()
})

test('slide: chỉ nạp khi mở, phóng to, Esc trả tiêu điểm', async ({ page }) => {
  const slides: string[] = []
  page.on('request', (r) => r.url().includes('/slides/') && slides.push(r.url()))
  await page.goto('/#/hoc/4')
  await expect(page.locator('h1')).toBeVisible()
  expect(slides).toEqual([])
  const chip = page.getByRole('button', { name: /^Mở slide B88/ })
  await chip.focus()
  await page.keyboard.press('Enter')
  const img = page.locator('.stage img')
  await expect(img).toBeVisible()
  const before = (await img.boundingBox())!.width
  await page.keyboard.press('+')
  await page.keyboard.press('+')
  await expect(page.locator('.zoom')).toHaveText('200%')
  expect((await img.boundingBox())!.width / before).toBeCloseTo(2, 1)
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog')).toHaveCount(0)
  await expect(chip).toBeFocused()
  expect(slides.every((u) => u.endsWith('/B88.jpg'))).toBe(true)
})

test('ảnh minh họa hiển thị được trong bài', async ({ page }) => {
  for (const [topic, code] of [[0, 'A26'], [1, 'A68'], [5, 'B96'], [6, 'G83'], [7, 'G46'], [8, 'H18'], [9, 'H33']] as const) {
    await page.goto(`/#/hoc/${topic}`)
    const img = page.locator(`img[src$="${code}.jpg"]`)
    await img.scrollIntoViewIfNeeded()
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
  }
})

test('mọi ảnh được dẫn nguồn đều giải mã được trong trình duyệt', async ({ page }) => {
  await page.goto('/')
  const codes = [...new Set([...sar.questions.flatMap((q) => q.refs), ...sar.topics.flatMap((t) => t.sections.flatMap((s) => s.refs))])].filter((r) => !(sar.sources as Record<string, { url?: string }>)[r]?.url)
  const broken = await page.evaluate(
    async (list) => (await Promise.all(list.map(async (c) => { const i = new Image(); i.src = `./slides/${c}.jpg`; try { await i.decode(); return i.naturalWidth > 100 ? '' : c } catch { return c } }))).filter(Boolean),
    codes,
  )
  expect(codes.length).toBeGreaterThan(90)
  expect(broken).toEqual([])
})

test('luyện tập: không lộ đáp án trước, phản hồi sau, làm lại câu sai', async ({ page }) => {
  await page.goto('/#/luyen-tap')
  await page.getByLabel('Chủ đề').selectOption({ label: 'Nhóm thế và đồng phân lập thể' })
  await page.getByLabel(/^Số câu/).fill('99')
  await page.getByRole('button', { name: 'Bắt đầu lượt mới, 3 câu' }).click()
  await expect(page.getByText('Câu 1 trên 3')).toBeVisible()
  const q = await current(page)
  await expect(page.locator('.explain, .sources')).toHaveCount(0)
  await expect(page.getByText(q.answer)).toHaveCount(0)

  await answer(page, false)
  await expect(page.getByRole('heading', { name: /^Chưa đúng/ })).toBeVisible()
  await expect(page.locator('.option.ok span').first()).toHaveText(q.options[q.correctIndex]!)
  await expect(page.locator('.explain')).toContainText(q.answer)
  await expect(page.locator('.sources')).toBeVisible()

  // Tải lại vẫn ở câu này
  await page.reload()
  await expect(page.locator('.stem')).toHaveText(q.stem)
  await expect(page.getByRole('heading', { name: /^Chưa đúng/ })).toBeVisible()

  await page.getByRole('button', { name: 'Câu tiếp theo' }).click()
  await answer(page, true)
  await expect(page.getByRole('heading', { name: 'Đúng rồi' })).toBeVisible()
  await page.getByRole('button', { name: 'Câu tiếp theo' }).click()
  await answer(page, true)
  await page.getByRole('button', { name: 'Xem tổng kết' }).click()
  await expect(page.locator('.big')).toContainText('2 / 3 câu đúng')

  await page.goto('/#/')
  await page.getByRole('button', { name: 'Làm lại 1 câu sai' }).click()
  await expect(page.locator('.stem')).toHaveText(q.stem)
  await answer(page, true)
  expect((await stored(page)).stats[q.id]).toMatchObject({ wrong: 1, correct: 1, last: 'correct' })
  await page.goto('/#/')
  await expect(page.getByRole('button', { name: /Làm lại \d+ câu sai/ })).toHaveCount(0)
})

test('thi thử: tải lại giữ bài, khóa lời giải, cảnh báo bỏ trống, kết quả đúng', async ({ page }) => {
  await startExam(page, 5)
  await answer(page, true)
  await page.getByRole('button', { name: 'Đánh dấu xem lại' }).click()
  await page.getByRole('button', { name: 'Câu sau' }).click()
  await answer(page, true)
  await answer(page, false) // đổi lựa chọn
  await page.getByRole('button', { name: 'Câu sau' }).click()
  await answer(page, true)
  await expect(page.locator('.explain, .sources, .option.ok, .option.bad')).toHaveCount(0)
  await noOverflow(page)

  const before = await stored(page)
  const shown = await page.locator('.option span').allInnerTexts()
  await page.reload()
  await expect(page.getByText('Câu 3 trên 5')).toBeVisible()
  expect(await page.locator('.option span').allInnerTexts()).toEqual(shown)
  expect((await stored(page)).exam).toEqual(before.exam)
  await expect(page.getByRole('button', { name: 'Câu 1, đã làm, cần xem lại' })).toBeVisible()

  for (const p of ['tra-cuu', 'hoc/1', 'luyen-tap', 'cau/73', '']) {
    await page.goto(`/#/${p}`)
    await expect(page.getByRole('heading', { name: 'Bạn đang làm bài thi' })).toBeVisible()
  }
  await page.getByRole('link', { name: 'Quay lại bài thi' }).click()

  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(axe.violations.map((v) => `${v.id} ${v.nodes[0]?.html}`)).toEqual([])

  await page.locator('.exam-bar').getByRole('button', { name: 'Nộp bài' }).click()
  await expect(page.getByRole('heading', { name: 'Còn 2 câu bỏ trống' })).toBeVisible()
  await page.getByRole('button', { name: 'Làm câu bỏ trống' }).click()
  await expect(page.getByText('Câu 4 trên 5')).toBeVisible()
  await page.locator('.exam-bar').getByRole('button', { name: 'Nộp bài' }).click()
  await page.getByRole('button', { name: 'Nộp bài ngay' }).click()

  await expect(page.locator('.score')).toHaveText('4,0 / 10')
  await expect(page.locator('.figures dd').first()).toHaveText('2')
  await expect(page.locator('.review')).toHaveCount(5)
  await noOverflow(page)
  const axe2 = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(axe2.violations.map((v) => `${v.id} ${v.nodes[0]?.html}`)).toEqual([])
  await page.getByRole('button', { name: 'Bỏ trống 2' }).click()
  await expect(page.locator('.review')).toHaveCount(2)
  await page.getByRole('button', { name: 'Luyện 1 câu sai' }).click()
  await expect(page.getByText('Câu 1 trên 1')).toBeVisible()
  const s = await stored(page)
  expect(s.exam).toBeNull()
  expect(s.history).toHaveLength(1)
})

test('hết giờ khi đang mở: tự nộp một lần', async ({ page }) => {
  await page.clock.install()
  await startExam(page, 3, 1)
  await answer(page, true)
  await page.clock.runFor(50_000)
  await expect(page.locator('.clock.low')).toBeVisible()
  await page.clock.runFor(15_000)
  await expect(page.getByText('Hết giờ, bài đã tự nộp.')).toBeVisible()
  await expect(page.locator('.score')).toHaveText('3,3 / 10')
  await page.clock.runFor(30_000)
  const s = await stored(page)
  expect(s.history).toHaveLength(1)
  expect(s.history[0].finishedAt - s.history[0].startedAt).toBe(60_000)
})

test('hết giờ khi đã đóng trang: mở lại thì nộp với mốc hết hạn', async ({ page }) => {
  await startExam(page, 3, 5)
  await answer(page, false)
  await page.evaluate((k) => {
    const s = JSON.parse(localStorage.getItem(k)!)
    s.exam.startedAt -= 3_600_000
    s.exam.deadline -= 3_600_000
    localStorage.setItem(k, JSON.stringify(s))
  }, KEY)
  await page.goto('/#/tra-cuu')
  await page.reload()
  await expect(page.getByText('Hết giờ, bài đã tự nộp.')).toBeVisible()
  await page.reload()
  const s = await stored(page)
  expect(s.history).toHaveLength(1)
  expect(s.history[0].finishedAt - s.history[0].startedAt).toBe(300_000)
})

test('thi chủ đề ít câu không vượt số câu có sẵn', async ({ page }) => {
  await startExam(page, 50, 10, 'Nhóm thế và đồng phân lập thể')
  await expect(page.getByText('Câu 1 trên 3')).toBeVisible()
})

test('chủ đề một câu và trọn bộ 93 câu β-lactam', async ({ page }) => {
  await page.goto('/#/thi-thu')
  await page.getByLabel('Phần đề').selectOption({ label: 'Trọn đề β-lactam, câu C01–P50' })
  await page.getByLabel(/^Số câu/).fill('999')
  await expect(page.getByRole('button', { name: /^Bắt đầu, 93 câu/ })).toBeVisible()
  const topic = sar.topics.find((t) => sar.questions.filter((q) => q.topic === t.id).length === 1)
  test.skip(!topic, 'không còn chủ đề nào chỉ có một câu')
  await page.getByLabel('Phần đề').selectOption({ label: 'Tất cả các phần' })
  await page.getByLabel('Chủ đề').selectOption({ label: topic!.title })
  await page.getByRole('button', { name: /^Bắt đầu, 1 câu/ }).click()
  await expect(page.getByText('Câu 1 trên 1')).toBeVisible()
  await answer(page, true)
  await page.locator('.exam-bar').getByRole('button', { name: 'Nộp bài' }).click()
  await page.getByRole('button', { name: 'Nộp bài ngay' }).click()
  await expect(page.locator('.score')).toHaveText('10,0 / 10')
})

test('bàn phím: chọn đáp án bằng phím, sang câu bằng mũi tên', async ({ page }) => {
  await startExam(page, 3)
  await page.keyboard.press('b')
  await expect(page.locator('.option').nth(1)).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('3')
  await expect(page.locator('.option').nth(2)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.option[aria-pressed=true]')).toHaveCount(1)
  await page.keyboard.press('ArrowRight')
  await expect(page.getByText('Câu 2 trên 3')).toBeVisible()
  await expect(page.locator('.stem')).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('.option').first()).toHaveAttribute('aria-pressed', 'true')
})

test('tra cứu: không dấu, số câu, lưu câu, sang câu ABCD', async ({ page }) => {
  await page.goto('/#/tra-cuu')
  const box = page.getByLabel(/^Số câu hoặc từ khóa/)
  await box.fill('ion hoa')
  const n = await page.locator('.entry').count()
  expect(n).toBeGreaterThan(0)
  await box.fill('ion hóa')
  await expect(page.locator('.entry')).toHaveCount(n)
  await box.fill('88')
  await expect(page.locator('.entry')).toHaveCount(1)
  await page.getByRole('button', { name: 'Mở lời giải câu 88' }).click()
  const link = page.locator('.entry .chip.link').first()
  await expect(link).toHaveAttribute('href', /^https:\/\/dailymed/)
  await expect(link).toContainText('TENORMIN')
  await expect(link).toContainText('Clinical Pharmacology')
  await page.getByRole('button', { name: 'Lưu câu' }).click()
  await page.getByRole('link', { name: 'Làm câu ABCD số 88' }).click()
  await expect(page.getByRole('button', { name: 'Đã lưu' })).toBeVisible()
  await answer(page, true)
  await page.getByRole('link', { name: 'Xem câu tự luận số 88' }).click()
  await expect(page.locator('#cau-88')).toBeInViewport()
  await expect(page.locator('#cau-88 .explain')).toBeVisible()
})

test('công cụ pH: số liệu câu 73–75 và pH = pKa', async ({ page }) => {
  await page.goto('/#/cong-cu-ph')
  const ion = page.getByTestId('ion')
  for (const [name, v] of [['Câu 73', '99,01%'], ['Câu 74', '99,01%'], ['Câu 75', '0,99%'], ['pH = pKa', '50,00%']] as const) {
    await page.getByRole('button', { name }).click()
    await expect(ion).toHaveText(v)
  }
  await page.getByRole('slider', { name: /^pH môi trường/ }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(ion).not.toHaveText('50,00%')
})

const lab = async (page: Page, id: string) => {
  await page.goto(`/#/thi-nghiem/${id}`)
  await expect(page.locator('h1')).toBeVisible()
}

test('thí nghiệm: mở từ thanh chính, từ bài học và tự khóa khi đang thi', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Chính' }).getByRole('link', { name: 'Thí nghiệm' }).click()
  await expect(page.locator('.lab-list a')).toHaveCount(LABS.length)
  await page.goto('/#/hoc/6')
  await page.getByRole('link', { name: 'Làm thí nghiệm: Lắp ráp kháng sinh β-lactam' }).click()
  await expect(page.getByTestId('ten-thuoc')).toHaveText('Cephalothin')
  await startExam(page, 5)
  await page.goto('/#/thi-nghiem/nhom-the')
  await expect(page.locator('.bars')).toHaveCount(0)
})

test('bình chiết: logD theo pH, pKa và loại chất', async ({ page }) => {
  await lab(page, 'binh-chiet')
  const d = page.getByTestId('logd')
  await page.getByRole('button', { name: 'pH = pKa' }).click()
  await expect(d).toHaveText('2,70') // 3 − log₁₀2
  await expect(page.locator('circle.mol-dot')).toHaveCount(40)
  await page.getByRole('slider', { name: /^pH lớp nước/ }).focus()
  await page.keyboard.press('ArrowLeft')
  await expect(d).toHaveText('2,65')
  await page.getByRole('button', { name: 'Không ion hóa' }).click()
  await expect(d).toHaveText('3,00')
})

test('nhóm thế: đổi nhóm và vị trí', async ({ page }) => {
  await lab(page, 'nhom-the')
  await page.getByRole('button', { name: 'NHCOCH₃' }).click()
  await page.getByRole('button', { name: 'Para' }).click()
  await expect(page.getByRole('heading', { name: 'NHCOCH₃ ở para: hoạt lực 0,36' })).toBeVisible()
  await expect(page.getByText('Thứ tự đảo ngược')).toBeVisible()
})

test('thời gian: esmolol 9 phút còn 50%, bấm trên đồ thị đổi thời điểm', async ({ page }) => {
  await lab(page, 'thoi-gian')
  const left = page.getByTestId('con-lai')
  await expect(left).toHaveText('59–71%')
  await page.getByLabel('Thuốc chẹn beta').selectOption('Esmolol')
  const slider = page.getByRole('slider', { name: 'Thời điểm' })
  await slider.fill('9')
  await expect(left).toHaveText('50%')
  const svg = page.locator('.curve svg')
  const box = (await svg.boundingBox())!
  await svg.click({ position: { x: box.width - 14, y: 100 } })
  await expect(slider).toHaveValue('60')
})

test('nấc pKa: điện tích T4 và H₃PO₄', async ({ page }) => {
  await lab(page, 'nac-pka')
  const charge = page.getByTestId('dien-tich')
  const pH = page.getByRole('spinbutton', { name: 'pH môi trường' })
  for (const [v, c] of [['2', '+1'], ['6', '0'], ['9', '−1'], ['12', '−2']] as const) {
    await pH.fill(v)
    await expect(charge).toHaveText(c)
  }
  await page.getByRole('button', { name: 'H₃PO₄' }).click()
  await page.getByRole('button', { name: /^Huyết tương/ }).click()
  await expect(page.getByTestId('dang')).toHaveText('HPO₄²⁻')
})

test('lắp β-lactam: đổi nhóm ra đúng thuốc, tổ hợp lạ thì nói rõ', async ({ page }) => {
  await lab(page, 'beta-lactam')
  const name = page.getByTestId('ten-thuoc')
  await page.getByRole('combobox', { name: 'Mạch acyl ở C-6' }).selectOption({ label: 'α-Carboxy-3-thienylmethyl' })
  await expect(name).toHaveText('Ticarcillin')
  await page.getByRole('combobox', { name: 'Vị trí 6α' }).selectOption({ label: 'OCH₃' })
  await expect(name).toHaveText('Temocillin')
  await page.getByRole('combobox', { name: 'Mạch acyl ở C-6' }).selectOption({ label: 'Benzyl' })
  await expect(name).toHaveText('Không trùng thuốc nào trong danh sách')
  await page.getByRole('button', { name: 'Khung cephem' }).click()
  await page.getByRole('button', { name: 'Cefepim' }).click()
  await expect(page.getByRole('combobox', { name: 'Nhóm thế ở C-3' })).toHaveValue('pyrrolidinium')
  await noOverflow(page)
})

test('xóa dữ liệu chỉ sau khi xác nhận', async ({ page }) => {
  await page.goto('/#/hoc/0')
  await page.getByRole('button', { name: 'Đánh dấu đã học' }).first().click()
  await page.getByRole('button', { name: 'Xóa dữ liệu học tập' }).click()
  await page.getByRole('button', { name: 'Giữ lại' }).click()
  await expect(page.getByText('1/4 mục đã học')).toBeVisible()
  await page.getByRole('button', { name: 'Xóa dữ liệu học tập' }).click()
  await page.getByRole('button', { name: 'Xóa phần đã chọn' }).click()
  await expect(page.getByText('0/4 mục đã học')).toBeVisible()
})

test('tải Word, PDF và không gọi ra máy chủ ngoài', async ({ page }) => {
  const outside: string[] = []
  page.on('request', (r) => !r.url().startsWith('http://127.0.0.1') && !r.url().startsWith('data:') && outside.push(r.url()))
  await page.goto('/')
  const links = page.locator('.docs a')
  await expect(links).toHaveCount(docs.length)
  for (const f of ['01-Loi-giai-121-cau.docx', '04-Beta-lactam-Loi-giai-93-cau.pdf', '05-Beta-lactam-Tom-tat.pdf', '06-Beta-lactam-ABCD.pdf']) {
    const [d] = await Promise.all([page.waitForEvent('download'), page.locator(`.docs a[href$="${f}"]`).click()])
    expect(d.suggestedFilename()).toBe(f)
    expect(readFileSync(await d.path()).equals(readFileSync(`../Tai-lieu/${f}`)), f).toBe(true)
  }
  await page.goto('/#/hoc/1')
  await expect(page.locator('h1')).toBeVisible()
  expect(outside).toEqual([])
})
