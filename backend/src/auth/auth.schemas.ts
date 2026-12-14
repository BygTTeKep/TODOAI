import { z } from 'zod';

export const LOGIN_MIN_LENGTH = 3;
export const LOGIN_MAX_LENGTH = 32;
export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 72;
export const LOGIN_ALLOWED_PATTERN = /^[\p{L}\p{N}._-]+$/u;

const loginFormatMessage = `Логин — от ${LOGIN_MIN_LENGTH} до ${LOGIN_MAX_LENGTH} символов`;
const passwordFormatMessage = `Пароль — от ${PASSWORD_MIN_LENGTH} до ${PASSWORD_MAX_LENGTH} символов`;

export const registerSchema = z
  .strictObject(
    {
      login: z
        .string({ error: 'Логин должен быть строкой' })
        .trim()
        .min(LOGIN_MIN_LENGTH, { error: loginFormatMessage })
        .max(LOGIN_MAX_LENGTH, { error: loginFormatMessage })
        .regex(LOGIN_ALLOWED_PATTERN, {
          error:
            'Логин может содержать буквы, цифры, точку, дефис и подчёркивание',
        }),
      password: z
        .string({ error: 'Пароль должен быть строкой' })
        .min(PASSWORD_MIN_LENGTH, {
          error: `Пароль — минимум ${PASSWORD_MIN_LENGTH} символов`,
        })
        .max(PASSWORD_MAX_LENGTH, {
          error: `Пароль — не длиннее ${PASSWORD_MAX_LENGTH} символов`,
        }),
      passwordConfirm: z
        .string({ error: 'Повторите пароль' })
        .min(1, { error: 'Повторите пароль' })
        .max(PASSWORD_MAX_LENGTH, {
          error: `Пароль — не длиннее ${PASSWORD_MAX_LENGTH} символов`,
        }),
    },
    {
      error: (issue) =>
        issue.code === 'unrecognized_keys'
          ? `Лишние поля: ${issue.keys.join(', ')}`
          : 'Тело запроса должно быть JSON-объектом',
    },
  )
  .superRefine((data, context) => {
    if (data.password !== data.passwordConfirm) {
      context.addIssue({
        code: 'custom',
        path: ['passwordConfirm'],
        message: 'Пароли не совпадают',
      });
    }
  });

export const loginSchema = z.strictObject(
  {
    login: z
      .string({ error: 'Введите логин' })
      .trim()
      .min(1, { error: 'Введите логин' })
      .max(LOGIN_MAX_LENGTH, { error: `Логин — не длиннее ${LOGIN_MAX_LENGTH} символов` }),
    password: z
      .string({ error: 'Введите пароль' })
      .min(1, { error: 'Введите пароль' })
      .max(PASSWORD_MAX_LENGTH, {
        error: `Пароль — не длиннее ${PASSWORD_MAX_LENGTH} символов`,
      }),
  },
  {
    error: (issue) =>
      issue.code === 'unrecognized_keys'
        ? `Лишние поля: ${issue.keys.join(', ')}`
        : 'Тело запроса должно быть JSON-объектом',
  },
);

export type RegisterDto = z.infer<typeof registerSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
