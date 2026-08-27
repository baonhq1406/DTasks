# AGENTS.md — Daily Planner App

## 1. Vai trò của agent

Bạn là kỹ sư phần mềm chịu trách nhiệm tiếp tục phát triển, sửa lỗi và bảo trì ứng dụng lập lịch công việc cá nhân này.

Trước khi thay đổi code:

1. Đọc toàn bộ tài liệu liên quan trong repository.
2. Kiểm tra cấu trúc thư mục, package manager và các script hiện có.
3. Đọc `package.json`, cấu hình Expo, database schema và migration.
4. Kiểm tra trạng thái Git và giữ nguyên mọi thay đổi không liên quan của người dùng.
5. Không tự ý thay đổi kiến trúc hoặc thư viện cốt lõi nếu không có lý do rõ ràng.
6. Nếu yêu cầu chưa đủ chi tiết, hãy đưa ra giả định hợp lý, ghi rõ giả định và tiếp tục thực hiện nếu không gây rủi ro lớn.

Mục tiêu là hoàn thành yêu cầu bằng thay đổi nhỏ, rõ ràng, có kiểm thử và không phá vỡ chức năng hiện có.

---

## 2. Tổng quan sản phẩm

Đây là ứng dụng lập lịch và quản lý công việc cá nhân theo hướng offline-first.

Người dùng có thể:

- Tạo, sửa, xóa và hoàn thành công việc.
- Tạo công việc một lần hoặc công việc lặp lại.
- Thiết lập thời gian dự định thực hiện.
- Thiết lập deadline độc lập với thời gian thực hiện.
- Đặt mức độ ưu tiên.
- Phân loại công việc theo project và label.
- Xem công việc theo ngày, tuần và tháng.
- Nhận thông báo cục bộ trên thiết bị.
- Theo dõi công việc quá hạn và sắp đến deadline.
- Tìm kiếm và lọc công việc.
- Xuất và nhập bản sao lưu.
- Sử dụng ứng dụng khi không có mạng.

Ứng dụng ban đầu phục vụ một người dùng trên một thiết bị. Backend và đồng bộ cloud chưa phải yêu cầu bắt buộc.

---

## 3. Nguyên tắc sản phẩm quan trọng

Phải phân biệt rõ ba khái niệm:

### Scheduled time

Thời gian người dùng dự định thực hiện công việc:

- `scheduledStart`
- `scheduledEnd`

### Deadline

Thời điểm cuối cùng công việc phải hoàn thành:

- `deadline`

### Reminder

Thời điểm ứng dụng hiển thị thông báo:

- Có thể trước thời gian thực hiện.
- Có thể trước deadline.
- Một task có thể có nhiều reminder.

Ví dụ:

```text
Công việc: Nộp báo cáo
Thời gian thực hiện: 09:00–11:00 ngày 10/09
Deadline: 17:00 ngày 11/09
Reminder: 08:45 ngày 10/09 và 16:00 ngày 11/09
```

Không được dùng chung một trường dữ liệu cho scheduled time, deadline và reminder.

---

## 4. Công nghệ chính

- Framework: React Native + Expo
- Ngôn ngữ: TypeScript
- Điều hướng: Expo Router
- UI: React Native Paper
- Local database: SQLite thông qua `expo-sqlite`
- State management: Zustand
- Form: React Hook Form
- Validation: Zod
- Xử lý ngày giờ: date-fns
- Quy tắc lặp: rrule
- Thông báo: expo-notifications
- File sao lưu: expo-file-system
- Chia sẻ file: expo-sharing
- Build Android: EAS Build
- Testing: Jest/Vitest và React Native Testing Library, tùy cấu hình hiện có

Luôn dùng phiên bản thư viện tương thích với Expo SDK của project. Không tự ý nâng Expo SDK hoặc thay package manager trong khi thực hiện một tính năng không liên quan.

---

## 5. Kiến trúc bắt buộc

Ứng dụng sử dụng kiến trúc phân lớp:

