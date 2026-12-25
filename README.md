# Ôn tập SAR

Ứng dụng tự học học phần **Liên quan cấu trúc và tác dụng sinh học**: đọc bài theo chủ đề, tra cứu câu tự luận, luyện trắc nghiệm, thi thử và sáu thí nghiệm minh họa. Chạy hoàn toàn trên máy, không cần tài khoản hay máy chủ dữ liệu.

## Cài đặt và chạy

Cần Node.js 22.12 trở lên. Kho đã kèm sẵn bản sao dữ liệu nên clone về là chạy được. Muốn cập nhật nội dung thì đặt `sar-web/` cạnh hai thư mục nguồn `Ban-giao/` và `Tai-lieu/`.

```bash
npm install
npm run dev        # mở địa chỉ hiện trong terminal, thường là http://localhost:5173
```

Bản hoàn chỉnh:

```bash
npm run build      # kết quả nằm trong dist/
npm run preview    # xem thử, thường là http://localhost:4173
```

`dist/` cần được mở qua một máy chủ tệp tĩnh (như `npm run preview`), không bấm đúp vào `index.html`.

### Đưa lên Vercel

Vercel build từ nhánh `main`: lệnh `npm run build`, thư mục kết quả `dist`. Trên đó không có thư mục nguồn nên app dùng bản sao trong kho. Sau khi sửa nội dung, chạy `npm run sync`, rồi commit và push `src/data/`, `public/slides/`, `public/tai-lieu/`.

## Các lệnh khác

| Lệnh | Việc làm |
|---|---|
| `npm run sync` | Chép dữ liệu, slide và tài liệu Word, PDF từ thư mục nguồn; tự chạy trước `dev`, `build`, `test` |
| `npm run check:data` | Kiểm tra bản sao dữ liệu trong dự án |
| `npm run check:links` | Kiểm tra liên kết nguồn (cần mạng); bài PubMed phải tự mở vì trang này chặn truy cập tự động |
| `npm test` | Test dữ liệu và logic |
| `npm run test:e2e` | Build rồi test trên trình duyệt, cỡ máy tính và điện thoại. Lần đầu cần `npx playwright install chromium` |

## Dữ liệu

`npm run sync` chỉ đọc thư mục nguồn, không bao giờ ghi vào đó. Bản sao nằm ở `src/data/`, `public/slides/`, `public/tai-lieu/`; đừng sửa trực tiếp vì lần đồng bộ sau sẽ ghi đè. Nguồn ở nơi khác thì đặt `SAR_SOURCE=/duong/dan`. Không có `Tai-lieu/` thì phần tải tài liệu tự ẩn.

Nếu dữ liệu có lỗi (trùng `id`, `correctIndex` sai, thiếu ảnh slide, nguồn chưa khai báo…), lệnh dừng và liệt kê từng lỗi.

### Bổ sung nội dung

- **Câu hỏi, mục, chủ đề:** thêm vào `Ban-giao/sar.json`, không cần sửa code.
- **Slide:** đặt ảnh `<mã><số>.jpg` vào `Ban-giao/slides/` và khai báo mã trong `sources`. Slide của mã chưa khai báo sẽ không được chép.
- **PDF in 6 slide mỗi trang:** khai báo `count` và `pages`, app hiện nguồn dạng "trang 14, dưới trái".
- **Hình minh họa trong bài:** đặt mã slide vào trường `image` của mục.
- **Phần mới của đề, chú thích hình, tên file Word:** sửa `src/config.ts`.

Để không làm mất tiến độ đã lưu của người học:

- Không đổi và không dùng lại `id` của câu cũ.
- Không đổi số thứ tự ảnh slide cũ.
- Đổi tên một mục bài học sẽ làm mất dấu "đã học" của mục đó, trừ khi mục có trường `id` cố định.

### Thí nghiệm

Số liệu của thí nghiệm chép từ slide vào `src/lib/labs.ts` và `src/lib/betaLactam.ts`, **không tự đổi theo `sar.json`**. Sửa số trong slide thì sửa cả ở đây; test đối chiếu những số cũng có trong bảng của bài học.

- Thêm thuốc β-lactam từ các nhóm sẵn có: thêm một dòng vào `drugs`. Nhóm thế mới cần thêm hình vẽ trong `src/components/betaLactamDrawing.ts`.
- Bài học nào có liên kết tới thí nghiệm nào: `LABS` trong `src/config.ts`, so theo mã slide.

### Thêm loại câu hỏi

Mở rộng `Question` trong `src/lib/types.ts`, thêm hàm chấm ở `src/lib/grading.ts` và phần hiển thị ở `src/components/questionTypes.tsx`. TypeScript báo lỗi nếu thiếu một trong hai. Câu có `type` chưa hỗ trợ vẫn tra cứu được nhưng không vào đề.

## Cách hoạt động

- **Đảo phương án:** mỗi câu lưu `order`, danh sách chỉ số gốc theo thứ tự hiển thị. Câu trả lời lưu chỉ số gốc và so thẳng với `correctIndex`, không chấm theo chữ cái.
- **Thi thử:** lưu mốc hết hạn tuyệt đối nên tải lại hay đóng trang không dừng đồng hồ. Hết giờ thì khóa bài và nộp một lần, kể cả khi mở nhiều tab. Trong lúc thi, các trang có lời giải bị khóa.
- **Điểm:** 10 × số câu đúng / tổng số câu, câu bỏ trống tính trong tổng.
- **Lưu trữ:** `localStorage`, khóa `sar-web:v1`. Lịch sử giữ 100 bài gần nhất.

## Hạn chế

- Tiến độ chỉ nằm trên một trình duyệt, chưa có xuất hoặc đồng bộ. Xóa dữ liệu trình duyệt là mất.
- Đáp án nằm trong mã phía trình duyệt nên không dùng cho thi cần bảo mật. Đồng hồ thi dựa vào giờ của máy.
- Ảnh slide chuyển từ PowerPoint hoặc PDF có thể lệch bố cục; hãy đối chiếu file gốc theo mã nguồn.
- Liên kết DailyMed, PubMed cần mạng; phần còn lại chạy ngoại tuyến.
- Các thí nghiệm là mô hình đơn giản hóa, giả định ghi ngay trên trang. Không dùng để tính liều hay chọn thuốc.
- Bình chiết: slide không ghi công thức tính logD; app suy ra từ sơ đồ A100, coi dạng ion hóa không vào octanol.
