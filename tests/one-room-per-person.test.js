import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('cùng một người không được đặt hai phòng khác nhau trùng giờ bắt đầu', async () => {
  assert.equal((await app.book({roomId: 1, owner: 'Nam', date: '2099-08-01', startTime: '09:00', endTime: '10:00', title: 'Họp Phòng Sen'})).status, 201);
  const res = await app.book({roomId: 2, owner: 'Nam', date: '2099-08-01', startTime: '09:00', endTime: '10:00', title: 'Họp Phòng Trúc trùng đầu'});
  assert.equal(res.status, 409);
  assert.ok(res.body.error);
  assert.notEqual(res.body.error, 'Phòng đã có người đặt trong giờ này');
  assert.equal((await app.listBookings()).filter((b) => b.title === 'Họp Phòng Trúc trùng đầu').length, 0);
});

test('cùng một người không được đặt hai phòng khác nhau chồng một phần giờ (lệch giờ bắt đầu)', async () => {
  assert.equal((await app.book({roomId: 1, owner: 'Nam', date: '2099-08-02', startTime: '09:00', endTime: '10:00', title: 'Họp Sen lệch'})).status, 201);
  const res = await app.book({roomId: 2, owner: 'Nam', date: '2099-08-02', startTime: '09:30', endTime: '10:30', title: 'Họp Trúc chồng một phần'});
  assert.equal(res.status, 409);
  assert.ok(res.body.error);
  assert.notEqual(res.body.error, 'Phòng đã có người đặt trong giờ này');
  assert.equal((await app.listBookings()).filter((b) => b.title === 'Họp Trúc chồng một phần').length, 0);
});

test('hai người khác nhau vẫn đặt được hai phòng khác nhau cùng khung giờ', async () => {
  assert.equal((await app.book({roomId: 1, owner: 'Nam', date: '2099-08-03', startTime: '09:00', endTime: '10:00', title: 'Lịch Nam'})).status, 201);
  const res = await app.book({roomId: 2, owner: 'Hà', date: '2099-08-03', startTime: '09:00', endTime: '10:00', title: 'Lịch Hà'});
  assert.equal(res.status, 201);
});

test('cùng một người đặt hai phòng khác nhau khung giờ liền kề thì được chấp nhận', async () => {
  assert.equal((await app.book({roomId: 1, owner: 'Nam', date: '2099-08-04', startTime: '09:00', endTime: '10:00', title: 'Ca 1'})).status, 201);
  const res = await app.book({roomId: 2, owner: 'Nam', date: '2099-08-04', startTime: '10:00', endTime: '11:00', title: 'Ca 2 liền kề'});
  assert.equal(res.status, 201);
});

test('lịch đã hủy của cùng người ở phòng khác không chặn việc đặt mới', async () => {
  assert.equal((await app.book({roomId: 1, owner: 'Nam', date: '2099-08-05', startTime: '09:00', endTime: '10:00', title: 'Lịch sẽ hủy'})).status, 201);
  const target = (await app.listBookings()).find((b) => b.title === 'Lịch sẽ hủy');
  assert.equal((await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'})).status, 200);
  const res = await app.book({roomId: 2, owner: 'Nam', date: '2099-08-05', startTime: '09:00', endTime: '10:00', title: 'Đặt lại phòng khác'});
  assert.equal(res.status, 201);
});

test('đặt lặp hằng tuần vướng lịch của chính người đặt ở phòng khác báo partialConflict và cho phép bỏ qua tuần vướng', async () => {
  assert.equal((await app.book({roomId: 1, owner: 'Nam', date: '2099-08-18', startTime: '09:00', endTime: '10:00', title: 'Lịch Sen chặn tuần 2'})).status, 201);

  const res = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-08-11',
    startTime: '09:30',
    endTime: '10:30',
    title: 'Chuỗi Phòng Trúc',
    repeatWeekly: true,
    weeks: 3,
    skipConflicts: false,
  });
  assert.equal(res.status, 409);
  assert.equal(res.body.partialConflict, true);
  assert.deepEqual(res.body.conflictDates, ['2099-08-18']);
  assert.deepEqual(res.body.availableDates, ['2099-08-11', '2099-08-25']);
  assert.notEqual(res.body.error, 'Phòng đã có người đặt trong giờ này');
  assert.equal((await app.listBookings()).filter((b) => b.title === 'Chuỗi Phòng Trúc').length, 0);

  const skipRes = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-08-11',
    startTime: '09:30',
    endTime: '10:30',
    title: 'Chuỗi Phòng Trúc',
    repeatWeekly: true,
    weeks: 3,
    skipConflicts: true,
  });
  assert.equal(skipRes.status, 201);
  assert.deepEqual(skipRes.body.dates, ['2099-08-11', '2099-08-25']);
});

test('đặt lặp hằng tuần mà mọi tuần đều vướng lịch của chính người đặt ở phòng khác bị từ chối 409', async () => {
  assert.equal((await app.book({roomId: 1, owner: 'Nam', date: '2099-09-01', startTime: '14:00', endTime: '15:00', title: 'Chặn toàn bộ 1'})).status, 201);
  assert.equal((await app.book({roomId: 1, owner: 'Nam', date: '2099-09-08', startTime: '14:00', endTime: '15:00', title: 'Chặn toàn bộ 2'})).status, 201);

  const res = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-09-01',
    startTime: '14:30',
    endTime: '15:30',
    title: 'Chuỗi bị chặn hết',
    repeatWeekly: true,
    weeks: 2,
  });
  assert.equal(res.status, 409);
  assert.notEqual(res.body.error, 'Phòng đã có người đặt trong giờ này');
  assert.equal((await app.listBookings()).filter((b) => b.title === 'Chuỗi bị chặn hết').length, 0);
});