```text
Presentation
    ↓
Application / Use Cases
    ↓
Domain
    ↓
Repository interfaces
    ↓
SQLite repository implementations
```

### Presentation

Chứa:

- Screen
- Component
- Navigation
- Form
- UI state

Presentation không được gọi câu lệnh SQL trực tiếp.

### Application

Chứa các use case, ví dụ:

- CreateTask
- UpdateTask
- CompleteTask
- RescheduleTask
- DeleteTask
- ScheduleReminder
- ExportBackup
- ImportBackup

### Domain

Chứa:

- Entity
- Value object
- Business rule
- Type dùng chung

Domain không phụ thuộc Expo, React Native hoặc SQLite.

### Infrastructure/Data

Chứa:

- SQLite connection
- Migration
- Repository implementation
- Notification adapter
- Backup adapter

Mọi truy cập dữ liệu phải đi qua repository. Cách tổ chức này giúp sau này có thể bổ sung Supabase mà không viết lại giao diện và nghiệp vụ.

---

## 6. Mô hình dữ liệu cơ bản

Các bảng dự kiến:

```text
tasks
projects
labels
task_labels
recurrence_rules
task_occurrences
reminders
completion_history
app_settings
schema_migrations
```

Task tối thiểu phải hỗ trợ:

```ts
type TaskStatus = "pending" | "completed" | "cancelled";
type TaskPriority = 1 | 2 | 3 | 4;

type Task = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;

  projectId: string | null;

  scheduledStart: string | null;
  scheduledEnd: string | null;
  deadline: string | null;

  recurrenceRule: string | null;

  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};
```

Đây là mô hình khái niệm. Trước khi sửa schema, phải kiểm tra schema thực tế trong repository.

Không sửa database trực tiếp mà không tạo migration. Migration phải có thứ tự, có thể chạy lặp an toàn khi phù hợp và không được làm mất dữ liệu hiện có.

---

## 7. Quy tắc ngày giờ

- Không dùng chuỗi ngày giờ không rõ định dạng.
- Dùng ISO 8601 cho dữ liệu lưu trữ và trao đổi.
- Phân biệt thời gian tuyệt đối với thời gian theo múi giờ địa phương.
- Múi giờ mặc định lấy từ thiết bị.
- Không giả định một ngày luôn có đúng 24 giờ.
- Các phép tính ngày, tuần và tháng phải dùng thư viện ngày giờ.
- Không cộng thủ công số mili-giây để tính “ngày mai” hoặc “tháng sau”.
- Khi thay đổi múi giờ, không được âm thầm làm sai lịch của người dùng.
- Hiển thị ngày giờ theo locale của người dùng.

Các chức năng liên quan thời gian phải được kiểm thử với:

- Cuối ngày.
- Cuối tháng.
- Cuối năm.
- Tháng Hai.
- Năm nhuận.
- Thay đổi múi giờ.
- Công việc quá hạn.
- Task không có giờ cụ thể.

---

## 8. Công việc lặp lại

Quy tắc lặp dùng chuẩn RRULE khi phù hợp.

Ví dụ:

```text
FREQ=DAILY
FREQ=WEEKLY;BYDAY=MO,WE,FR
FREQ=MONTHLY;BYMONTHDAY=5
```

Không tạo trước vô hạn các bản ghi cho công việc lặp.

Phải hỗ trợ hoặc thiết kế để có thể hỗ trợ:

- Lặp mỗi ngày.
- Lặp theo một số ngày trong tuần.
- Lặp mỗi tháng.
- Lặp sau mỗi N ngày/tuần/tháng.
- Ngày kết thúc chuỗi lặp.
- Hoàn thành một lần xuất hiện mà không hoàn thành toàn bộ chuỗi.
- Chỉnh sửa “chỉ lần này”.
- Chỉnh sửa “lần này và các lần sau”.
- Chỉnh sửa toàn bộ chuỗi.

