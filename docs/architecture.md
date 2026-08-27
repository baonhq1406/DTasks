# Architecture

Luồng phụ thuộc: Presentation → Application → Domain/Repository interface → SQLite implementation.
UI không truy cập SQL trực tiếp. `TaskUseCases` điều phối nghiệp vụ; `SQLiteTaskRepository` là adapter lưu trữ.
