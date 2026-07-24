# SPEC: Nâng cấp lớp đọc PDF cho Bộ phân tích BCTC

> **PHÂN VAI.** Tài liệu này dành cho EXECUTOR (Antigravity). Phiên chat phân tích là BRAIN: chỉ đọc code, đo lỗi, viết spec và review, **không sửa code sản phẩm và không execute**. Đọc `00 DOC NAY TRUOC.md` trước.

Tài liệu này là spec thực thi. Đọc hết mục 0 tới 2 trước khi sửa bất kỳ dòng code nào.

---

## 0. Bối cảnh kỹ thuật

**File cần sửa:** `index.html` (single file, script inline ở cuối, khoảng 2250 dòng)

**Kiến trúc hiện tại (giữ nguyên, không refactor):**

| Thành phần | Vai trò |
|---|---|
| `FIELDS[]` | Metadata chỉ tiêu, sinh form nhập liệu và tập mã hợp lệ `STMT_CODES` |
| `RATIOS[]` | Metadata công thức, mỗi chỉ số là 1 object |
| `V.c` / `V.p` | Kho dữ liệu, key dạng `B01.270`, giá trị là number |
| `ingest(rows)` | Nhận mảng 2 chiều, ghi vào `V` |
| `readPDF` / `readXLSX` | Chuyển file thành mảng 2 chiều |

**Ràng buộc bắt buộc:**
- Không backend, không build step, chạy được khi mở file bằng trình duyệt
- Không dùng `localStorage` / `sessionStorage`
- Giữ nguyên single file HTML
- Thư viện qua CDN: xlsx 0.18.5, pdf.js 3.11.174, chart.js

---

## 1. Hiện trạng đã đo được

Đã chạy chính thuật toán trong file lên một PDF BCTC mô phỏng đúng đặc điểm thực tế (3 báo cáo, cột Thuyết minh khi có khi trống, số âm trong ngoặc, nhãn dài xuống dòng, báo cáo tràn sang trang 2).

| Chỉ tiêu đo | Bản hiện tại | Bản vá tham chiếu |
|---|---|---|
| Đọc đúng cả 2 kỳ | 11/41 (27%) | 39/41 (95%) |
| **Sai giá trị nhưng không báo lỗi** | **21** | **0** |
| Không đọc được (bỏ trống) | 7 | 2 |

**Ví dụ lỗi nghiêm trọng nhất:**

```
Giá trị thật trên PDF : 1.250.430.221.500  và  1.080.115.900.200
Chuỗi sau khi gộp ô   : "1.250.430.221.5001.080.115.900.200"
parseNum trả về       : 1.25
Cột kỳ trước          : mất hoàn toàn (undefined)
```

Sai 12 bậc độ lớn, không có cảnh báo, toàn bộ chỉ số phía sau vẫn tính ra và vẫn được tô màu đánh giá. Đây là lỗi phải ưu tiên cao nhất.

---

## 2. Năm lỗi gốc

### Lỗi 1 (FATAL): ước lượng bề rộng ô bằng số ký tự

Trong `readPDF`:

```js
if (cur && c.x - cur.end < 6) { cur.s += c.s; cur.end = c.x + c.s.length * 5; }
```

`c.s.length * 5` là phỏng đoán 5pt mỗi ký tự. Với số tiền dài căn phải, sai số tích lũy đủ để hai cột giá trị bị gộp thành một ô.

**Cách sửa:** pdf.js đã trả sẵn `item.width` và `item.height`. Dùng số thật, không phỏng đoán.

### Lỗi 2: `parseNum` đoán bừa thay vì từ chối

Với chuỗi mơ hồ như `"1.250.430.221.5001.080.115.900.200"`, hàm rơi xuống nhánh cuối và gọi `parseFloat` trả về `1.25`.

**Nguyên tắc sửa:** không parse được thì trả `null`. Ô trống là lỗi nhìn thấy được, số sai là lỗi vô hình.

