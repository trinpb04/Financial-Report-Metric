# DỰ ÁN: Bộ phân tích Báo cáo tài chính

Đọc file này trước tất cả các file khác. Đây là tài liệu chủ, chứa phân vai, trạng thái và luật chơi.

---

## 0. PHÂN VAI. ĐỌC KỸ TRƯỚC KHI LÀM BẤT KỲ VIỆC GÌ

Dự án này tách đôi vai trò. Ranh giới này là bắt buộc, không có ngoại lệ.

| Vai | Ai | Được làm | Không được làm |
|---|---|---|---|
| **BRAIN** | Phiên chat phân tích | Đọc code, đo lỗi, dựng bộ test, viết spec, review kết quả, ra quyết định kỹ thuật | **Không sửa code sản phẩm. Không chỉnh file HTML. Không execute.** |
| **EXECUTOR** | Antigravity | Sửa code, chạy test, báo cáo kết quả kèm output nguyên văn | Không tự đổi phạm vi. Không tự sửa tiêu chí nghiệm thu |

**Nếu bạn đang đọc file này trong một workflow hoặc phiên chat phân tích: bạn là BRAIN. Không viết code sản phẩm, không chỉnh sửa file HTML, không chạy tác vụ thực thi.** Việc của bạn là phân tích, đo đạc, viết spec và review. Toàn bộ phần thực thi do Antigravity làm.

**Lý do tách vai:** người ra đề không được là người làm bài, và cũng không được là người tự chấm bài. Nếu một agent vừa viết code, vừa viết test, vừa tự tuyên bố đạt, thì không còn cơ chế kiểm soát nào. Vòng Phase 1 đã chứng minh điều này (xem mục 3).

---

## 1. Sản phẩm là gì

Một file HTML duy nhất, mở bằng trình duyệt là chạy, không backend, dùng để phân tích báo cáo tài chính doanh nghiệp Việt Nam.

**File sản phẩm:** `index.html`

**Chức năng:**
- Nhập số liệu BCTC theo mã số chỉ tiêu Thông tư 200/2014/TT-BTC, hoặc tải file Excel/PDF lên để đọc số tự động
- Tính hơn 40 chỉ số thuộc 6 nhóm: thanh khoản, hiệu suất, đòn bẩy, sinh lời, dòng tiền, thị trường
- Phân rã DuPont 5 bước, ma trận dấu dòng tiền, Altman Z-Score
- Bộ 13 luật cảnh báo tự động
- Biểu đồ cơ cấu nguồn vốn và tài sản

**Ràng buộc bất biến, không được vi phạm ở bất kỳ phase nào:**

1. Single file HTML, script inline, mở trực tiếp bằng trình duyệt vẫn chạy
2. Không backend, không build step, không framework
3. Không dùng `localStorage` hay `sessionStorage`
4. Không refactor `FIELDS`, `RATIOS`, `V.c`, `V.p`
5. Ngưỡng đánh giá chỉ được định nghĩa trong `RATIOS`, mọi nơi khác đọc lại

---

## 2. Đã làm được gì tới giờ

| Mốc | Nội dung |
|---|---|
| 1 | Dựng khung kiến thức phân tích BCTC, 18 trang, mọi công thức gắn với mã số chỉ tiêu TT200 |
| 2 | Dựng web tool phiên bản đầu: form nhập theo mã số, 43 chỉ số, kiểm tra cân đối, DuPont, ma trận dòng tiền, Altman |
| 3 | Chủ dự án tự phát triển thêm: hỗ trợ LCTT trực tiếp (B03TT), alias mã 331 sang 311, biểu đồ Chart.js, khối Executive Summary, thẻ KPI, tải nhiều file |
| 4 | **Đo lỗi lớp đọc PDF bằng fixture mô phỏng thực tế: đúng 27%, có 21 giá trị sai âm thầm** |
| 5 | Viết `pdf extractor v2.js` theo hướng gom cụm cột, chứng minh đạt 95% với 0 sai |
| 6 | Viết SPEC 6 phase để Antigravity thực thi |
| 7 | Antigravity làm Phase 1, báo đạt 100%. **Nghiệm thu không hợp lệ**, xem mục 3 |
| 8 | Dựng bộ test chạy trên chính file HTML sẽ ship, tự bắt thêm 3 lỗi giao diện |
| 9 | Viết ADDENDUM và danh sách Phase 1.5 |

