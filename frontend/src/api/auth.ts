import { request } from './http';

export interface AuthUser {
  id: string;
  login: string;
}

export interface LoginInput {
  login: string;
  password: string;
}

export interface RegisterInput {
  login: string;
  password: string;
  passwordConfirm: string;
}

export const authApi = {
  me: (): Promise<AuthUser> =>
    request<{ user: AuthUser }>('/auth/me').then((payload) => payload.user),

  register: (input: RegisterInput): Promise<AuthUser> =>
    request<{ user: AuthUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    }).then((payload) => payload.user),

  login: (input: LoginInput): Promise<AuthUser> =>
    request<{ user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    }).then((payload) => payload.user),

  logout: (): Promise<void> =>
    request<void>('/auth/logout', { method: 'POST' }),
};