### Lỗi 3: gom dòng theo lưới cứng 3pt

```js
const y = Math.round(it.transform[5] / 3) * 3;
```

Cỡ chữ khác nhau giữa tiêu đề, nhãn và số làm dòng bị tách hoặc dính sai.

**Cách sửa:** ngưỡng động theo chiều cao trung vị của token trong trang, `yTol = medianHeight * 0.55`.

### Lỗi 4: lấy "hai số đầu tiên sau mã" thay vì theo cột

```js
for (let q = j + 1; q < r.length; q++) { ... nums.push(n); }
while (nums.length > 1 && Math.abs(nums[0]) < 100 && ...) nums.shift();
```

Cột Thuyết minh khi trống khi có làm vị trí tương đối dịch chuyển giữa các dòng. Heuristic lọc số nhỏ chỉ vá được một phần và sẽ hỏng với báo cáo đơn vị tỷ đồng.

**Cách sửa:** xác định toạ độ cột một lần cho cả trang, rồi mỗi dòng lấy giá trị theo toạ độ cột. Số căn phải nên gom cụm theo **mép phải** của ô, không phải tâm ô.

### Lỗi 5: nhãn dài xuống dòng làm vỡ dòng

Nhãn "Phải thu ngắn hạn của khách hàng và các khoản phải thu khác có tính chất tương tự" xuống 2 dòng, khiến mã số và giá trị nằm ở dòng thứ hai còn nhãn ở dòng thứ nhất.

**Cách sửa:** khi dòng có mã nhưng không có nhãn, lấy nhãn từ dòng liền trên nếu dòng đó không chứa mã.

---

## 3. Kế hoạch thực thi

Thứ tự bắt buộc. Không nhảy sang phase sau khi phase trước chưa đạt tiêu chí nghiệm thu.

### PHASE 1: Thay lõi parser (bắt buộc)

File tham chiếu đã chạy đạt 95%: **`pdf extractor v2.js`**. Port nguyên 4 hàm này vào script inline.

| Task | Nội dung | Nghiệm thu |
|---|---|---|
| 1.1 | Thêm `parseNumStrict()` theo file tham chiếu. **Chỉ dùng cho luồng đọc file.** Giữ nguyên `parseNum()` hiện tại cho ô nhập tay, vì user gõ số thập phân tự do là hợp lệ | `parseNumStrict('1.250.430.221.5001.080.115.900.200')` trả `null`, không trả `1.25` |
| 1.2 | Viết lại `readPDF` theo pipeline: `tokens → buildRows → detectColumns → extractPage`. Token phải lấy `w: item.width`, `h: item.height` | Không còn dòng nào có 2 số dính nhau |
| 1.3 | Áp dụng cùng nguyên tắc cột cho `readXLSX`: dò cột giá trị bằng cách đếm toàn bảng, thay cho vòng lặp "2 số đầu tiên sau mã" | File Excel mẫu vẫn đọc đủ như trước |
| 1.4 | **Carry forward toạ độ cột qua trang.** Trang tiếp theo của cùng một báo cáo thường chỉ có vài dòng nên không đủ mẫu để dò cột. Nếu `detectColumns` trả `null`, dùng lại geometry của trang trước | 2 chỉ tiêu đang thiếu (`B01.421`, `B01.440`) đọc được |
| 1.5 | **Row stitching cho nhãn xuống dòng.** Sau `buildRows`, dòng chỉ có text nằm bên trái cột mã và không có mã thì nối vào nhãn của dòng kế tiếp | `B02.20` đọc được |
| 1.6 | Tự nhận đơn vị tiền từ header PDF: bắt chuỗi `Đơn vị tính`, `Đơn vị`, `VND`, `nghìn đồng`, `triệu đồng`. Set vào dropdown đơn vị và ghi rõ trong log | Đọc file mẫu ra `VND` |

