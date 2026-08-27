# Database

SQLite là nguồn dữ liệu chính. Migration 1 tạo `schema_migrations`, `tasks` và index theo thời gian dự kiến.
`scheduled_start`, `scheduled_end`, `deadline` là các cột riêng và lưu ISO 8601.

Migration 2 tạo `completion_history` để lưu riêng từng lần hoàn thành của công việc lặp lại. Quy tắc lặp được lưu dưới dạng RRULE trong `tasks.recurrence_rule`.

Migration 3 tạo `reminders`, lưu thời điểm nhắc và `notification_id` do hệ điều hành trả về. Quy tắc lặp hiện hỗ trợ hằng ngày, hằng tháng và hằng tuần theo các ngày được chọn.
