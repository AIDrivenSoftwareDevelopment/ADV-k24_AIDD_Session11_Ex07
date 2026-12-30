# Đặc tả: Một người không giữ hai phòng cùng giờ

## Bối cảnh

Hiện tại người dùng (ví dụ `Nam`) có thể đặt đồng thời Phòng Sen và Phòng Trúc trong cùng khung giờ, gây giữ chỗ dư thừa khiến người khác không đặt được phòng.

## Quy tắc nghiệp vụ

1. Một người (`owner`) không được giữ hai lịch đang ở trạng thái `Đã đặt` (`status = 'booked'`) có khung giờ chồng lấn (`start_time < endTime` và `end_time > startTime`) trong cùng một ngày, dù khác phòng.
2. Lịch liền kề (ví dụ `09:00–10:00` và `10:00–11:00`) và lịch đã hủy (`status = 'cancelled'`) không bị tính là chồng giờ.
3. Quy tắc áp dụng cho cả đặt một buổi lẫn đặt lặp hằng tuần (`repeatWeekly: true`):
   - **Quyết định xử lý tuần bị vướng khi đặt lặp:** Coi các tuần mà người đặt đã giữ phòng khác chồng giờ là ngày bị trùng (`conflictDates`, ghi kèm `ownerConflictDates` để phân biệt rõ nguyên nhân).
   - Nếu **tất cả** các tuần đều bị vướng: trả `409` kèm câu lỗi rõ lý do người đặt đã có lịch trùng giờ ở phòng khác (hoặc phòng đã có người đặt), không lưu lịch nào.
   - Nếu **một số** tuần bị vướng và `skipConflicts` là `false`: trả `409` với `partialConflict: true`, `conflictDates`, `availableDates` và thông báo rõ rằng người đặt đã có lịch trùng giờ ở phòng khác ở các tuần đó, chưa lưu buổi nào để người dùng xác nhận.
   - Nếu `skipConflicts` là `true`: bỏ qua các tuần bị vướng và chỉ tạo lịch cho các tuần còn trống (`201`).
4. Câu báo lỗi khi người đặt trùng giờ ở phòng khác phải cho người dùng biết rõ nguyên nhân (ví dụ: `"Bạn đã có lịch đặt ở phòng khác trong khung giờ này"`), **khác hẳn** với lỗi trùng phòng `"Phòng đã có người đặt trong giờ này"`.

## Tiêu chí chấp nhận

1. **Đường từ chối (đặt một buổi chồng giờ khác phòng):** `Nam` đã đặt Phòng Sen `09:00–10:00` ngày `2099-08-01`; khi `Nam` đặt Phòng Trúc `09:30–10:30` cùng ngày → máy chủ trả `409`, `body.error` khác `"Phòng đã có người đặt trong giờ này"` và nêu rõ do người đặt đã có lịch trùng giờ; không có lịch mới nào được lưu.
2. **Đường đúng (khác người đặt cùng giờ khác phòng):** `Nam` đã đặt Phòng Sen `09:00–10:00` ngày `2099-08-02`; `Hà` đặt Phòng Trúc `09:00–10:00` cùng ngày → trả `201` và lưu thành công.
3. **Ranh giới liền kề (cùng người, khác phòng):** `Nam` đã đặt Phòng Sen `09:00–10:00` ngày `2099-08-03`; `Nam` đặt Phòng Trúc `10:00–11:00` cùng ngày → trả `201` và lưu thành công.
4. **Ranh giới lịch đã hủy (cùng người, khác phòng):** `Nam` đặt Phòng Sen `09:00–10:00` ngày `2099-08-04` rồi hủy (`status = 'cancelled'`); sau đó `Nam` đặt Phòng Trúc `09:00–10:00` cùng ngày → trả `201` và lưu thành công.
5. **Đặt lặp hằng tuần vướng lịch của chính người đặt ở phòng khác:** `Nam` đã đặt Phòng Sen `09:00–10:00` ngày `2099-08-18`; `Nam` đặt lặp Phòng Trúc `09:30–10:30` trong 3 tuần bắt đầu từ `2099-08-11` (`skipConflicts: false`) → trả `409`, `partialConflict: true`, `conflictDates: ['2099-08-18']`, `availableDates: ['2099-08-11', '2099-08-25']`, câu lỗi nêu rõ người đặt đã có lịch trùng giờ và không lưu buổi nào; khi gửi lại với `skipConflicts: true` → trả `201`, tạo đúng 2 buổi `['2099-08-11', '2099-08-25']`.
6. **Đặt lặp hằng tuần mà mọi tuần đều vướng lịch của chính người đặt:** `Nam` đã giữ Phòng Sen cả 2 tuần `2099-09-01` và `2099-09-08` khung `14:00–15:00`; `Nam` đặt lặp Phòng Trúc cùng khung 2 tuần đó → trả `409` kèm câu lỗi nêu rõ người đặt đã có lịch trùng giờ, không lưu buổi nào.
