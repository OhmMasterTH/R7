import { all, get, run } from './base.js';
import type { SQLiteValue } from '../database/db.js';
import type { Role, User, UserWithRole } from '../types/index.js';
import { HttpError, notFound } from '../utils/httpError.js';

export const userRepo = {
  allRoles(): Role[] {
    return all<Role>('SELECT * FROM roles ORDER BY id');
  },

  roleByCode(code: string): Role | undefined {
    return get<Role>('SELECT * FROM roles WHERE code = ?', code);
  },

  findById(id: number): User | undefined {
    return get<User>('SELECT * FROM users WHERE id = ?', id);
  },

  findWithRoleById(id: number): UserWithRole | undefined {
    return get<UserWithRole>(
      `SELECT u.*, r.code AS role_code, r.name AS role_name
       FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`,
      id,
    );
  },

  findByEmail(email: string): UserWithRole | undefined {
    return get<UserWithRole>(
      `SELECT u.*, r.code AS role_code, r.name AS role_name
       FROM users u JOIN roles r ON r.id = u.role_id WHERE lower(u.email) = lower(?)`,
      email,
    );
  },

  findByProvider(provider: string, providerId: string): User | undefined {
    return get<User>(
      'SELECT * FROM users WHERE provider = ? AND provider_id = ?',
      provider,
      providerId,
    );
  },

  create(data: {
    email?: string | null;
    password_hash?: string | null;
    full_name: string;
    phone?: string | null;
    role_id: number;
    provider?: string;
    provider_id?: string | null;
  }): number {
    const result = run(
      `INSERT INTO users (email, password_hash, full_name, phone, role_id, provider, provider_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      data.email ?? null,
      data.password_hash ?? null,
      data.full_name,
      data.phone ?? null,
      data.role_id,
      data.provider ?? 'email',
      data.provider_id ?? null,
    );
    return result.lastInsertRowid;
  },

  update(id: number, fields: Partial<{ full_name: string; phone: string | null; avatar: string | null; is_active: number }>): void {
    const entries = Object.entries(fields).filter(([, v]) => v !== undefined);
    if (!entries.length) return;
    const sets = entries.map(([k]) => `${k} = ?`).join(', ');
    const values = entries.map(([, v]) => v as SQLiteValue);
    run(`UPDATE users SET ${sets}, updated_at = datetime('now') WHERE id = ?`, ...values, id);
  },

  updatePassword(id: number, hash: string): void {
    run("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?", hash, id);
  },

  requireById(id: number): UserWithRole {
    const user = this.findWithRoleById(id);
    if (!user) throw notFound('User not found');
    return user;
  },

  throwExists(email: string): void {
    if (this.findByEmail(email)) {
      throw new HttpError(409, 'An account with this email already exists', 'EMAIL_EXISTS');
    }
  },
};