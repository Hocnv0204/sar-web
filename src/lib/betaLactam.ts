export type Core = 'penam' | 'cephem'
export type Slot = 'r' | 'alpha' | 'c3' | 'acid'

export interface Group {
  id: string
  name: string
  /** Đặc tính tăng so với thuốc mốc; bài giảng chỉ cho chiều hướng, không cho con số. */
  up?: string[]
  text: string
  refs: string[]
}
export interface SlotDef {
  slot: Slot
  label: string
  groups: Group[]
}
export type Build = Partial<Record<Slot, string>>
export interface Drug {
  name: string
  build: Build
  note?: string
  refs: string[]
}

const ENZYME = 'Kháng β-lactamase'
const ACID = 'Bền acid'
const NEGATIVE = 'Tác dụng trên Gram âm'
const ESTERASE = 'Bền với esterase'

const ester = (refs: string[]): Group => ({
  id: 'ester',
  name: 'Ester, –COOR′',
  up: ['Hấp thu đường uống'],
  text: 'Tiền thuốc. Ester che điện tích âm để dễ hấp thu; esterase phải cắt ra, trả lại –COOH thì thuốc mới có tác dụng.',
  refs,
})

export const CORES: Record<Core, { name: string; reference: string; slots: SlotDef[]; drugs: Drug[] }> = {
  penam: {
    name: 'Penam',
    reference: 'penicillin G',
    slots: [
      {
        slot: 'r',
        label: 'Mạch acyl ở C-6',
        groups: [
          { id: 'benzyl', name: 'Benzyl', text: 'Mốc so sánh. Phổ hẹp, không bền acid dịch vị và bị penicillinase phá hủy.', refs: ['G50'] },
          { id: 'phenoxy', name: 'Phenoxymethyl', up: [ACID], text: 'Oxy ether hút electron, làm oxy carbonyl của mạch bên khó tấn công vòng β-lactam. Phổ tương tự penicillin G, không kháng penicillinase.', refs: ['G31', 'G50'] },
          { id: 'dimethoxy', name: '2,6-Dimethoxyphenyl', up: ['Kháng penicillinase'], text: 'Hai nhóm OCH₃ ở ortho án ngữ, che vòng β-lactam trước enzym. Không bền acid.', refs: ['G37', 'G51'] },
          { id: 'isoxazolyl', name: '3-Phenyl-5-methylisoxazolyl', up: ['Kháng penicillinase', ACID], text: 'Nhánh isoxazolyl mang vòng aryl cồng kềnh che vòng β-lactam. Bền với acid dịch vị nên có thể uống.', refs: ['G39', 'G51'] },
          { id: 'amino', name: 'α-Aminobenzyl', up: [ACID, NEGATIVE], text: 'Trong dịch vị, –NH₂ nhận H⁺ thành –NH₃⁺ và hút electron. Nhóm phân cực còn mở rộng phổ sang Gram âm. Không kháng β-lactamase, không tác dụng trên P. aeruginosa.', refs: ['G41', 'G52'] },
          { id: 'carboxy', name: 'α-Carboxy-3-thienylmethyl', up: [NEGATIVE], text: 'Nhóm –COOH ở Cα mở rộng phổ, gồm cả P. aeruginosa. Không bền acid nên dùng đường tiêm; tự nó không giúp kháng β-lactamase.', refs: ['G42', 'G53'] },
          { id: 'ureido', name: 'α-Ureidobenzyl', up: [NEGATIVE], text: 'Nhóm ureido gắn vào N của nhánh α-amino. Phổ rộng, có tác dụng trên Pseudomonas. Không kháng acid, không kháng β-lactamase nên dùng đường tiêm.', refs: ['G43', 'G54'] },
        ],
      },
      {
        slot: 'alpha',
        label: 'Vị trí 6α',
        groups: [
          { id: 'h', name: 'H', text: 'Giữ H5 và H6 ở dạng cis, cấu hình 5R,6R.', refs: ['G46'] },
          { id: 'ome', name: 'OCH₃', up: [ENZYME], text: 'Nhóm 6α-methoxy cản trở nhiều β-lactamase tiếp cận vòng β-lactam.', refs: ['G47', 'G53'] },
        ],
      },
      {
        slot: 'acid',
        label: 'Carboxyl trên nhân',
        groups: [{ id: 'free', name: 'Tự do, –COOH', text: 'Cần cho hoạt tính: giúp thuốc nhận diện và gắn PBP.', refs: ['G46'] }, ester(['G26', 'G47'])],
      },
    ],
    drugs: [
      { name: 'Penicillin G', build: { r: 'benzyl', alpha: 'h', acid: 'free' }, refs: ['G50'] },
      { name: 'Penicillin V', build: { r: 'phenoxy', alpha: 'h', acid: 'free' }, refs: ['G50'] },
      { name: 'Methicillin', build: { r: 'dimethoxy', alpha: 'h', acid: 'free' }, refs: ['G51'] },
      { name: 'Oxacillin', build: { r: 'isoxazolyl', alpha: 'h', acid: 'free' }, refs: ['G51'] },
      { name: 'Ampicillin', build: { r: 'amino', alpha: 'h', acid: 'free' }, refs: ['G52'] },
      { name: 'Ester của ampicillin', note: 'Kiểu tiền thuốc của bacampicillin và pivampicillin.', build: { r: 'amino', alpha: 'h', acid: 'ester' }, refs: ['G26', 'G52'] },
      { name: 'Ticarcillin', build: { r: 'carboxy', alpha: 'h', acid: 'free' }, refs: ['G53'] },
      { name: 'Temocillin', build: { r: 'carboxy', alpha: 'ome', acid: 'free' }, refs: ['G53'] },
      { name: 'Piperacillin', build: { r: 'ureido', alpha: 'h', acid: 'free' }, refs: ['G43', 'G54'] },
    ],
  },
  cephem: {
    name: 'Cephem',
    reference: 'cephalothin',
    slots: [
      {
        slot: 'r',
        label: 'Mạch acyl ở C-7',
        groups: [
          { id: 'thienyl', name: '2-Thienylmethyl', text: 'Mốc so sánh. Cephalothin mạnh trên tụ cầu Gram dương, yếu trên Gram âm, không bền acid.', refs: ['G90'] },
          { id: 'amino', name: 'α-Aminobenzyl', up: [ACID, NEGATIVE], text: 'Nhóm –NH₂ ở Cα giúp bền với acid dịch vị và đi qua porin của Gram âm. Vẫn chưa bền với nhiều β-lactamase.', refs: ['G77', 'G91'] },
          { id: 'furyl', name: '2-Furyl, methoxyimino (Z)', up: [ENZYME], text: 'Oxim cấu hình Z án ngữ, che vòng β-lactam. Đồng phân Z tác dụng tốt hơn E.', refs: ['G77', 'G92'] },
          { id: 'atmox', name: 'Aminothiazolyl, methoxyimino (Z)', up: [ENZYME, NEGATIVE], text: 'Oxim Z che vòng β-lactam; vòng 2-aminothiazol tăng ái lực với PBP và khả năng thấm qua porin.', refs: ['G77', 'G98'] },
          { id: 'atcm', name: 'Aminothiazolyl, carboxymethoxyimino (Z)', up: [ENZYME, NEGATIVE], text: 'Oxim Z che vòng β-lactam, vòng 2-aminothiazol tăng ái lực với PBP. Nhánh oxim này có ở cefixim.', refs: ['G77', 'G94'] },
          { id: 'atcp', name: 'Aminothiazolyl, carboxypropyloxyimino (Z)', up: [ENZYME, NEGATIVE], text: 'Thêm –COOH trên nhánh oxim, có ở ceftazidim, thuốc tác dụng mạnh trên P. aeruginosa.', refs: ['G77', 'G102'] },
        ],
      },
      {
        slot: 'alpha',
        label: 'Vị trí 7α',
        groups: [
          { id: 'h', name: 'H', text: 'Giữ H6 và H7 ở dạng cis, cấu hình 6R,7R.', refs: ['G72', 'G83'] },
          { id: 'ome', name: 'OCH₃', up: [ENZYME], text: 'Dấu hiệu của cephamycin. Nhóm 7α-methoxy che vòng β-lactam trước enzym.', refs: ['G79', 'G83'] },
        ],
      },
      {
        slot: 'c3',
        label: 'Nhóm thế ở C-3',
        groups: [
          { id: 'acetoxy', name: 'Acetoxymethyl', text: 'Mốc so sánh. Esterase dễ cắt acetyl, tạo dẫn chất 3-hydroxymethyl yếu hơn và có thể đóng vòng lacton mất tác dụng.', refs: ['G78'] },
          { id: 'methyl', name: 'Methyl', up: [ESTERASE, 'Thuận lợi cho đường uống'], text: 'Không còn liên kết ester để esterase cắt.', refs: ['G78', 'G91'] },
          { id: 'carbamoyl', name: 'Carbamoyloxymethyl', up: [ESTERASE], text: 'Carbamat bền với esterase hơn ester acetat.', refs: ['G79', 'G86'] },
          { id: 'vinyl', name: 'Vinyl', up: [ESTERASE], text: 'Thay cho acetoxymethyl ở cefixim, không có liên kết ester để cắt.', refs: ['G94'] },
          { id: 'pyridinium', name: 'Pyridiniomethyl', up: [NEGATIVE], text: 'Mang điện dương, tạo ion lưỡng cực với –COO⁻ nên thấm nhanh qua màng ngoài Gram âm.', refs: ['G78', 'G102'] },
          { id: 'pyrrolidinium', name: 'N-Methylpyrrolidiniomethyl', up: [NEGATIVE], text: 'Mang điện dương, tạo ion lưỡng cực với –COO⁻ nên thấm nhanh qua màng ngoài Gram âm.', refs: ['G78', 'G105'] },
        ],
      },
      {
        slot: 'acid',
        label: 'Carboxyl ở C-4',
        groups: [{ id: 'free', name: 'Tự do, –COOH', text: 'Cần cho hoạt tính: ở dạng –COO⁻, nhóm này tạo liên kết ion với PBP.', refs: ['G76', 'G83'] }, ester(['G76', 'G83'])],
      },
    ],
    drugs: [
      { name: 'Cephalothin', build: { r: 'thienyl', alpha: 'h', c3: 'acetoxy', acid: 'free' }, refs: ['G90'] },
      { name: 'Cephalexin', build: { r: 'amino', alpha: 'h', c3: 'methyl', acid: 'free' }, refs: ['G91'] },
      { name: 'Cefuroxim', build: { r: 'furyl', alpha: 'h', c3: 'carbamoyl', acid: 'free' }, refs: ['G92'] },
      { name: 'Ester của cefuroxim', note: 'Kiểu tiền thuốc của cefuroxim axetil.', build: { r: 'furyl', alpha: 'h', c3: 'carbamoyl', acid: 'ester' }, refs: ['G76', 'G92'] },
      { name: 'Cefoxitin', build: { r: 'thienyl', alpha: 'ome', c3: 'carbamoyl', acid: 'free' }, refs: ['G86', 'G106'] },
      { name: 'Cefotaxim', build: { r: 'atmox', alpha: 'h', c3: 'acetoxy', acid: 'free' }, refs: ['G98'] },
      { name: 'Ceftazidim', build: { r: 'atcp', alpha: 'h', c3: 'pyridinium', acid: 'free' }, refs: ['G102'] },
      { name: 'Cefixim', build: { r: 'atcm', alpha: 'h', c3: 'vinyl', acid: 'free' }, refs: ['G94'] },
      { name: 'Cefepim', build: { r: 'atmox', alpha: 'h', c3: 'pyrrolidinium', acid: 'free' }, refs: ['G105'] },
    ],
  },
}

export const findDrug = (core: Core, build: Build) => CORES[core].drugs.find((d) => CORES[core].slots.every(({ slot }) => d.build[slot] === build[slot]))