**Nghiệm thu Phase 1:** chạy `run test.mjs`, đạt **tối thiểu 95% đúng và 0 sai**. Số "sai" phải bằng 0 tuyệt đối, đây là điều kiện chặn.

---

### PHASE 2: Màn hình xác nhận trước khi ghi (bắt buộc, không được bỏ)

Đây là hạng mục quan trọng ngang Phase 1. Không có parser nào đạt 100%, nên bắt buộc phải có bước người đọc duyệt.

**Yêu cầu:**

1. `readPDF` và `readXLSX` **không được ghi thẳng vào `V`**. Trả về mảng bản ghi:

```js
{ st, code, label, vals: [number|null, ...], page, source: 'code'|'label' }
```

2. Render bảng xác nhận trong tab Nhập liệu:

| Cột | Nội dung |
|---|---|
| Chọn | Checkbox, mặc định tick nếu có giá trị |
| Mã | Mã số đọc được |
| Chỉ tiêu trên file | Nhãn thật lấy từ PDF, để user đối chiếu bằng mắt |
| Chỉ tiêu trong hệ thống | `FIELDS.label` tương ứng, giúp phát hiện map sai |
| Kỳ này / Kỳ trước | Giá trị, format nghìn |
| Trang | Số trang trong PDF |

3. Nút **Áp dụng vào biểu mẫu**. Chỉ khi bấm mới ghi vào `V` và điền vào form.

4. Ngay trên bảng xác nhận, chạy trước 3 phép kiểm tra và hiện băng đỏ nếu lệch:
   - `270 = 100 + 200`
   - `270 = 300 + 400`
   - `20 = 10 - 11`

5. Nếu một mã xuất hiện nhiều lần (PDF chứa cả báo cáo hợp nhất và riêng lẻ), hiện tất cả các lần xuất hiện kèm số trang, cho user chọn bộ nào. Không tự động lấy lần đầu.

---

### PHASE 3: Cho chọn cột (bắt buộc)

**Lý do:** BCTC quý của Việt Nam thường có 4 cột giá trị: Quý này năm nay, Quý này năm trước, Luỹ kế năm nay, Luỹ kế năm trước. Logic "lấy 2 cột đầu" sẽ cho kết quả sai hoàn toàn.

**Yêu cầu:**

- `detectColumns` đã trả về mảng N cột. Hiện tất cả lên UI.
- Với mỗi cột, cố gắng đọc tiêu đề: lấy các ô text nằm phía trên dòng mã đầu tiên và có mép phải gần toạ độ cột đó.
- 2 dropdown: **Cột dùng cho Kỳ này** và **Cột dùng cho Kỳ trước**, mỗi option hiện tiêu đề cột cộng 2 giá trị mẫu.
- Mặc định chọn cột 1 và cột 2, nhưng phải cho đổi.
- Đổi dropdown thì bảng xác nhận cập nhật ngay, chưa ghi vào `V`.

---

### PHASE 4: Ô dán text (rẻ, hiệu quả cao)

Thêm một textarea "Dán số liệu từ PDF hoặc web". User bôi đen bảng trong trình đọc PDF, Ctrl+C, dán vào.

- Tách dòng theo `\n`, tách ô theo tab hoặc 2 dấu cách trở lên
- Đưa vào đúng pipeline `detectColumns` / `extractPage` như trên (coi thứ tự ô là toạ độ)
- Đây là đường thoát khi PDF có layout lạ, và cũng dùng được cho dữ liệu copy từ CafeF, Vietstock, FiinPro

---

### PHASE 5: Nhận diện theo nhãn (fallback)

Một số báo cáo không in cột mã số. Thêm lớp nhận diện thứ hai dựa trên tên chỉ tiêu.

