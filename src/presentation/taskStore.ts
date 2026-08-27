import { create } from 'zustand';
import type { TaskUseCases } from '../application/taskUseCases';
import type { Task } from '../domain/task';

type TaskState = {
  tasks: Task[]; loading: boolean; error: string | null;
  loadToday: (api: TaskUseCases) => Promise<void>;
  toggle: (api: TaskUseCases, task: Task) => Promise<void>;
  toggleImportant: (api: TaskUseCases, task: Task) => Promise<void>;
};

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [], loading: true, error: null,
  loadToday: async (api) => {
    set({ loading: true, error: null });
    try { set({ tasks: await api.listForDay(new Date()), loading: false }); }
    catch { set({ loading: false, error: 'Không thể tải danh sách công việc.' }); }
  },
  toggle: async (api, task) => {
    try { await api.complete(task); await get().loadToday(api); }
    catch { set({ error: 'Không thể cập nhật công việc.' }); }
  },
  toggleImportant: async (api, task) => {
    const priority = task.priority === 4 ? 2 : 4;
    set({ tasks: get().tasks.map((item) => item.id === task.id ? { ...item, priority } : item) });
    try { await api.toggleImportant(task); }
    catch {
      set({ tasks: get().tasks.map((item) => item.id === task.id ? task : item), error: 'Không thể cập nhật mức quan trọng.' });
    }
  },
}));
