// src/app/api/v1/users/user.validation.ts

import { AppError } from '@/lib/utils/app-errors';
import { z } from 'zod';

// Base schema for common user properties
const userBaseSchema = z.object({
  firstName: z.string()
    .min(2, "First name must be at least 2 characters long")
    .max(50, "First name cannot exceed 50 characters")
    .trim()
    .optional(),
  lastName: z.string()
    .min(2, "Last name must be at least 2 characters long")
    .max(50, "Last name cannot exceed 50 characters")
    .trim()
    .optional(),
  email: z.string()
    .email("Invalid email format")
    .max(100, "Email cannot exceed 100 characters")
    .toLowerCase(),
  password: z.string()
    .min(8, "Password must be at least 8 characters long")
    .max(255, "Password cannot exceed 255 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
  phone: z.string()
    .regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format (E.164 recommended)")
    .optional()
    .or(z.literal('')),
  role: z.enum(['user', 'admin', 'moderator']).default('user').optional(),
  isActive: z.boolean().default(true).optional(),
});

export const createUserSchema = userBaseSchema.extend({
//   firstName: userBaseSchema.shape.firstName.nonempty("First name is required"),
//   lastName: userBaseSchema.shape.lastName.nonempty("Last name is required"),
  email: userBaseSchema.shape.email.nonempty("Email is required"),
  password: userBaseSchema.shape.password.nonempty("Password is required"),
});

export const updateUserSchema = userBaseSchema.partial();

export const userIdSchema = z.string().uuid("Invalid user ID format (must be UUID)");

export const getUsersQuerySchema = z.object({
  limit: z.string().optional().default('10').transform(Number).pipe(z.number().int().min(1)),
  page: z.string().optional().default('1').transform(Number).pipe(z.number().int().min(1)),
  email: z.string().email("Invalid email format for query").optional(),
  role: z.enum(['user', 'admin', 'moderator']).optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'email', 'firstName']).default('createdAt').optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc').optional(),
}).partial();


function validateData<T extends z.ZodSchema>(schema: T, data: unknown): z.infer<T> {
  try {
    return schema.parse(data);
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      const errors = error.errors.map(err => ({
        path: err.path.join('.'),
        message: err.message,
      }));
      throw new AppError("Validation failed", 400, errors);
    }
    throw error;
  }
}

export function validateCreateUser(data: unknown) {
  return validateData(createUserSchema, data);
}

export function validateUpdateUser(data: unknown) {
  return validateData(updateUserSchema, data);
}

export function validateUserId(id: string) {
  return validateData(userIdSchema, id);
}

export function validateGetUsersQuery(query: unknown) {
  return validateData(getUsersQuerySchema, query);
}