# Giải trình & Kết quả kiểm tra — S11 Bài 07 (Một người giữ hai phòng cùng giờ)

## 1. Quyết định xử lý khi đặt lặp hằng tuần bị vướng lịch của chính người đặt

Chi tiết được ghi trong `docs/specs/one-room-per-person.md`:
- Khi đặt lặp (`repeatWeekly: true`), mỗi tuần dự kiến được kiểm tra đồng thời cả trùng phòng (`roomId`) lẫn trùng người đặt (`owner`).
- Nếu **một số tuần** bị vướng lịch khác của chính người đặt và `skipConflicts = false`: trả `409` với `partialConflict: true`, `conflictDates`, `ownerConflictDates`, `availableDates` và câu lỗi `"Bạn đã có lịch đặt ở phòng khác ở một số tuần được chọn"`, chưa lưu buổi nào để người dùng xác nhận trên hộp thoại.
- Nếu người dùng chọn tiếp tục (`skipConflicts = true`): bỏ qua các tuần bị vướng, chỉ tạo lịch cho các tuần còn trống (`201`).
- Nếu **tất cả các tuần** đều bị vướng: trả `409` với `"Bạn đã có lịch đặt ở phòng khác trong tất cả các tuần được chọn"`, không lưu gì.

## 2. Kết quả thử làm yếu quy tắc

- **Làm yếu 1 (chỉ so giờ bắt đầu `start_time = ?`):** `npm test` đỏ ngay với **3 ca trượt** (ca đặt đơn chồng một phần giờ `09:30–10:30` và 2 ca đặt lặp chồng giờ `09:30–10:30`, `14:30–15:30`).
- **Làm yếu 2 (dùng `<=` và `>=`):** `npm test` đỏ ngay với **2 ca trượt** (các ca lịch liền kề `09:00–10:00` và `10:00–11:00`).
- Đầu ra đầy đủ lưu tại `evidence/04-mutation-weak-rule.txt`. Không có lỗ hổng nào sót qua bộ test.

## 3. Kiểm tra thực tế trên giao diện web

Dữ liệu khởi tạo đã có lịch của `Nam` tại **Phòng Sen** ngày `14/12/2026` khung `09:00–10:00`:
1. **Đặt một buổi bị từ chối:** Chọn **Phòng Trúc**, ngày `14/12/2026`, khung `09:30–10:30`, bấm `Đặt phòng` → máy chủ trả `409`, giao diện hiện thông báo *"Bạn đã có lịch đặt ở phòng khác trong khung giờ này"*. Ảnh chụp: `evidence/web-single-owner-conflict.png`.
2. **Đặt lặp hằng tuần bị vướng:** Chọn **Phòng Trúc**, ngày bắt đầu `07/12/2026`, khung `09:30–10:30`, tích `Lặp hằng tuần` `3` tuần (tuần thứ 2 rơi vào `14/12/2026`), bấm `Đặt phòng` → hiện hộp thoại *"Trùng lịch một số tuần"* ghi rõ *"Bạn đã có lịch đặt ở phòng khác ở một số tuần được chọn (09:30–10:30): 14/12/2026"*, cho phép chọn `Hủy thao tác` hoặc `Đặt các tuần còn trống`. Ảnh chụp: `evidence/web-recurring-owner-conflict.png`.
