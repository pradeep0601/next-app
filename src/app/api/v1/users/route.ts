// src/app/api/v1/users/route.ts

import { NextRequest } from 'next/server';
import { handleApiResponse, handleApiError } from '@/lib/utils/response-handler';
import {
  getUsersController,
  createUserController,
} from './user.controller'; // Import specific controller functions

// GET /api/v1/users
export async function GET(request: NextRequest) {
  try {
    const users = await getUsersController(request);
    return handleApiResponse(users, 200, "Users retrieved successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/v1/users
export async function POST(request: NextRequest) {
  try {
    const newUser = await createUserController(request);
    return handleApiResponse(newUser, 201, "User created successfully");
  } catch (error) {
    return handleApiError(error);
  }
}