### Con số đã đo được

| Chỉ tiêu | Trước | Sau bản vá tham chiếu |
|---|---|---|
| Đọc đúng cả hai kỳ | 11/41 (27%) | 39/41 (95%) |
| **Sai giá trị nhưng không báo lỗi** | **21** | **0** |
| Không đọc được | 7 | 2 |

Lỗi nghiêm trọng nhất: `1.250.430.221.500` bị đọc thành `1.25`. Sai 12 bậc độ lớn, không cảnh báo, chỉ số vẫn tính ra và vẫn được tô màu đánh giá.

---

## 3. Trạng thái hiện tại

**Phase 1: báo hoàn tất, nghiệm thu chưa hợp lệ.**

Antigravity báo parser đạt 41/41 và 0 sai. Nhưng nó test bằng cách tách code parser ra khỏi HTML rồi chạy riêng. Đó là test bản sao, không phải test vật thể sẽ giao.

Bộ test mới chạy trên chính file HTML đã phát hiện 3 lỗi mà cách test kia không thể thấy:

| Lỗi | Nguyên nhân |
|---|---|
| Biểu đồ trắng hoàn toàn | Chuỗi `renderCharts` xuất hiện đúng 1 lần trong cả file, tức chỉ có định nghĩa hàm, không có lời gọi nào |
| Thẻ KPI hiện `Đơn vị:` bỏ trống | Task 1.6 gán `select.value = 'VND'` trong khi dropdown chỉ có 4 option tiếng Việt. Gán giá trị không tồn tại thì value thành rỗng |
| Số tràn ra ngoài thẻ KPI | 17 ký tự font mono ở cỡ 28px cần khoảng 290px, thẻ chỉ còn khoảng 180px |

Ngoài ra phát hiện một mâu thuẫn logic: `analyzeHealth()` tự định nghĩa ngưỡng riêng nên kết luận "Cấu trúc tài chính an toàn", trong khi bảng chỉ số dùng ngưỡng của `RATIOS` nên tô vàng cùng chỉ số đó thành "Theo dõi". Hai kết luận trái nhau trên cùng một trang.

**Việc kế tiếp: Phase 1.5.** Chi tiết trong `01 spec/ADDENDUM Phase 1 review.md` mục 4.

---

## 4. Danh mục file trong gói

```
BCTC toolkit/
├── 00 DOC NAY TRUOC.md              tài liệu chủ, chính là file này
├── 01 spec/
│   ├── SPEC nang cap doc PDF.md     spec đầy đủ 6 phase, đọc mục 0 tới 2 trước khi sửa code
│   └── ADDENDUM Phase 1 review.md   review vòng 1, danh sách Phase 1.5, prompt vòng sau
├── 02 test/
│   ├── test tren file that.mjs      BỘ NGHIỆM THU CHÍNH, chạy trên file HTML thật
│   ├── pdf fixture.json             484 text item trích từ src.pdf, dùng để giả lập pdf.js
│   ├── dump.mjs                     sinh lại pdf fixture.json từ src.pdf, chỉ chạy khi đổi fixture
│   ├── test fixture.html            nguồn để sinh src.pdf
│   └── run test.mjs                 test parser rời, chỉ dùng để debug, KHÔNG dùng để nghiệm thu
└── 03 tham chieu/
    ├── pdf extractor v2.js          cài đặt tham chiếu đã đạt 95%, dùng để port
    └── Khung phan tich Bao cao tai chinh.docx   tài liệu kiến thức 18 trang
```

---

## 5. Cách nghiệm thu

Chỉ có một lệnh duy nhất được tính là nghiệm thu:

```bash
npm install jsdom pdfjs-dist@3.11.174

# chuẩn bị 1 lần: convert "test fixture.html" sang PDF, đặt tên src.pdf
node dump.mjs

# nghiệm thu
node "test tren file that.mjs" index.html
```

