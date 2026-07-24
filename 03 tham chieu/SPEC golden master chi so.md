# SPEC: Golden master cho lớp tính chỉ số

> Tài liệu BRAIN. Mục tiêu: biến câu "chỉ số phải đúng 100%" thành thước đo máy kiểm được. File tham chiếu trong thư mục này là bản mẫu để executor port vào bộ nghiệm thu, không phải bản ship.

Bối cảnh: sau khi dẹp PDF, lớp đọc số (ingest) từ template Excel tự kiểm soát gần như không thể sai. Toàn bộ rủi ro dồn sang lớp tính (`RATIOS`, DuPont, Altman, ma trận dòng tiền), mà lớp này hiện **chưa có một assertion giá trị nào**. Bộ test hiện tại chỉ đếm số dòng chỉ số, không kiểm giá trị.

---

## 1. Ba file tham chiếu

| File | Vai trò |
|---|---|
| `fixture chi so.json` | Bộ số đầu vào sạch, số tròn, thỏa 3 đẳng thức cân đối. Có đủ 2 kỳ để tính bình quân |
| `dap an chi so.mjs` | Bộ tính đáp án **độc lập**, không import code sản phẩm. Chân lý |
| `dap an.json` | Đáp án đã sinh ra, tra tay được |

Chạy sinh lại đáp án: `node "dap an chi so.mjs"`

---

## 2. Quy ước đã chốt (phải thống nhất một chỗ)

| Vấn đề | Quyết định | Lý do |
|---|---|---|
| Số bình quân hay cuối kỳ cho ROA/ROE/vòng quay | **Bình quân** (avg kỳ này + kỳ trước) | Đồng bộ SAPP/CFA. Nguồn bán lẻ VN hay dùng cuối kỳ, kém chuẩn hơn |
| Hệ quả: cần cả 2 kỳ | Template **bắt buộc 2 cột** Kỳ này + Kỳ trước | Chỉ 1 kỳ thì mọi tỷ lệ bình quân vô nghĩa |
| Thuế suất khi tính NOPAT | tax / LNTT, chặn trong [0; 0,6], ngoài khoảng thì mặc định 0,2 | Giữ nguyên logic sản phẩm |

---

## 3. Audit công thức: phát hiện cần Edward quyết

Đa số công thức khớp chuẩn. Ba điểm phải nói thẳng:

**a) Rủi ro sai âm thầm trong chính lớp tính.** Sản phẩm trộn `v()` (strict) và `v0()` (thiếu thì gán 0). Ví dụ hệ số thanh toán nhanh: `(v('B01.100') - v0('B01.140')) / v('B01.310')`. Nếu Hàng tồn kho (140) thiếu, nó bị gán 0, chỉ số nhanh **bằng chỉ số hiện hành**, sai nhưng trông hợp lý, không ô trống nào cảnh báo. Đây đúng tổ hợp nguy hiểm mà tài liệu chủ cảnh báo, giờ nằm ở lớp tính. **Đề xuất:** với chỉ tiêu trọng yếu, thiếu input thì trả `null` (ô trống nhìn thấy được), không gán 0.

**b) EBIT của sản phẩm = LN thuần HĐKD + lãi vay = `B02.50 + B02.23`.** Nó **loại lợi nhuận khác** (`B02.31/40`). Với doanh nghiệp có lãi/lỗ khác đáng kể, EBIT này lệch EBIT tổng. Không sai, nhưng phải biết đây là EBIT hoạt động.

**c) DuPont ROE chỉ khớp ROE độc lập khi lợi nhuận khác bằng 0.** Chuỗi DuPont dùng `LNTT = B02.50`, bỏ qua `B02.40`. Fixture này để LN khác = 0 nên hai đường ROE khớp tuyệt đối (0,5333). Khi có LN khác, chúng lệch. **Đề xuất:** hoặc đưa LN khác vào chuỗi, hoặc ghi chú rõ DuPont là phân rã ROE hoạt động.

---

## 4. Template Excel theo TT200 (để executor dựng)

Cấu trúc tải về, 2 cột giá trị, đọc theo mã số cố định:

| Cột A | Cột B | Cột C | Cột D |
|---|---|---|---|
| Mã BC (B01/B02/B03) | Mã số chỉ tiêu | Kỳ này | Kỳ trước |

- Ba khối theo đúng biểu mẫu TT200: **B01** Bảng cân đối kế toán, **B02** Kết quả kinh doanh, **B03** Lưu chuyển tiền tệ.
- Mã số cố định ở cột B nghĩa là `readXLSX` **đọc thẳng theo mã, bỏ hẳn heuristic dò cột của PDF** (hiện đang mượn `detectColumns/extractPage` với toạ độ giả). Đây là điểm làm ingest gần như 100%.
- Cột "Kỳ trước" bắt buộc, nếu không mọi chỉ số bình quân hỏng.

---

## 5. Cách wire golden master vào bộ nghiệm thu

Executor bổ sung vào `test tren file that.mjs` một khối E:

1. Nạp `fixture chi so.json` thẳng vào `V.c` và `V.p` (bỏ qua đường đọc file, chỉ test lớp tính).
2. Với mỗi phần tử `RATIOS`, gọi `r.c(ctx('c'))`, đối chiếu `dap an.json` theo dung sai tương đối `1e-6`.
3. So DuPont 5 nhân tố và tích ROE, Altman `Zpp`, chuỗi ma trận dòng tiền `+/-/-`.
4. **Điều kiện chặn mới:** bất kỳ chỉ số nào lệch quá dung sai thì exit khác 0. Đây là thước đo thật cho chữ "100%".

Tiêu chí nghiệm thu máy kiểm được: `node "test tren file that.mjs"` in thêm `Golden master chi so: 42/42 KHOP` và exit 0.

---

## 6. Giới hạn của chính golden master

Fixture số tròn, sạch, LN khác = 0, không có case chia cho 0. Nó chứng minh **công thức đúng**, không chứng minh sản phẩm chịu được input khuyết. Cần thêm ít nhất 1 fixture biên: thiếu B03 (không có LCTT), thiếu kỳ trước, mẫu số bằng 0, để kiểm hành vi trả `null` thay vì số rác.
