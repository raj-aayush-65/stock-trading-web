import { z } from 'zod';

/**
 * Auth form schemas. Kept in their own file so they are reusable and testable
 * in isolation, and so screens stay focused on rendering.
 */

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export type LoginValues = z.infer<typeof loginSchema>;

export const signupSchema = z.object({
  displayName: z.string().min(1, 'Display name is required.').max(60),
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(8, 'Use at least 8 characters.').max(72),
});

export type SignupValues = z.infer<typeof signupSchema>;
