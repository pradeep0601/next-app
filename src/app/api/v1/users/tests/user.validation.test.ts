// src/app/api/v1/users/tests/user.validation.test.ts

import {
  validateCreateUser,
  validateUpdateUser,
  validateUserId,
  validateGetUsersQuery
} from '../user.validation';
import { AppError } from '@/lib/utils/app-errors';
import { v4 as uuidv4 } from 'uuid';

describe('User Validation', () => {

  // --- createUserSchema / validateCreateUser tests ---
  describe('createUserSchema / validateCreateUser', () => {
    const validUser = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      password: 'StrongPassword123!',
      phone: '+1234567890',
      role: 'user',
      isActive: true,
    };

    it('should successfully validate a complete valid user', () => {
      const result = validateCreateUser(validUser);
      expect(result).toEqual(validUser);
    });

    it('should successfully validate a user with minimum required fields', () => {
      const minimalUser = {
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@example.com',
        password: 'AnotherStrongPassword1!',
        role: "user",
        isActive: true
      };
      const result = validateCreateUser(minimalUser);
      expect(result).toEqual(expect.objectContaining(minimalUser));
      expect(result.role).toBe('user'); // Default value
      expect(result.isActive).toBe(true); // Default value
    });

    it('should throw AppError for missing required fields', () => {
      const invalidUser = {
        lastName: 'Doe',
        email: 'invalid@example.com',
        password: 'Password123!',
      }; // Missing firstName
      expect(() => validateCreateUser(invalidUser)).toThrow(AppError);
      expect(() => validateCreateUser(invalidUser)).toThrow('Validation failed');
      expect(() => validateCreateUser(invalidUser)).toThrow(expect.objectContaining({ statusCode: 400 }));
      expect(() => validateCreateUser(invalidUser)).toThrow(
        expect.objectContaining({
          data: expect.arrayContaining([
            expect.objectContaining({ path: 'firstName', message: 'First name is required' }),
          ]),
        })
      );
    });

    it('should throw AppError for invalid email format', () => {
      const invalidUser = { ...validUser, email: 'bad-email' };
      expect(() => validateCreateUser(invalidUser)).toThrow(AppError);
      expect(() => validateCreateUser(invalidUser)).toThrow(
        expect.objectContaining({
          data: expect.arrayContaining([
            expect.objectContaining({ path: 'email', message: 'Invalid email format' }),
          ]),
        })
      );
    });

    it('should throw AppError for weak password', () => {
      const invalidUser = { ...validUser, password: 'short' }; // Too short, no special char etc.
      expect(() => validateCreateUser(invalidUser)).toThrow(AppError);
      expect(() => validateCreateUser(invalidUser)).toThrow(
        expect.objectContaining({
          data: expect.arrayContaining([
            expect.objectContaining({ path: 'password', message: expect.any(String) }),
          ]),
        })
      );
    });

    it('should normalize email to lowercase', () => {
      const userWithUppercaseEmail = { ...validUser, email: 'TEST@EXAMPLE.COM' };
      const result = validateCreateUser(userWithUppercaseEmail);
      expect(result.email).toBe('test@example.com');
    });
  });

  // --- updateUserSchema / validateUpdateUser tests ---
  describe('updateUserSchema / validateUpdateUser', () => {
    it('should validate partial updates successfully', () => {
      const updates1 = { firstName: 'Updated' };
      expect(validateUpdateUser(updates1)).toEqual(updates1);

      const updates2 = { email: 'new.email@example.com', phone: '' };
      expect(validateUpdateUser(updates2)).toEqual(updates2);
    });

    it('should validate all fields if provided and valid', () => {
      const allUpdates = {
        firstName: 'NewFirstName',
        lastName: 'NewLastName',
        email: 'new.full@example.com',
        password: 'NewStrongPassword123!',
        phone: '+9876543210',
        role: 'admin' as const,
        isActive: false,
      };
      expect(validateUpdateUser(allUpdates)).toEqual(allUpdates);
    });

    it('should throw AppError for invalid email format in update', () => {
      const invalidUpdates = { email: 'bad-email-update' };
      expect(() => validateUpdateUser(invalidUpdates)).toThrow(AppError);
      expect(() => validateUpdateUser(invalidUpdates)).toThrow(
        expect.objectContaining({ statusCode: 400 })
      );
    });

    it('should throw AppError for invalid role in update', () => {
      const invalidUpdates = { role: 'super-admin' }; // Not in enum
      expect(() => validateUpdateUser(invalidUpdates)).toThrow(AppError);
      expect(() => validateUpdateUser(invalidUpdates)).toThrow(
        expect.objectContaining({ statusCode: 400 })
      );
    });
  });

  // --- userIdSchema / validateUserId tests ---
  describe('userIdSchema / validateUserId', () => {
    it('should validate a valid UUID', () => {
      const id = uuidv4();
      expect(validateUserId(id)).toBe(id);
    });

    it('should throw AppError for invalid UUID format', () => {
      const invalidId = 'not-a-uuid';
      expect(() => validateUserId(invalidId)).toThrow(AppError);
      expect(() => validateUserId(invalidId)).toThrow('Validation failed');
      expect(() => validateUserId(invalidId)).toThrow(
        expect.objectContaining({ statusCode: 400 })
      );
    });
  });

  // --- getUsersQuerySchema / validateGetUsersQuery tests ---
  describe('getUsersQuerySchema / validateGetUsersQuery', () => {
    it('should validate valid query parameters', () => {
      const query = {
        limit: '5',
        page: '2',
        email: 'query@example.com',
        role: 'user',
        sortBy: 'email',
        sortOrder: 'asc'
      };
      const result = validateGetUsersQuery(query);
      expect(result).toEqual({
        limit: 5,
        page: 2,
        email: 'query@example.com',
        role: 'user',
        sortBy: 'email',
        sortOrder: 'asc'
      });
    });

    it('should apply default values for missing parameters', () => {
      const query = { email: 'filter@example.com' };
      const result = validateGetUsersQuery(query);
      expect(result).toEqual({
        limit: 10, // Default
        page: 1,   // Default
        email: 'filter@example.com',
        sortBy: 'createdAt', // Default
        sortOrder: 'desc', // Default
      });
    });

    it('should throw AppError for invalid limit or page', () => {
      expect(() => validateGetUsersQuery({ limit: 'abc' })).toThrow(AppError);
      expect(() => validateGetUsersQuery({ page: '0' })).toThrow(AppError); // Min 1
      expect(() => validateGetUsersQuery({ limit: '-5' })).toThrow(AppError); // Min 1
    });

    it('should throw AppError for invalid email in query', () => {
      expect(() => validateGetUsersQuery({ email: 'bad-query-email' })).toThrow(AppError);
    });

    it('should throw AppError for invalid role in query', () => {
      expect(() => validateGetUsersQuery({ role: 'invalid-role' })).toThrow(AppError);
    });
  });
});