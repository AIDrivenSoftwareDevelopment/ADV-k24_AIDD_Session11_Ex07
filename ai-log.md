# Nhật ký giao việc — S11 Bài 07 (Một người giữ hai phòng cùng giờ)

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | Viết đặc tả `docs/specs/one-room-per-person.md` gồm ít nhất 4 tiêu chí cho quy tắc một người không giữ hai lịch Đã đặt chồng giờ dù khác phòng (có đường đúng, đường từ chối với câu lỗi khác lỗi trùng phòng, ranh giới liền kề/đã hủy, và quyết định xử lý cho đặt lặp hằng tuần). Chưa viết code hay test. | Tạo `docs/specs/one-room-per-person.md` với 6 tiêu chí rõ ràng và phương án xử lý tuần bị vướng (báo `partialConflict`, cho phép bỏ qua tuần vướng khi `skipConflicts: true`). | Đọc lại đối chiếu 3 quy tắc nghiệp vụ của đề, thấy hợp lý và thống nhất với cơ chế đặt lặp sẵn có. Commit (`5dd5e64`). |
| 2 | Dựa trên `docs/specs/one-room-per-person.md`, viết tệp test `tests/one-room-per-person.test.js` rồi dừng, chưa sửa code sản phẩm. | Tạo `tests/one-room-per-person.test.js` gồm 7 ca test (trùng giờ bắt đầu, chồng một phần giờ, khác người, liền kề, đã hủy, đặt lặp vướng 1 tuần, đặt lặp vướng hết). | Chạy `npm test` thấy 15 tests: 11 pass, 4 fail (các ca từ chối trả 201 thay vì 409; lưu `evidence/02-red-test.txt`). Commit riêng tệp test (`b33d83c`). |
| 3 | Cài đặt quy tắc kiểm tra trùng giờ theo `owner` trong `server/index.js` (và hiển thị đúng câu lỗi từ máy chủ trong hộp thoại xung đột của `src/BookingForm.jsx`) để toàn bộ test xanh. Không sửa các tệp trong `tests/`. Câu báo lỗi phải khác `"Phòng đã có người đặt trong giờ này"`. | Thêm `ownerClashStmt` kiểm tra chồng giờ theo `owner` cho cả đặt một buổi và đặt lặp trong `server/index.js`; cập nhật `BookingForm.jsx` hiển thị `result.error` trong modal xung đột. | Tự chạy `npm test` đạt 15/15 pass (`evidence/03-green-test.txt`), `git diff -- tests` trống. Commit (`9fe3029`). |
| 4 | Thử làm yếu quy tắc kiểm tra trong `server/index.js`: (1) chỉ so trùng giờ bắt đầu `start_time = ?`, và (2) dùng `<=` / `>=` (chặn luôn lịch liền kề); chạy lại `npm test` rồi khôi phục bản gốc. | Chạy lần lượt 2 bản làm yếu: bản (1) làm đỏ 3 ca test chồng một phần giờ (12 pass, 3 fail), bản (2) làm đỏ 2 ca lịch liền kề (13 pass, 2 fail). | Đọc đầu ra lỗi (`evidence/04-mutation-weak-rule.txt`), xác nhận bộ test đủ chặt để bắt cả hai dạng làm yếu, khôi phục code bằng `git checkout -- server/index.js` và kiểm lại 15/15 xanh. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 8, pass 8, fail 0` | (không có) | `2ba7702` |
| Đỏ (nếu bài có) | `npm test` | `tests 15, pass 11, fail 4` | `actual: 201, expected: 409` ở 4 ca từ chối (trùng đầu, chồng một phần, đặt lặp vướng 1 tuần, đặt lặp vướng hết) | `b33d83c` |
| Xanh | `npm test` | `tests 15, pass 15, fail 0` | (không có) | `9fe3029` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Làm yếu câu SQL kiểm tra `owner` thành chỉ so trùng giờ bắt đầu (`start_time = ?`) thay vì chồng khoảng (`start_time < ? AND end_time > ?`) | Đỏ (`tests 15, pass 12, fail 3`: rớt ca chồng một phần giờ 09:30–10:30 và 2 ca đặt lặp chồng giờ) | Xác nhận bộ test đã bắt được lỗi chồng giờ lệch phút bắt đầu, khôi phục lại câu SQL đúng (`evidence/04-mutation-weak-rule.txt`). |
| Đổi điều kiện chồng khoảng thành `start_time <= ? AND end_time >= ?` | Đỏ (`tests 15, pass 13, fail 2`: rớt 2 ca lịch liền kề 09:00–10:00 và 10:00–11:00) | Xác nhận test ranh giới liền kề hoạt động chính xác, khôi phục bản đúng và chạy lại `npm test` 15/15 xanh. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Lúc đầu hộp thoại xung đột đặt lặp ở `src/BookingForm.jsx` ghi cứng dòng *"Các ngày sau đã có lịch đặt trong khung giờ..."* thay vì đọc câu lỗi `result.error` trả về từ máy chủ, nên khi người dùng tự trùng lịch ở phòng khác trên web, thông báo chưa phân biệt rõ nguyên nhân.
- Phát hiện bằng cách nào: Đọc lại `src/BookingForm.jsx` khi đối chiếu yêu cầu *"Câu báo lỗi phải cho người dùng biết vì sao, khác với lỗi 'phòng đã có người đặt'"*.
- Đã xử lý và kiểm lại ra sao: Sửa `BookingForm.jsx` truyền và hiển thị `result.error` trong modal xung đột, build lại và bấm thử trực tiếp trên web cả hai trường hợp (đặt một buổi và đặt lặp), chụp ảnh lưu vào `evidence/`.

## 5. Giải thích bằng lời của mình

- Test nào canh quy tắc, nó gửi gì và mong gì?
  - `tests/one-room-per-person.test.js` gửi các yêu cầu `POST /api/bookings` cho cùng `owner: 'Nam'` trên `roomId: 1` và `roomId: 2`: trùng giờ bắt đầu (`09:00–10:00`), chồng một phần giờ (`09:30–10:30` vs `09:00–10:00`), đặt lặp 3 tuần vướng 1 tuần (`skipConflicts: false` mong 409 + `partialConflict: true` + `conflictDates`, rồi `skipConflicts: true` mong 201 tạo 2 buổi), và đặt lặp vướng toàn bộ (mong 409). Mọi ca từ chối đều kiểm `status === 409`, `body.error !== 'Phòng đã có người đặt trong giờ này'` và không có dòng nào bị lưu nhầm. Ba ca đường đúng/ranh giới kiểm khác `owner`, giờ liền kề (`10:00–11:00`), và lịch cũ đã hủy (`cancelled`) đều trả `201`.
- Bộ test còn chưa canh điều gì?
  - Chưa test trường hợp tên `owner` viết hoa/thường hoặc có khoảng trắng thừa (ví dụ `"nam"` vs `"Nam"`) vì hiện hệ thống đang so khớp chuỗi `owner` chính xác theo dữ liệu cố định (`Nam`, `Hà`).
