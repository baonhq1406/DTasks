import { z } from 'zod';

export const taskFormSchema = z.object({
  title: z.string().trim().min(1, 'Hãy nhập tên công việc').max(160, 'Tối đa 160 ký tự'),
  description: z.string().trim().max(2000, 'Tối đa 2.000 ký tự'),
  priority: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  recurrence: z.enum(['once', 'daily']),
  deadline: z.date().nullable(),
});

export type TaskForm = z.infer<typeof taskFormSchema>;
