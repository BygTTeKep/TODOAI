export interface AuthUser {
  id: string;
  login: string;
}

export interface AuthUserWithPassword extends AuthUser {
  passwordHash: string;
}
