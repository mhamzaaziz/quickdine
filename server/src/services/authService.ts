import { User, type UserRole } from '../models/User.js';
import { signAuthToken } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role?: 'user' | 'owner';
  phone?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface SanitizedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  createdAt: Date;
}

export function serializeUser(user: {
  _id: unknown;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  createdAt: Date;
}): SanitizedUser {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    createdAt: user.createdAt,
  };
}

export async function registerUser(input: RegisterInput) {
  const existing = await User.findOne({ email: input.email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  // Only allow user or owner via public registration; admins must be provisioned directly
  const role: UserRole = input.role === 'owner' ? 'owner' : 'user';

  const user = await User.create({
    name: input.name,
    email: input.email.toLowerCase(),
    password: input.password,
    role,
    phone: input.phone,
  });

  const token = signAuthToken(user);
  return {
    token,
    user: serializeUser(user),
  };
}

export async function loginUser(input: LoginInput) {
  const user = await User.findOne({ email: input.email.toLowerCase() }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const isMatch = await user.comparePassword(input.password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const token = signAuthToken(user);
  return {
    token,
    user: serializeUser(user),
  };
}

export async function getUserById(userId: string) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }
  return serializeUser(user);
}
