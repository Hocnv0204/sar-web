export interface Part {
  id: number
  name: string
  from: number
  to: number
}

/** Những gì sar.json không có sẵn. Bổ sung phần mới của đề gốc thì thêm một dòng vào PARTS. */
export const PARTS: Part[] = [
  { id: 1, name: 'SAR đại cương', from: 1, to: 76 },
  { id: 2, name: 'SAR chẹn beta', from: 77, to: 121 },
  { id: 3, name: 'Cephalosporin', from: 122, to: 164 },
  { id: 4, name: 'Penicillin', from: 165, to: 214 },
]

/** Lựa chọn gộp trong bộ lọc phần đề: trọn từng bộ đề. */
export const PART_GROUPS: Part[] = [
  { id: 101, name: 'Trọn đề SAR', from: 1, to: 121 },
  { id: 102, name: 'Trọn đề β-lactam', from: 122, to: 214 },
]

/** Slide luôn hiển thị ngay trong bài học, ngoài các hình khai báo ở trường `image` của mục. */
export const FEATURED_SLIDES = ['A26', 'A68', 'B96']

export const SLIDE_CAPTIONS: Record<string, string> = {
  A26: 'Pharmacophore của morphin',
  A68: 'Các giá trị pKa của H₃PO₄ và T4',
  B96: 'Cấu trúc nadolol',
  G83: 'Tóm tắt SAR của cephalosporin',
  G46: 'Tóm tắt SAR của penicillin',
  H18: 'Monobactam, so sánh ceftazidim và aztreonam',
  H33: 'Các công thức dùng trong bài tập',
}

export const PH_TOOL_REFS = ['A76', 'A77', 'A85']
export const PH_TICKS = [0, 2, 4, 6, 8, 10, 12, 14]

export interface Lab {
  id: string
  title: string
  /** Người học làm gì và thấy gì. */
  blurb: string
  /** Mục bài học dẫn đủ các slide trong `refs` sẽ có liên kết tới thí nghiệm. */
  lessons: { refs: string[]; query?: string }[]
}
export const LABS: Lab[] = [
  { id: 'ion-hoa', title: 'pH, pKa và phần trăm ion hóa', blurb: 'Kéo pH và pKa để xem dạng ion hóa tăng giảm theo đường cong chữ S.', lessons: [{ refs: PH_TOOL_REFS }] },
  { id: 'nac-pka', title: 'Nhiều nấc pKa: H₃PO₄ và T4', blurb: 'Tăng pH để từng nhóm lần lượt mất H⁺ và điện tích phân tử đổi theo.', lessons: [{ refs: ['A68'] }] },
  { id: 'binh-chiet', title: 'Bình chiết octanol – nước', blurb: 'Xem phân tử chia vào hai lớp và vì sao logD đổi theo pH còn logP đứng yên.', lessons: [{ refs: ['A96', 'A99', 'A100', 'A102'] }] },
  { id: 'nhom-the', title: 'Đổi vị trí nhóm thế trên vòng thơm', blurb: 'Gắn nhóm vào ortho, meta, para của thuốc chẹn beta và so hoạt lực.', lessons: [{ refs: ['B88', 'B89'] }] },
  { id: 'thoi-gian', title: 'Thuốc còn lại theo thời gian', blurb: 'So tốc độ giảm của tám thuốc chẹn beta theo t½, từ esmolol đến nadolol.', lessons: [{ refs: ['B95', 'B96'] }, { refs: ['B98', 'B100'] }] },
  { id: 'beta-lactam', title: 'Lắp ráp kháng sinh β-lactam', blurb: 'Đổi nhóm trên khung penam hoặc cephem, xem công thức và tác động của từng nhóm.', lessons: [{ refs: ['G23', 'G37', 'G41'] }, { refs: ['G77', 'G78', 'G79'], query: '?khung=cephem' }] },
]

/** Tên hiển thị theo tên file bỏ đuôi; file Word và PDF cùng tên nằm chung một dòng. */
export const DOC_LABELS: Record<string, string> = {
  '01-Loi-giai-121-cau': 'Lời giải 121 câu SAR',
  '02-Tom-tat-6-chu-de': 'Tóm tắt SAR',
  '03-Trac-nghiem-ABCD': 'Trắc nghiệm SAR',
  '04-Beta-lactam-Loi-giai-93-cau': 'Lời giải 93 câu β-lactam',
  '05-Beta-lactam-Tom-tat': 'Tóm tắt β-lactam',
  '06-Beta-lactam-ABCD': 'Trắc nghiệm β-lactam',
}

export const MAX_MINUTES = 180
export const HISTORY_LIMIT = 100
