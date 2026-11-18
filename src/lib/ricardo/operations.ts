import { z } from 'zod';
import { collections } from './model';
export const operationSchema = z.object({collection:z.enum(collections),action:z.enum(['save','delete','finalize','receive','convert']),id:z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/).optional(),data:z.record(z.unknown()).optional()}).strict();