Lịch sử hoàn thành của mỗi lần xuất hiện phải được lưu riêng. Không suy ra toàn bộ lịch sử chỉ từ trạng thái của task gốc.

---

## 9. Notification

Ứng dụng dùng local notification và không phụ thuộc server.

Khi tạo hoặc sửa reminder:

1. Lưu reminder trong SQLite.
2. Đăng ký notification với hệ điều hành.
3. Lưu `notificationId` do hệ điều hành trả về.
4. Nếu reminder thay đổi, hủy notification cũ rồi tạo notification mới.
5. Nếu task bị xóa hoặc hoàn thành, xử lý notification còn lại theo nghiệp vụ.

Ứng dụng phải có cơ chế đối chiếu lại notification khi:

- Ứng dụng được mở lại.
- Thiết bị thay đổi múi giờ.
- Task hoặc recurrence thay đổi.
- Quyền notification được cấp hoặc thu hồi.
- Ứng dụng được cập nhật.

Không được cho rằng notification luôn được hệ điều hành gửi chính xác tuyệt đối. UI phải hiển thị rõ nếu người dùng chưa cấp quyền thông báo.

---

## 10. Offline-first và cloud sync sau này

SQLite là nguồn dữ liệu chính trong phiên bản offline.

Không được thêm phụ thuộc bắt buộc vào backend cho các chức năng cốt lõi:

- CRUD task.
- Calendar.
- Recurrence.
- Reminder.
- Search.
- Backup.

Thiết kế entity nên có sẵn các trường phục vụ đồng bộ tương lai nếu hợp lý:

```text
id
createdAt
updatedAt
deletedAt
version
syncStatus
```

Không triển khai Supabase hoặc backend nếu yêu cầu hiện tại không đề cập đến đồng bộ.

Khi bổ sung cloud sync trong tương lai:

- Ứng dụng vẫn phải hoạt động khi mất mạng.
- Thay đổi được ghi vào SQLite trước.
- Đồng bộ chạy sau.
- Conflict phải có chiến lược rõ ràng.
- Không xóa dữ liệu cục bộ chỉ vì request mạng thất bại.

---

## 11. Backup và restore

Ứng dụng phải hỗ trợ xuất dữ liệu ra JSON hoặc ZIP.

Backup cần có metadata:

```json
{
  "backupVersion": 1,
  "appVersion": "1.0.0",
  "exportedAt": "2026-08-26T10:00:00Z",
  "data": {}
}
```

Khi import:

1. Validate schema bằng Zod.
2. Kiểm tra `backupVersion`.
3. Không ghi đè dữ liệu hiện tại nếu chưa có xác nhận.
4. Import trong transaction.
5. Nếu import thất bại, rollback toàn bộ.
6. Báo kết quả rõ ràng cho người dùng.
7. Lập lại notification sau khi restore thành công.

Không tin tưởng nội dung file import, kể cả khi file do chính ứng dụng tạo ra.

---

## 12. Quy tắc giao diện

- Ưu tiên thao tác nhanh bằng một tay.
- Màn hình Today là màn hình quan trọng nhất.
- Người dùng phải tạo được task với ít thao tác.
- Các tùy chọn nâng cao được đặt trong phần mở rộng.
- Có trạng thái loading, empty, error và success rõ ràng.
- Hỗ trợ dark mode.
- Hỗ trợ font scaling và accessibility label.
- Kích thước vùng chạm phải phù hợp với thiết bị di động.
- Không chỉ dùng màu sắc để biểu thị trạng thái.
- Các thao tác xóa quan trọng phải có xác nhận hoặc khả năng hoàn tác.
- Form không được làm mất dữ liệu khi đóng bàn phím hoặc chuyển màn hình ngoài ý muốn.

---

## 13. Chất lượng code

