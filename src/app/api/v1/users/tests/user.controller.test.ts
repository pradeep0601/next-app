/* eslint-disable @typescript-eslint/no-explicit-any */
// src/app/api/v1/users/tests/user.controller.test.ts

import { v4 as uuidv4 } from 'uuid';
import {
  getUsersController,
  createUserController,
  getUserByIdController,
  updateUserController,
  deleteUserController
} from '../user.controller';
import { userService } from '../user.service';
import { AppError } from '@/lib/utils/app-errors';
import { NextRequest } from 'next/server';

// Mock the user service
jest.mock('../user.service', () => ({
  userService: {
    getAllUsers: jest.fn(),
    createUser: jest.fn(),
    getUserById: jest.fn(),
    updateUser: jest.fn(),
    deleteUser: jest.fn(),
  },
}));

// Cast userService to Jest Mocked functions
const mockUserService = userService as jest.Mocked<typeof userService>;

describe('UserController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Helper to create a mock NextRequest
  const mockRequest = (url: string, method: string = 'GET', body?: object) => {
    const req = new NextRequest(new URL(url), { method });
    if (body) {
      req.json = jest.fn().mockResolvedValue(body);
    }
    return req;
  };

  // --- getUsersController tests ---
  describe('getUsersController', () => {
    it('should return users from the service', async () => {
      const mockUsers = [{ id: '1', email: 'a@example.com' }];
      mockUserService.getAllUsers.mockResolvedValue(mockUsers as any); // Type assertion

      const req = mockRequest('http://localhost/api/v1/users');
      const users = await getUsersController(req);
      expect(users).toEqual(mockUsers);
      expect(mockUserService.getAllUsers).toHaveBeenCalledTimes(1);
    });

    it('should pass query parameters to the service', async () => {
      const mockUsers = [{ id: '1', email: 'a@example.com' }];
      mockUserService.getAllUsers.mockResolvedValue(mockUsers as any);

      const req = mockRequest('http://localhost/api/v1/users?limit=5&page=1&email=test@example.com');
      await getUsersController(req);
      expect(mockUserService.getAllUsers).toHaveBeenCalledWith({
        limit: 5,
        page: 1,
        email: 'test@example.com',
        // sortBy: 'createdAt', // Default from schema
        // sortOrder: 'desc' // Default from schema
      });
    });

    it('should throw AppError for invalid query parameters', async () => {
      // Zod validation will throw a ZodError, which our wrapper converts to AppError
      const req = mockRequest('http://localhost/api/v1/users?limit=invalid');
      await expect(getUsersController(req)).rejects.toThrow(AppError);
      await expect(getUsersController(req)).rejects.toHaveProperty('statusCode', 400);
      expect(mockUserService.getAllUsers).not.toHaveBeenCalled();
    });
  });

  // --- createUserController tests ---
  describe('createUserController', () => {
    it('should create a user and return the created user', async () => {
      const userPayload = { firstName: 'Test', lastName: 'User', email: 'test@example.com', password: 'Password123!' };
      const createdUser = { id: 'uuid-123', ...userPayload, password: undefined }; // password removed by service
      mockUserService.createUser.mockResolvedValue(createdUser as any);

      const req = mockRequest('http://localhost/api/v1/users', 'POST', userPayload);
      const result = await createUserController(req);
      expect(result).toEqual(createdUser);
      expect(mockUserService.createUser).toHaveBeenCalledWith(userPayload);
    });

    it('should throw AppError for invalid payload', async () => {
      const invalidPayload = { firstName: 'T', email: 'invalid-email', password: 'short' }; // Invalid data
      const req = mockRequest('http://localhost/api/v1/users', 'POST', invalidPayload);

      await expect(createUserController(req)).rejects.toThrow(AppError);
      await expect(createUserController(req)).rejects.toHaveProperty('statusCode', 400);
      expect(mockUserService.createUser).not.toHaveBeenCalled();
    });

    it('should propagate AppError from service', async () => {
      const userPayload = { firstName: 'Test', lastName: 'User', email: 'existing@example.com', password: 'Password123!' };
      mockUserService.createUser.mockRejectedValue(new AppError('User already exists', 409));

      const req = mockRequest('http://localhost/api/v1/users', 'POST', userPayload);
      await expect(createUserController(req)).rejects.toThrow(AppError);
      await expect(createUserController(req)).rejects.toHaveProperty('statusCode', 409);
    });
  });

  // --- getUserByIdController tests ---
  describe('getUserByIdController', () => {
    it('should return a user by ID', async () => {
      const userId = uuidv4();
      const mockUser = { id: userId, email: 'test@example.com' };
      mockUserService.getUserById.mockResolvedValue(mockUser as any);

      const user = await getUserByIdController(userId);
      expect(user).toEqual(mockUser);
      expect(mockUserService.getUserById).toHaveBeenCalledWith(userId);
    });

    it('should throw AppError if user not found', async () => {
      const userId = uuidv4();
      mockUserService.getUserById.mockResolvedValue(undefined);

      await expect(getUserByIdController(userId)).rejects.toThrow(AppError);
      await expect(getUserByIdController(userId)).rejects.toHaveProperty('statusCode', 404);
    });

    it('should throw AppError for invalid ID format', async () => {
      await expect(getUserByIdController('invalid-id')).rejects.toThrow(AppError);
      await expect(getUserByIdController('invalid-id')).rejects.toHaveProperty('statusCode', 400);
      expect(mockUserService.getUserById).not.toHaveBeenCalled(); // Should fail validation before calling service
    });
  });

  // --- updateUserController tests ---
  describe('updateUserController', () => {
    it('should update a user and return the updated user', async () => {
      const userId = uuidv4();
      const updates = { firstName: 'UpdatedName' };
      const updatedUser = { id: userId, firstName: 'UpdatedName', email: 'test@example.com' };
      mockUserService.updateUser.mockResolvedValue(updatedUser as any);

      const req = mockRequest(`http://localhost/api/v1/users/${userId}`, 'PUT', updates);
      const result = await updateUserController(userId, req);
      expect(result).toEqual(updatedUser);
      expect(mockUserService.updateUser).toHaveBeenCalledWith(userId, updates);
    });

    it('should throw AppError if user not found', async () => {
      const userId = uuidv4();
      const updates = { firstName: 'UpdatedName' };
      mockUserService.updateUser.mockResolvedValue(undefined);

      const req = mockRequest(`http://localhost/api/v1/users/${userId}`, 'PUT', updates);
      await expect(updateUserController(userId, req)).rejects.toThrow(AppError);
      await expect(updateUserController(userId, req)).rejects.toHaveProperty('statusCode', 404);
    });

    it('should throw AppError for invalid ID format', async () => {
      const invalidId = 'invalid-id';
      const updates = { firstName: 'Updated' };
      const req = mockRequest(`http://localhost/api/v1/users/${invalidId}`, 'PUT', updates);

      await expect(updateUserController(invalidId, req)).rejects.toThrow(AppError);
      await expect(updateUserController(invalidId, req)).rejects.toHaveProperty('statusCode', 400);
      expect(mockUserService.updateUser).not.toHaveBeenCalled();
    });

    it('should throw AppError for invalid update payload', async () => {
      const userId = 'uuid-123';
      const invalidUpdates = { email: 'invalid-email' };
      const req = mockRequest(`http://localhost/api/v1/users/${userId}`, 'PUT', invalidUpdates);

      await expect(updateUserController(userId, req)).rejects.toThrow(AppError);
      await expect(updateUserController(userId, req)).rejects.toHaveProperty('statusCode', 400);
      expect(mockUserService.updateUser).not.toHaveBeenCalled();
    });
  });

  // --- deleteUserController tests ---
  describe('deleteUserController', () => {
    it('should delete a user and return success message', async () => {
      const userId = uuidv4();
      mockUserService.deleteUser.mockResolvedValue(true);

      const result = await deleteUserController(userId);
      expect(result).toEqual({ message: 'User deleted successfully' });
      expect(mockUserService.deleteUser).toHaveBeenCalledWith(userId);
    });

    it('should throw AppError if user not found for deletion', async () => {
      const userId = uuidv4();
      mockUserService.deleteUser.mockResolvedValue(false);

      await expect(deleteUserController(userId)).rejects.toThrow(AppError);
      await expect(deleteUserController(userId)).rejects.toHaveProperty('statusCode', 404);
    });

    it('should throw AppError for invalid ID format', async () => {
      const invalidId = 'invalid-id';
      await expect(deleteUserController(invalidId)).rejects.toThrow(AppError);
      await expect(deleteUserController(invalidId)).rejects.toHaveProperty('statusCode', 400);
      expect(mockUserService.deleteUser).not.toHaveBeenCalled();
    });
  });
});