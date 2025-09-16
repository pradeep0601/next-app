// src/app/api/v1/users/user.controller.ts

import { userService } from './user.service';
import { validateCreateUser, validateUpdateUser, validateUserId, validateGetUsersQuery } from './user.validation';
import { AppError } from '@/lib/utils/app-errors';
import { NextRequest } from 'next/server'; // Import NextRequest for better request handling

// IMPORTANT: These functions are meant to be called by route.ts,
// they do NOT return NextResponse directly, but raw data or throw AppError.

export async function getUsersController(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  // Convert URLSearchParams to a plain object for validation
  const query = Object.fromEntries(searchParams.entries());

  const validatedQuery = validateGetUsersQuery(query);
  const users = await userService.getAllUsers(validatedQuery);
  return users;
}

export async function createUserController(req: NextRequest) {
  const body = await req.json();
  const validatedData = validateCreateUser(body);

  const newUser = await userService.createUser(validatedData);
  return newUser; // Service returns user without password hash
}

export async function getUserByIdController(id: string) {
  const validatedId = validateUserId(id);
  const user = await userService.getUserById(validatedId);
  if (!user) {
    throw new AppError('User not found', 404);
  }
  return user;
}

export async function updateUserController(id: string, req: NextRequest) {
  const validatedId = validateUserId(id);
  const body = await req.json();
  const validatedData = validateUpdateUser(body);

  const updatedUser = await userService.updateUser(validatedId, validatedData);
  if (!updatedUser) {
    throw new AppError('User not found or no changes applied', 404);
  }
  return updatedUser;
}

export async function deleteUserController(id: string) {
  const validatedId = validateUserId(id);
  const success = await userService.deleteUser(validatedId);
  if (!success) {
    throw new AppError('User not found or could not be deleted', 404);
  }
  return { message: 'User deleted successfully' };
}