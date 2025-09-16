// src/app/api/v1/users/user.types.ts

// This type should ideally be inferred from your database schema (e.g., Prisma model)
// For this example, we'll define it manually.
export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: 'user' | 'admin' | 'moderator';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserPayload {
  firstName: string;
  lastName: string;
  email: string;
  password?: string; // Password will be hashed by service layer
  phone?: string;
  role?: 'user' | 'admin' | 'moderator';
  isActive?: boolean;
}

export interface UpdateUserPayload {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
  phone?: string;
  role?: 'user' | 'admin' | 'moderator';
  isActive?: boolean;
}

export interface GetUsersQueryParams {
  limit?: number;
  page?: number;
  email?: string;
  role?: 'user' | 'admin' | 'moderator';
  sortBy?: 'createdAt' | 'updatedAt' | 'email' | 'firstName';
  sortOrder?: 'asc' | 'desc';
}