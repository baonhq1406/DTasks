import type { SQLiteDatabase } from 'expo-sqlite';

export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const migration1 = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM schema_migrations WHERE version = 1'
  );
  if (!migration1) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE tasks (
          id TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          description TEXT,
          status TEXT NOT NULL CHECK(status IN ('pending','completed','cancelled')),
          priority INTEGER NOT NULL CHECK(priority BETWEEN 1 AND 4),
          project_id TEXT,
          scheduled_start TEXT,
          scheduled_end TEXT,
          deadline TEXT,
          recurrence_rule TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          completed_at TEXT
        );
        CREATE INDEX tasks_scheduled_start_idx ON tasks(scheduled_start);
      `);
      await db.runAsync('INSERT INTO schema_migrations(version, applied_at) VALUES (?, ?)', 1, new Date().toISOString());
    });
  }

  const migration2 = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM schema_migrations WHERE version = 2'
  );
  if (!migration2) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE completion_history (
          id TEXT PRIMARY KEY NOT NULL,
          task_id TEXT NOT NULL,
          occurrence_start TEXT NOT NULL,
          completed_at TEXT NOT NULL,
          FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE
        );
        CREATE INDEX completion_history_task_idx ON completion_history(task_id, completed_at);
      `);
      await db.runAsync('INSERT INTO schema_migrations(version, applied_at) VALUES (?, ?)', 2, new Date().toISOString());
    });
  }

  const migration3 = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM schema_migrations WHERE version = 3'
  );
  if (!migration3) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE reminders (
          id TEXT PRIMARY KEY NOT NULL,
          task_id TEXT NOT NULL,
          remind_at TEXT NOT NULL,
          notification_id TEXT NOT NULL,
          created_at TEXT NOT NULL,
          FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE
        );
        CREATE INDEX reminders_task_idx ON reminders(task_id, remind_at);
      `);
      await db.runAsync('INSERT INTO schema_migrations(version, applied_at) VALUES (?, ?)', 3, new Date().toISOString());
    });
  }
}
