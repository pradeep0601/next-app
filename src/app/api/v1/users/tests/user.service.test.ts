// src/app/api/v1/users/tests/user.service.test.ts

import { userService } from '../user.service';
import { db } from '@/lib/db'; // Mock the db for true unit testing
import { AppError } from '@/lib/utils/app-errors';
import { v4 as uuidv4 } from 'uuid';

// Mock the database client
jest.mock('@/lib/db', () => ({
  db: {
    user: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

// Cast db.user to Jest Mocked functions for type safety
const mockDbUser = db.user as jest.Mocked<typeof db.user>;

describe('UserService', () => {
  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();
  });

  // --- getAllUsers tests ---
  describe('getAllUsers', () => {
    it('should return all users from the database', async () => {
      const mockUsers = [
        { id: '1', email: 'a@example.com', role: 'user', firstName: 'A', lastName: 'B', passwordHash: 'hash', isActive: true, createdAt: '', updatedAt: '' },
        { id: '2', email: 'b@example.com', role: 'admin', firstName: 'C', lastName: 'D', passwordHash: 'hash', isActive: true, createdAt: '', updatedAt: '' },
      ];
      mockDbUser.findMany.mockResolvedValue(mockUsers);

      const users = await userService.getAllUsers({});
      expect(users).toEqual(mockUsers);
      expect(mockDbUser.findMany).toHaveBeenCalledTimes(1);
    });

    it('should filter users by email', async () => {
      const allUsers = [
        { id: '1', email: 'test1@example.com', role: 'user', firstName: 'A', lastName: 'B', passwordHash: 'hash', isActive: true, createdAt: '', updatedAt: '' },
        { id: '2', email: 'test2@example.com', role: 'admin', firstName: 'C', lastName: 'D', passwordHash: 'hash', isActive: true, createdAt: '', updatedAt: '' },
      ];
      mockDbUser.findMany.mockResolvedValue(allUsers);

      const filteredUsers = await userService.getAllUsers({ email: 'test1' });
      expect(filteredUsers).toEqual([allUsers[0]]);
    });

    it('should paginate users correctly', async () => {
      const manyUsers = Array.from({ length: 20 }, (_, i) => ({
        id: (i + 1).toString(),
        email: `user${i + 1}@example.com`,
        role: 'user', firstName: 'A', lastName: 'B', passwordHash: 'hash', isActive: true, createdAt: '', updatedAt: ''
      }));
      mockDbUser.findMany.mockResolvedValue(manyUsers);

      const page1 = await userService.getAllUsers({ page: 1, limit: 5 });
      expect(page1.length).toBe(5);
      expect(page1[0].id).toBe('1');

      const page2 = await userService.getAllUsers({ page: 2, limit: 5 });
      expect(page2.length).toBe(5);
      expect(page2[0].id).toBe('6');
    });
  });

  // --- getUserById tests ---
  describe('getUserById', () => {
    it('should return a user if found', async () => {
      const mockUser = { id: '123', email: 'test@example.com', role: 'user', firstName: 'A', lastName: 'B', passwordHash: 'hash', isActive: true, createdAt: '', updatedAt: '' };
      mockDbUser.findUnique.mockResolvedValue(mockUser);

      const user = await userService.getUserById('123');
      expect(user).toEqual(mockUser);
      expect(mockDbUser.findUnique).toHaveBeenCalledWith({ id: '123' });
    });

    it('should return undefined if user not found', async () => {
      mockDbUser.findUnique.mockResolvedValue(undefined);

      const user = await userService.getUserById('non-existent-id');
      expect(user).toBeUndefined();
    });
  });

  // --- createUser tests ---
  describe('createUser', () => {
    it('should create a new user', async () => {
      const userData = {
        firstName: 'New', lastName: 'User', email: 'new@example.com', password: 'password123',
        role: 'user'
      };
      const createdUser = {
        id: uuidv4(), ...userData, passwordHash: `$2a$10$DUMMYHASH${userData.password}`,
        isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
      };
      mockDbUser.findUnique.mockResolvedValue(undefined); // No existing user
      mockDbUser.create.mockResolvedValue(createdUser);

      const user = await userService.createUser(userData);
      expect(user.email).toBe(userData.email);
      expect(user).not.toHaveProperty('passwordHash'); // Should omit hash
      expect(mockDbUser.create).toHaveBeenCalledTimes(1);
    });

    it('should throw AppError if user with email already exists', async () => {
      const userData = {
        firstName: 'New', lastName: 'User', email: 'existing@example.com', password: 'password123',
        role: 'user'
      };
      mockDbUser.findUnique.mockResolvedValue({ id: 'existingId', email: 'existing@example.com' }); // Simulate existing user

      await expect(userService.createUser(userData)).rejects.toThrow(AppError);
      await expect(userService.createUser(userData)).rejects.toHaveProperty('statusCode', 409);
      expect(mockDbUser.create).not.toHaveBeenCalled(); // Should not try to create
    });
  });

  // --- updateUser tests ---
  describe('updateUser', () => {
    it('should update an existing user', async () => {
      const existingUser = {
        id: '123', firstName: 'Old', lastName: 'User', email: 'old@example.com', passwordHash: 'oldhash',
        role: 'user', isActive: true, createdAt: '', updatedAt: ''
      };
      const updates = { firstName: 'Updated' };
      const updatedUser = { ...existingUser, ...updates, updatedAt: new Date().toISOString() };

      mockDbUser.findUnique.mockResolvedValue(existingUser);
      mockDbUser.update.mockResolvedValue(updatedUser);

      const result = await userService.updateUser('123', updates);
      expect(result?.firstName).toBe('Updated');
      expect(mockDbUser.update).toHaveBeenCalledWith({ id: '123' }, expect.objectContaining({ firstName: 'Updated' }));
    });

    it('should return undefined if user not found', async () => {
      mockDbUser.findUnique.mockResolvedValue(undefined); // User not found
      const result = await userService.updateUser('non-existent-id', { firstName: 'Updated' });
      expect(result).toBeUndefined();
    });
  });

  // --- deleteUser tests ---
  describe('deleteUser', () => {
    it('should delete a user and return true', async () => {
      const deletedUser = {
        id: '123', firstName: 'Test', lastName: 'User', email: 'test@example.com', passwordHash: 'hash',
        role: 'user', isActive: true, createdAt: '', updatedAt: ''
      };
      mockDbUser.delete.mockResolvedValue(deletedUser);

      const success = await userService.deleteUser('123');
      expect(success).toBe(true);
      expect(mockDbUser.delete).toHaveBeenCalledWith({ id: '123' });
    });

    it('should return false if user not found for deletion', async () => {
      mockDbUser.delete.mockResolvedValue(undefined); // User not found

      const success = await userService.deleteUser('non-existent-id');
      expect(success).toBe(false);
    });
  });
});