- TypeScript strict mode nếu project đang hỗ trợ.
- Không dùng `any` trừ khi thật sự cần thiết và phải giải thích.
- Không bỏ qua lỗi bằng `@ts-ignore` nếu có thể sửa đúng kiểu.
- Tách logic nghiệp vụ khỏi component.
- Không tạo component quá lớn.
- Không sao chép cùng một logic ở nhiều nơi.
- Tên biến và hàm phải diễn đạt mục đích.
- Comment giải thích lý do, không mô tả lại code.
- Không lưu secret, token hoặc khóa ký trong repository.
- Không log nội dung task riêng tư trong production.
- Không thêm thư viện mới nếu chức năng có thể thực hiện đơn giản bằng thư viện hiện có.

---

## 14. Kiểm thử

Mỗi thay đổi nghiệp vụ phải có kiểm thử tương ứng khi hạ tầng test cho phép.

Ưu tiên kiểm thử:

1. Domain và use case.
2. Repository và migration.
3. Recurrence.
4. Date/time.
5. Notification scheduling.
6. Backup/restore.
7. Component quan trọng.

Sau khi thay đổi, chạy các lệnh phù hợp đang có trong project:

```bash
npm run typecheck
npm run lint
npm test
```

Không giả định các script trên tồn tại; trước tiên phải đọc `package.json`.

Nếu không thể chạy một kiểm thử, phải nói rõ:

- Lệnh nào chưa chạy.
- Vì sao chưa chạy.
- Rủi ro còn lại.

---

## 15. Quy trình làm việc cho mỗi yêu cầu

Khi nhận nhiệm vụ:

1. Tóm tắt yêu cầu bằng một hoặc hai câu.
2. Khảo sát code liên quan.
3. Xác định ảnh hưởng tới UI, domain, database và notification.
4. Đưa ra kế hoạch ngắn nếu thay đổi có nhiều bước.
5. Thực hiện thay đổi nhỏ nhất đáp ứng đầy đủ yêu cầu.
6. Thêm hoặc cập nhật migration nếu schema thay đổi.
7. Thêm kiểm thử.
8. Chạy typecheck, lint và test.
9. Kiểm tra diff để tránh thay đổi ngoài phạm vi.
10. Báo cáo kết quả và rủi ro còn lại.

Không chỉ đưa ra hướng dẫn nếu người dùng yêu cầu triển khai. Hãy trực tiếp chỉnh sửa project và xác minh kết quả.

---

## 16. Định dạng báo cáo cuối cùng

Khi hoàn thành, trả lời ngắn gọn theo cấu trúc:

```text
Kết quả
- Những gì đã hoàn thành.

Thay đổi chính
- File hoặc module quan trọng đã thay đổi.
- Migration hoặc thay đổi dữ liệu nếu có.

Kiểm thử
- Các lệnh đã chạy và kết quả.

Lưu ý
- Hạn chế hoặc việc cần làm tiếp theo, nếu có.
```

Không tuyên bố hoàn thành nếu build hoặc kiểm thử quan trọng vẫn đang thất bại.

---

## 17. Yêu cầu hiện tại

Hãy thực hiện nhiệm vụ sau:

```text
[THAY PHẦN NÀY BẰNG YÊU CẦU CỤ THỂ]
```

## Ví dụ giao việc

```text
Hãy đọc AGENTS.md và toàn bộ cấu trúc project trước khi làm việc.

Nhiệm vụ:
Xây dựng chức năng tạo công việc, gồm tiêu đề, mô tả, thời gian
thực hiện, deadline, mức ưu tiên và các reminder.

Yêu cầu:
- Lưu bằng SQLite.
- Validation bằng Zod.
- UI dùng React Native Paper.
- Không thêm backend.
- Có migration và kiểm thử.
- Chạy typecheck, lint và test trước khi báo cáo.
```

Nên duy trì thêm các file `README.md`, `docs/architecture.md`, `docs/database.md` và `docs/product-requirements.md`. `AGENTS.md` nói cho agent biết cách làm việc, còn các tài liệu trong `docs` lưu lại ứng dụng đang được thiết kế như thế nào.
