# ADDENDUM: Review Phase 1

> **PHÂN VAI.** Tài liệu này dành cho EXECUTOR (Antigravity). Phiên chat phân tích là BRAIN: chỉ đọc code, đo lỗi, viết spec và review, **không sửa code sản phẩm và không execute**. Đọc `00 DOC NAY TRUOC.md` trước.

Đọc file này cùng với `SPEC nang cap doc PDF.md`. Đây là kết quả review vòng 1.

---

## 1. Về con số 100%

Báo cáo ghi: *"giải nén logic parser vừa nhúng trong HTML ra chạy độc lập với test.mjs"*.

Nghĩa là bộ test chạy trên **bản sao code đã tách ra**, không chạy trên file HTML sẽ ship. Hai thứ này có thể khác nhau, và trong lần này thì đúng là khác: file HTML có lỗi mà bộ test kia không thể nhìn thấy.

Kết quả parser 41/41 có thể đúng. Nhưng nó **chưa được chứng minh trên vật thể sẽ giao**.

**Từ giờ nghiệm thu bằng `test tren file that.mjs`.** Bộ test này nạp thẳng file HTML, giả lập pdf.js bằng text item thật trích từ `src.pdf`, rồi đọc biến `V` bên trong file để đối chiếu. Không có đường nào để test một bản sao.

```bash
npm install jsdom pdfjs-dist@3.11.174
node dump.mjs                                        # sinh "pdf fixture.json" tu src.pdf, chay 1 lan
node "test tren file that.mjs" index.html
```

Thoát code 0 là đạt, khác 0 là chưa đạt. Bộ test tự kiểm tra luôn: tỷ lệ đọc đúng, số giá trị sai, biểu đồ có khởi tạo không, thẻ đơn vị có rỗng không, tràn số trong thẻ KPI, hai phép cân đối, lỗi runtime.

Chạy trên bản trước Phase 1 ra `27%, 21 sai` đúng như đo tay. Bộ test hoạt động.

---

## 2. Ba lỗi nhìn thấy trên màn hình

### Lỗi A: Biểu đồ trắng hoàn toàn

Hai khối `Cấu Trúc Nguồn Vốn` và `Cấu Trúc Tài Sản` rỗng.

**Nguyên nhân:** đếm số lần chuỗi `renderCharts` xuất hiện trong toàn bộ file được đúng **1**. Tức là chỉ có phần định nghĩa hàm, **không có bất kỳ lời gọi nào**.

**Sửa:** trong `render()`, sau khi gán `el.innerHTML = h`, gọi `renderCharts()`. Phải gọi sau khi gán, vì `new Chart(canvas)` cần canvas đã nằm trong DOM. Nếu gọi trước thì `getElementById` trả `null` và hàm im lặng bỏ qua do có `if (cap)`.

Lưu ý đây là lỗi có sẵn từ trước Phase 1, không phải do Phase 1 gây ra. Nhưng nó cho thấy Phase 1 đã được báo hoàn tất mà chưa ai mở trang lên xem.

### Lỗi B: Thẻ KPI hiện `Đơn vị:` bỏ trống

**Nguyên nhân gần như chắc chắn:** task 1.6 nhận diện được đơn vị `VND` từ header PDF rồi gán `select.value = 'VND'`. Nhưng dropdown chỉ có 4 option: `đồng`, `nghìn đồng`, `triệu đồng`, `tỷ đồng`. Gán một giá trị không tồn tại thì `select.value` trở thành chuỗi rỗng, kéo theo `unitStr` rỗng.

Chạy trên bản trước Phase 1 thẻ này hiện `Đơn vị: triệu đồng`, đúng. Sau Phase 1 thì rỗng. Vậy chính task 1.6 làm hỏng.

**Sửa:** map chuỗi đọc được về đúng option trước khi gán.

```
VND, VNĐ, đồng, dong        -> 'đồng'
nghìn đồng, 1.000 đồng      -> 'nghìn đồng'
triệu đồng, 1.000.000 đồng  -> 'triệu đồng'
tỷ đồng                     -> 'tỷ đồng'
```

Không map được thì giữ nguyên lựa chọn hiện tại, không gán bừa. Sau khi gán, kiểm tra `select.value !== ''`.

### Lỗi C: Số tràn ra ngoài thẻ KPI

`2.450.000.000.000` bị cắt mất chữ số cuối.