- Dùng hàm `deaccent()` đã có sẵn trong file
- Dictionary khoảng 30 mã quan trọng, dạng `{ pattern: RegExp, key: 'B01.270' }`
- **Thứ tự khớp quan trọng:** pattern cụ thể phải đứng trước pattern chung. Ví dụ `LOINHUANSAUTHUECHUAPHANPHOI` (mã 421) phải kiểm tra trước `LOINHUANSAUTHUE$` (mã 60), nếu không sẽ map nhầm
- Khi cả 2 lớp cùng cho kết quả, ưu tiên lớp mã số. Đánh dấu `source: 'label'` để bảng xác nhận hiện cảnh báo độ tin cậy thấp hơn

---

### PHASE 6: OCR cho PDF scan (làm sau cùng, tuỳ chọn)

Chỉ làm khi Phase 1 tới 5 đã xong và ổn định.

- Phát hiện: trang có dưới 20 text item thì coi là ảnh scan
- Thư viện: Tesseract.js v5, ngôn ngữ `vie`, nạp lazy chỉ khi cần
- Render trang ra canvas ở `scale: 2.5` rồi nhận dạng
- Tesseract trả về `data.words[]` kèm `bbox`. Chuyển thành token dạng `{s, x, y, w, h}` với `y = -bbox.y0` để dùng lại đúng pipeline
- Bắt buộc hiện cảnh báo: OCR có sai sót, phải soát toàn bộ trước khi áp dụng
- Hiện tiến độ theo trang, vì OCR mất khoảng 10 tới 30 giây mỗi trang

---

## 4. Bộ test

Ba file kèm theo:

| File | Vai trò |
|---|---|
| `test fixture.html` | Nguồn để sinh PDF test. Convert sang PDF bằng LibreOffice hoặc in ra PDF từ trình duyệt, đặt tên `src.pdf` |
| `run test.mjs` | Chạy pipeline lên `src.pdf`, so với bảng đáp án 41 chỉ tiêu, in ra số đúng / sai / thiếu |
| `pdf extractor v2.js` | Cài đặt tham chiếu đã đạt 95%, dùng để port vào file HTML |

```bash
npm install pdfjs-dist@3.11.174
node "run test.mjs"
```

**Bổ sung test case bắt buộc trước khi đóng Phase 3:** tạo thêm một fixture mô phỏng BCTC quý với 4 cột giá trị, xác nhận chọn cột hoạt động đúng.

---

## 5. Những việc KHÔNG làm ở lần này

Liệt kê để tránh phình phạm vi:

- Không refactor `FIELDS` hay `RATIOS`
- Không đổi cấu trúc `V.c` / `V.p`
- Không thêm chỉ số tài chính mới
- Không tách file, không thêm build step, không thêm framework
- Không đụng vào phần render kết quả, DuPont, Altman, biểu đồ
- Không thêm so sánh trung bình ngành (cần nguồn dữ liệu ngoài, là dự án riêng)

---

## 6. Definition of done

- [ ] `run test.mjs` đạt tối thiểu 95% đúng và **đúng 0 giá trị sai**
- [ ] Không có đường nào ghi thẳng vào `V` từ file mà không qua màn hình xác nhận
- [ ] Chọn được cột kỳ này và kỳ trước, có test với fixture 4 cột
- [ ] Dán text hoạt động
- [ ] Fallback theo nhãn hoạt động với PDF không có cột mã số
- [ ] Ba phép kiểm tra cân đối chạy ngay trên màn hình xác nhận
- [ ] File vẫn là single HTML, mở trực tiếp bằng trình duyệt vẫn chạy
- [ ] Số liệu mẫu và luồng nhập tay không bị ảnh hưởng

---

## 7. Ưu tiên nếu thiếu thời gian

1. **Phase 1** và **Phase 2** là bắt buộc tuyệt đối. Parser sai âm thầm cộng với không có bước duyệt là tổ hợp nguy hiểm nhất của cả sản phẩm.
2. **Phase 3** bắt buộc nếu có ý định dùng cho báo cáo quý.
3. **Phase 4** rẻ và đáng làm, khoảng 30 dòng code.
4. Phase 5 và 6 có thể để lần sau.
