import { taskFormSchema } from '../taskFormSchema';

const validForm = () => ({
  title: 'Nộp báo cáo',
  description: '',
  priority: 3 as const,
  recurrence: 'once' as const,
  deadline: new Date('2026-08-27T17:00:00+07:00'),
});

test('accepts a task with an optional deadline', () => {
  expect(taskFormSchema.safeParse(validForm()).success).toBe(true);
});

test('accepts a daily recurring task', () => {
  expect(taskFormSchema.safeParse({ ...validForm(), recurrence: 'daily' }).success).toBe(true);
});

test('accepts a simple task without scheduling options', () => {
  expect(taskFormSchema.safeParse({ ...validForm(), deadline: null }).success).toBe(true);
});