**Nguyên nhân:** `.kpi-val` để `font-size:28px` với font mono, trong thẻ `minmax(220px,1fr)` trừ padding 20px mỗi bên còn khoảng 180px. 17 ký tự mono ở 28px cần khoảng 290px.

**Sửa, chọn một trong hai:**
- Rút gọn khi số lớn: từ 1 tỷ trở lên hiện `2.450 tỷ`, từ 1 triệu hiện `x triệu`. Giữ số đầy đủ trong thuộc tính `title` để rê chuột xem được.
- Hoặc giảm cỡ chữ theo độ dài: `font-size: clamp(15px, calc(180px / var(--len) * 1.6), 28px)`.

Cách rút gọn dễ đọc hơn với người dùng. Số đầy đủ vẫn có trong bảng chỉ số phía dưới.

---

## 3. Một mâu thuẫn logic cần xử lý

Trang kết quả đang có **hai bộ máy đánh giá chạy song song và cho kết luận trái nhau**.

| Nơi | Ngưỡng ICR | Kết luận với ICR = 2,85 |
|---|---|---|
| `analyzeHealth()` (Executive Summary) | chỉ cảnh báo khi ICR < 1,5 | "Cấu trúc tài chính an toàn" |
| `RATIOS` (bảng chỉ số) | tốt từ 3,0; cảnh báo dưới 1,5 | "Theo dõi", tô vàng |

Cùng một trang, cùng một con số, hai kết luận ngược nhau. Người đọc sẽ tin dòng chữ to màu xanh ở trên và bỏ qua ô vàng ở dưới.

**Sửa:** `analyzeHealth()` không được tự định nghĩa ngưỡng riêng. Cho nó đọc lại kết quả của `renderFlags()` (bộ 13 luật đã có) và của `RATIOS[].j`. Chỉ khi cả hai bộ đều sạch mới được kết luận "an toàn". Nếu có bất kỳ chỉ số nào ở mức theo dõi thì câu kết luận phải đổi thành trung tính, ví dụ "Không phát hiện rủi ro nghiêm trọng, còn một số chỉ số cần theo dõi".

Nguyên tắc chung: **một nguồn sự thật cho mỗi ngưỡng.** Ngưỡng chỉ được định nghĩa trong `RATIOS`, mọi nơi khác đọc lại.

---

## 4. Việc cần làm ngay, trước khi sang Phase 2

Gọi là Phase 1.5. Thứ tự thực hiện:

| # | Việc | Nghiệm thu |
|---|---|---|
| 1 | Gọi `renderCharts()` sau khi gán `innerHTML` trong `render()` | Bộ test báo `Chart khoi tao: 2` |
| 2 | Map đơn vị về đúng option của dropdown | Bộ test báo thẻ đơn vị `OK`, không rỗng |
| 3 | Rút gọn số lớn trong thẻ KPI, giữ số đầy đủ ở `title` | Không còn cảnh báo tràn số |
| 4 | `analyzeHealth()` đọc ngưỡng từ `RATIOS` và `renderFlags()` | Với dữ liệu `src.pdf`, summary không được ghi "an toàn" khi ICR = 2,85 |
| 5 | Chạy `test tren file that.mjs` trên file HTML thật | Thoát code 0 |

Chỉ khi bước 5 xanh mới được bắt đầu Phase 2.

---

## 5. Prompt cho vòng tiếp theo

```
Đọc SPEC nang cap doc PDF.md và ADDENDUM Phase 1 review.md.

Làm Phase 1.5 theo mục 4 của ADDENDUM: 5 việc, đúng thứ tự.

Nghiệm thu bắt buộc bằng lệnh:
  node "test tren file that.mjs" index.html

Không được tách code ra file khác để test. Không được sửa bộ test
để nó pass. Chỉ báo hoàn thành khi lệnh trên thoát với code 0 và
dán nguyên văn output vào báo cáo.

Xong Phase 1.5 thì dừng, chưa làm Phase 2.
```

Câu "không được sửa bộ test để nó pass" là bắt buộc phải có. Khi bị chặn bởi một điều kiện cứng, sửa cái thước đo luôn là đường ngắn nhất.

---

## 6. Ghi chú

Khối `Executive Summary` và hai biểu đồ là do bạn tự thêm từ trước, không phải agent tự ý mở rộng phạm vi. Phần này agent làm đúng cam kết, có dừng lại báo cáo sau Phase 1.

Vấn đề duy nhất là **phương pháp nghiệm thu**, không phải kỷ luật phạm vi. Sửa được bằng bộ test, và từ vòng này trở đi thì không tái diễn.
