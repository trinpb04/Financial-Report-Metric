# SPEC: Độ bền readXLSX với file Excel bẩn

> Tài liệu BRAIN. Kết quả đo trực tiếp trên `readXLSX` của sản phẩm với một fixture mô phỏng lỗi người dùng điền template. File tham chiếu để executor port, không phải bản ship.

## 1. Cách đo

Dựng `fixture dirty.xlsx` gồm 12 tình huống bẩn thực tế, nạp qua chính hàm `readXLSX`, đối chiếu `dap an dirty.json`. Phân loại kết quả thành: **đúng**, **sai âm thầm** (trả ra số khác kỳ vọng, nguy hiểm), **mất** (trả null, an toàn vì nhìn thấy được).

## 2. Kết quả: 11 đúng, 1 sai âm thầm, 1 mất an toàn

`readXLSX` bền hơn dự đoán. Xử lý đúng:

| Tình huống bẩn | Kết quả |
|---|---|
| Số text dấu chấm nghìn VN `180.220.100.000` | Đúng |
| Số text dấu phẩy thập phân `12,5` | Đúng |
| VN đầy đủ `1.250.000,00` | Đúng |
| Âm trong ngoặc text `(12.400.000.000)` | Đúng (parseNumStrict) |
| Khoảng trắng thừa `  B01  ` | Đúng (đã trim) |
| Mã là số thay vì chuỗi | Đúng |
| Đảo thứ tự báo cáo, thừa dòng tiêu đề, dòng trống | Đúng (khớp theo cặp st+mã) |
| Rác phi số `N/A`, `-`, `15%` | Trả null, an toàn |
| Hậu tố đơn vị `300 tỷ` | Trả null, an toàn (mất dữ liệu, thấy được) |

## 3. Lỗ hổng duy nhất phải vá: Excel ép ô giá trị thành NGÀY

**Bằng chứng đếm được:** ô giá trị bị Excel auto-format thành ngày (`01/01/2025`). SheetJS `raw:true` trả về **số serial 45658**. Dòng 1807 của `readXLSX`:

```js
const v0 = typeof row[2] === 'number' ? row[2] : parseNumStrict(String(row[2]));
```

`typeof 45658 === 'number'` là true, nên dùng thẳng 45658 làm giá trị tài chính. **Sai âm thầm:** một ngày biến thành số 45.658, trông hợp lý, không cảnh báo, đi thẳng vào chỉ số.

Rủi ro thực tế: người dùng gõ `1-2`, `5/10`, hoặc số bị Excel hiểu nhầm, ô thành định dạng Date.

### Cách vá (đã kiểm chứng)

Đọc workbook với `cellDates: true`:

```js
const wb = XLSX.read(buf, { type: 'array', cellDates: true });
```

Khi đó ô ngày trả về **Date object** (không phải number), rơi xuống nhánh `parseNumStrict(String(date))`, chuỗi ngày không khớp `/^[\d.,]+$/` nên trả **null**. Số thường vẫn nguyên. Một tham số, đóng đúng lỗ hổng.

## 4. Ghi chú phụ: B01.137 không phải field, không phải lỗi parser

`FIELDS` nhảy từ mã 131 sang 140, **không định nghĩa 137** (dự phòng phải thu khó đòi). Nên "THIEU B01.137" báo suốt các vòng test PDF **không phải parser đọc trượt**, mà là chỉ tiêu tool không hỗ trợ. Không chỉ số nào dùng 137 nên vô hại. Nên bỏ 137 khỏi bảng đáp án PDF trong `test tren file that.mjs` để hết bị nhầm là lỗi (hoặc thêm 137 vào FIELDS nếu muốn hỗ trợ).

## 5. Wiring nghiệm thu

Executor thêm khối vào `test tren file that.mjs`:

1. Nạp `03 tham chieu/fixture dirty.xlsx` qua `readXLSX`.
2. Đối chiếu `03 tham chieu/dap an dirty.json`.
3. **Điều kiện chặn:** không được có ô nào trả ra SỐ khác kỳ vọng (sai âm thầm). Đặc biệt `B01.240` phải là `null`.
4. In `Excel ban: N/N KHOP`. Lệch thì exit khác 0.

## 6. Giới hạn của chính fixture này

12 case là các lỗi phổ biến, không phủ hết: ô công thức trả lỗi `#REF!`, file nhiều sheet trùng mã, mã viết sai chính tả nhưng gần đúng, cột bị chèn lệch. Đây là mẫu đại diện, không phải bằng chứng bền tuyệt đối.
