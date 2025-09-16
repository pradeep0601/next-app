/* eslint-disable @typescript-eslint/no-unused-vars */
// src/app/api/v1/users/user.service.ts

import { db } from '@/lib/db'; // Our in-memory database
import { AppError } from '@/lib/utils/app-errors';
import { User, CreateUserPayload, UpdateUserPayload, GetUsersQueryParams } from './user.types';

// In a real app, you'd use bcrypt or similar for password hashing
// For this example, we'll just prepend a dummy hash prefix
const hashPassword = (password: string): string => `$2a$10$DUMMYHASH${password}`;
//const comparePassword = (plain: string, hashed: string): boolean => hashed.endsWith(plain); // Super insecure for demo!

class UserService {
  async getAllUsers(query: GetUsersQueryParams): Promise<User[]> {
    let users = await db.user.findMany();

    // Apply filtering
    if (query.email) {
      users = users.filter(u => u.email.includes(query.email!));
    }
    if (query.role) {
      users = users.filter(u => u.role === query.role);
    }

    // Apply sorting
    if (query.sortBy) {
      const sortField = query.sortBy;
      users.sort((a, b) => {
        const valA = a[sortField] || '';
        const valB = b[sortField] || '';

        if (valA < valB) return query.sortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return query.sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
    }

    // Apply pagination
    const limit = query.limit || 10;
    const page = query.page || 1;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;

    return users.slice(startIndex, endIndex);
  }

  async getUserById(id: string): Promise<User | undefined> {
    const user = await db.user.findUnique({ id });
    return user;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async createUser(userData: any): Promise<User> {
    const existingUser = await db.user.findUnique({ email: userData.email });
    if (existingUser) {
      throw new AppError('User with this email already exists', 409);
    }

    const passwordHash = userData.password ? hashPassword(userData.password) : '';

    const newUser = await db.user.create({
      firstName: userData.firstName,
      lastName: userData.lastName,
      email: userData.email,
      passwordHash: passwordHash,
      phone: userData.phone,
      role: userData.role || 'user',
      isActive: userData.isActive ?? true,
    });
    // Omit sensitive data like passwordHash before returning
    const { passwordHash: _, ...userWithoutHash } = newUser;
    return userWithoutHash as User;
  }

  async updateUser(id: string, updates: UpdateUserPayload): Promise<User | undefined> {
    const user = await db.user.findUnique({ id });
    if (!user) {
      return undefined; // Or throw AppError('User not found', 404);
    }

    // If password is being updated, hash it
    if (updates.password) {
      updates.password = hashPassword(updates.password);
    }

    const updatedUser = await db.user.update({ id }, {
      firstName: updates.firstName,
      lastName: updates.lastName,
      email: updates.email,
      passwordHash: updates.password, // Use hashed password
      phone: updates.phone,
      role: updates.role,
      isActive: updates.isActive,
    });
    if (updatedUser) {
      const { passwordHash: _, ...userWithoutHash } = updatedUser;
      return userWithoutHash as User;
    }
    return undefined;
  }

  async deleteUser(id: string): Promise<boolean> {
    const deletedUser = await db.user.delete({ id });
    return !!deletedUser;
  }
}

export const userService = new UserService();