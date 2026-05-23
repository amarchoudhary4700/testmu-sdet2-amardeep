export type UserRole = 'admin' | 'member' | 'viewer';

export interface UserRecord {
  id: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface CreateUserPayload {
  email: string;
  role: UserRole;
  name?: string;
}
