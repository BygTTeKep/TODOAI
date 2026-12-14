import { randomBytes } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { LoginDto, RegisterDto } from './auth.schemas.js';
import { AuthRepository } from './auth.repository.js';
import type { AuthUser } from './auth.types.js';
import {
  hashSessionToken,
  SESSION_TTL_MS,
} from './cookies.js';
import { hashPassword, verifyPassword } from './password.util.js';

export interface AuthResult {
  user: AuthUser;
  token: string;
}

@Injectable()
export class AuthService {
  constructor(private readonly authRepository: AuthRepository) {}

  register(dto: RegisterDto): AuthResult {
    const loginNormalized = dto.login.toLowerCase();
    if (this.authRepository.findUserByNormalizedLogin(loginNormalized)) {
      throw new ConflictException('Этот логин уже занят');
    }

    const passwordHash = hashPassword(dto.password);
    let user: AuthUser;
    try {
      user = this.authRepository.createUser(
        dto.login,
        loginNormalized,
        passwordHash,
      );
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes('UNIQUE constraint failed')
      ) {
        throw new ConflictException('Этот логин уже занят');
      }
      throw error;
    }

    this.authRepository.claimOrphanTasks(user.id);
    const token = this.createSession(user.id);
    return { user, token };
  }

  login(dto: LoginDto): AuthResult {
    const userRow = this.authRepository.findUserByNormalizedLogin(
      dto.login.toLowerCase(),
    );
    if (!userRow || !verifyPassword(dto.password, userRow.passwordHash)) {
      throw new UnauthorizedException('Неверный логин или пароль');
    }

    const token = this.createSession(userRow.id);
    return {
      user: { id: userRow.id, login: userRow.login },
      token,
    };
  }

  logout(token: string | undefined): void {
    if (!token) {
      return;
    }
    this.authRepository.deleteSession(hashSessionToken(token));
  }

  getUserBySessionToken(token: string | undefined): AuthUser | null {
    if (!token) {
      return null;
    }
    const user = this.authRepository.findUserBySession(
      hashSessionToken(token),
      new Date().toISOString(),
    );
    return user ?? null;
  }

  private createSession(userId: string): string {
    const token = randomBytes(32).toString('base64url');
    const now = new Date();
    const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

    this.authRepository.deleteExpiredSessions(now.toISOString());
    this.authRepository.createSession(
      userId,
      hashSessionToken(token),
      expiresAt.toISOString(),
    );

    return token;
  }
}
