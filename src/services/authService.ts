import { query } from "../db/connection.js";
import { hashPassword, comparePassword } from "../utils/password.js";
import { generateAccessToken, generateRefreshToken } from "../utils/jwt.js";
import type { User, UserWithRole, AuthRequest } from "../types/init.js";

export class AuthService {
  static async registerUser(
    email: string,
    username: string,
    password: string,
    roleId: number = 2
  ) {
    const hashedPassword = await hashPassword(password);

    const result = await query(
      `INSERT INTO users (email, username, password_hash, role_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, username, role_id, is_active, created_at, updated_at`,
      [email, username, hashedPassword, roleId]
    );

    return result.rows[0] as User;
  }

  static async authenticateUser(email: string, password: string) {
    const result = await query(
      `SELECT id, email, username, password_hash, role_id, is_active
       FROM users
       WHERE email = $1 AND deleted_at IS NULL`,
      [email]
    );

    if (result.rows.length === 0) {
      throw new Error("Invalid credentials");
    }

    const user = result.rows[0];

    if (!user.is_active) {
      throw new Error("User account is inactive");
    }

    const isPasswordValid = await comparePassword(password, user.password_hash);
    if (!isPasswordValid) {
      throw new Error("Invalid credentials");
    }

    // Update last login
    await query(
      `UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1`,
      [user.id]
    );

    const accessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      username: user.username,
      roleId: user.role_id,
    });

    const refreshToken = generateRefreshToken({
      userId: user.id,
      email: user.email,
      username: user.username,
      roleId: user.role_id,
    });

    // Store refresh token
    await query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '7 days')`,
      [user.id, refreshToken]
    );

    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role_id: user.role_id,
      },
      accessToken,
      refreshToken,
    };
  }

  static async refreshAccessToken(userId: number, refreshToken: string) {
    const result = await query(
      `SELECT id, expires_at, revoked_at FROM refresh_tokens
       WHERE user_id = $1 AND token = $2 AND revoked_at IS NULL`,
      [userId, refreshToken]
    );

    if (
      result.rows.length === 0 ||
      new Date(result.rows[0].expires_at) < new Date()
    ) {
      throw new Error("Invalid or expired refresh token");
    }

    const userResult = await query(
      `SELECT id, email, username, role_id FROM users WHERE id = $1`,
      [userId]
    );

    const user = userResult.rows[0];

    const accessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      username: user.username,
      roleId: user.role_id,
    });

    return { accessToken, refreshToken };
  }

  static async revokeRefreshToken(refreshToken: string) {
    await query(
      `UPDATE refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE token = $1`,
      [refreshToken]
    );
  }

  static async getUserById(userId: number): Promise<UserWithRole> {
    const result = await query(
      `SELECT u.id, u.email, u.username, u.role_id, u.is_active, u.last_login, u.created_at, u.updated_at
       FROM users u
       WHERE u.id = $1 AND u.deleted_at IS NULL`,
      [userId]
    );

    if (result.rows.length === 0) {
      throw new Error("User not found");
    }

    const user = result.rows[0];

    // Get role
    const roleResult = await query(
      `SELECT id, name, description FROM roles WHERE id = $1`,
      [user.role_id]
    );

    return {
      ...user,
      role: roleResult.rows[0],
    };
  }
}