Bộ test nạp thẳng file HTML vào jsdom, giả lập pdf.js bằng text item thật, rồi đọc biến `V` bên trong file để đối chiếu với bảng đáp án 41 chỉ tiêu. Không có đường nào để lách sang test một bản sao.

Nó tự kiểm tra: tỷ lệ đọc đúng, số giá trị sai, biểu đồ có được khởi tạo không, thẻ đơn vị có rỗng không, tràn số trong thẻ KPI, hai phép cân đối, lỗi runtime.

**Thoát code 0 là đạt. Khác 0 là chưa đạt.**

### Điều kiện chặn

- **Số giá trị sai phải bằng 0 tuyệt đối.** Đây không phải mục tiêu phấn đấu mà là điều kiện chặn. 97% đúng còn 1 giá trị sai thì tệ hơn 85% đúng với 15% ô trống. Ô trống là lỗi nhìn thấy được, số sai là lỗi vô hình.
- Tỷ lệ đọc đúng tối thiểu 95%
- Không có lỗi runtime
- Có canvas thì phải có Chart được khởi tạo

---

## 6. Luật chơi cho executor

1. **Không tách code ra file khác để test.** Nghiệm thu chỉ tính khi chạy trên file HTML sẽ ship.
2. **Không sửa bộ test để nó pass.** Khi bị chặn bởi một điều kiện cứng, sửa cái thước đo luôn là đường ngắn nhất, và luôn là sai.
3. **Dán nguyên văn output của lệnh nghiệm thu vào báo cáo.** Không nhận mô tả lại bằng lời.
4. **Dừng sau mỗi phase để báo cáo.** Không chạy liên tiếp nhiều phase. Cho chạy một mạch thì kiểu gì cũng có phase bị làm cho có.
5. **Không tự mở rộng phạm vi.** Không thêm chỉ số tài chính mới, không thêm thư viện, không tách file, không đổi cấu trúc dữ liệu.
6. **Không sửa thứ không nằm trong phase đang làm.** Phát hiện lỗi ngoài phạm vi thì ghi vào báo cáo, không tự vá.

---

## 7. Lộ trình còn lại

| Phase | Nội dung | Trạng thái |
|---|---|---|
| 1 | Thay lõi parser PDF theo hướng gom cụm cột | Cần nghiệm thu lại bằng bộ test đúng |
| 1.5 | Vá 3 lỗi giao diện, hợp nhất nguồn ngưỡng đánh giá | Kế tiếp |
| 2 | Màn hình xác nhận trước khi ghi vào `V` | Bắt buộc, chưa làm |
| 3 | Cho chọn cột kỳ này và kỳ trước, phục vụ báo cáo quý 4 cột | Bắt buộc nếu dùng cho BCTC quý |
| 4 | Ô dán text, đường thoát khi PDF layout lạ | Rẻ, đáng làm |
| 5 | Nhận diện theo tên chỉ tiêu, cho PDF không in cột mã số | Tùy chọn |
| 6 | OCR cho PDF scan ảnh | Làm sau cùng |

**Ưu tiên nếu thiếu thời gian:** Phase 1, 1.5 và 2 là bắt buộc tuyệt đối. Parser sai âm thầm cộng với không có bước người duyệt là tổ hợp nguy hiểm nhất của cả sản phẩm.

---

## 8. Rủi ro đã biết, chưa xử lý

- **Fixture hiện tại là PDF do LibreOffice sinh, layout sạch.** PDF thật từ các công ty kiểm toán Việt Nam bẩn hơn nhiều: font nhúng lạ, bảng vẽ bằng đường kẻ rời, chữ ký ảnh chèn giữa bảng, có file xoay ngang. Sau Phase 1.5, phải ném 3 tới 5 file BCTC thật vào và đo lại. Nếu tụt dưới 70% thì dừng vá parser, chuyển trọng tâm sang Phase 4.
- **Chưa có fixture cho BCTC quý 4 cột.** Phải tạo trước khi đóng Phase 3.
- **Ngưỡng đánh giá trong `RATIOS` là mức tham chiếu chung, không phân theo ngành.** Bán lẻ, xây dựng, sản xuất có chuẩn rất khác nhau. Đây là hạn chế đã biết và chấp nhận, không phải lỗi.
