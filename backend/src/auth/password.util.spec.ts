import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password.util.js';

describe('password.util', () => {
  it('хеширует пароль с уникальной солью и проверяет его', () => {
    const first = hashPassword('secret123');
    const second = hashPassword('secret123');

    expect(first).not.toBe(second);
    expect(first).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    expect(verifyPassword('secret123', first)).toBe(true);
    expect(verifyPassword('secret123', second)).toBe(true);
  });

  it('отклоняет неверный пароль и повреждённый хеш', () => {
    const hash = hashPassword('secret123');

    expect(verifyPassword('secret124', hash)).toBe(false);
    expect(verifyPassword('secret123', 'not-a-hash')).toBe(false);
    expect(verifyPassword('secret123', 'scrypt$zz$zz')).toBe(false);
  });
});
