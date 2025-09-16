// src/lib/db/index.ts
import { v4 as uuidv4 } from 'uuid';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string; // Store hashed password, not plain text
  phone?: string;
  role: 'user' | 'admin' | 'moderator';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// In-memory array to simulate a database table
const users: User[] = [];

// Simulate initial data
const initialUser1: User = {
  id: uuidv4(),
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com',
  passwordHash: '$2a$10$abcdefghijklmnopqrstuvwx', // A dummy hash
  role: 'admin',
  isActive: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const initialUser2: User = {
  id: uuidv4(),
  firstName: 'Jane',
  lastName: 'Smith',
  email: 'jane.smith@example.com',
  passwordHash: '$2a$10$yzabcdefghijklmnop', // A dummy hash
  role: 'user',
  isActive: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

users.push(initialUser1, initialUser2);

// Simulate database operations
export const db = {
  user: {
    findMany: async (): Promise<User[]> => {
      // Simulate async operation
      return new Promise(resolve => setTimeout(() => resolve([...users]), 50));
    },
    findUnique: async (where: { id?: string; email?: string }): Promise<User | undefined> => {
      return new Promise(resolve => setTimeout(() => {
        if (where.id) {
          resolve(users.find(u => u.id === where.id));
        } else if (where.email) {
          resolve(users.find(u => u.email === where.email));
        }
        resolve(undefined);
      }, 50));
    },
    create: async (data: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> => {
      return new Promise(resolve => setTimeout(() => {
        const newUser: User = {
          id: uuidv4(),
          ...data,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          passwordHash: data.passwordHash, // Use the provided hashed password
        };
        users.push(newUser);
        resolve(newUser);
      }, 50));
    },
    update: async (where: { id: string }, data: Partial<User>): Promise<User | undefined> => {
      return new Promise(resolve => setTimeout(() => {
        const index = users.findIndex(u => u.id === where.id);
        if (index === -1) {
          resolve(undefined);
          return;
        }
        const updatedUser = { ...users[index], ...data, updatedAt: new Date().toISOString() };
        users[index] = updatedUser;
        resolve(updatedUser);
      }, 50));
    },
    delete: async (where: { id: string }): Promise<User | undefined> => {
      return new Promise(resolve => setTimeout(() => {
        const index = users.findIndex(u => u.id === where.id);
        if (index === -1) {
          resolve(undefined);
          return;
        }
        const [deletedUser] = users.splice(index, 1);
        resolve(deletedUser);
      }, 50));
    },
  },
};