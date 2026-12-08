import { z } from 'zod';

export const loginSchema = z
  .object({
    identifier: z.string().trim().min(2, 'Username or email is required.').optional(),
    email: z.string().trim().min(2, 'Username or email is required.').optional(),
    password: z.string().min(6, 'Password is required.')
  })
  .refine((data) => Boolean(data.identifier || data.email), {
    message: 'Username or email is required.',
    path: ['identifier']
  });

export const forgotPasswordSchema = z.object({
  email: z.string().email('Valid email address is required.')
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Reset token is required.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
    .regex(/[0-9]/, 'Password must include at least one number.')
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
    .regex(/[0-9]/, 'Password must include at least one number.')
});
