import '../auth.css';
import {
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import type { LoginInput, RegisterInput } from '../api/auth';
import { PasswordField } from '../components/auth/PasswordField';
import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  RefreshIcon,
} from '../components/Icons';
import type { AuthActionResult } from '../hooks/useAuth';
import { getTodayLabels, toLocalDateAttribute } from '../utils/date';

export type AuthMode = 'register' | 'login';

const LOGIN_MIN_LENGTH = 3;
const LOGIN_MAX_LENGTH = 32;
const PASSWORD_MIN_LENGTH = 6;
const PASSWORD_MAX_LENGTH = 72;
const LOGIN_ALLOWED_PATTERN = /^[\p{L}\p{N}._-]+$/u;

interface RegisterErrors {
  login?: string;
  password?: string;
  passwordConfirm?: string;
}

function validateLoginValue(value: string): string | undefined {
  if (!value) {
    return 'Придумайте логин';
  }
  if (value.length < LOGIN_MIN_LENGTH || value.length > LOGIN_MAX_LENGTH) {
    return `Логин — от ${LOGIN_MIN_LENGTH} до ${LOGIN_MAX_LENGTH} символов`;
  }
  if (!LOGIN_ALLOWED_PATTERN.test(value)) {
    return 'Логин может содержать буквы, цифры, точку, дефис и подчёркивание';
  }
  return undefined;
}

function AuthTopbar() {
  const today = new Date();
  const { dayAndMonth, weekday } = getTodayLabels(today);

  return (
    <header className="topbar">
      <a
        href="/"
        className="brand auth-brand"
        aria-label="Список задач — на главную"
      >
        <span className="brand-mark" aria-hidden="true">
          <CheckIcon />
        </span>
        <span className="brand-name">Список задач</span>
      </a>
      <time className="today" dateTime={toLocalDateAttribute(today)}>
        {dayAndMonth}
        <span className="today-weekday"> · {weekday}</span>
      </time>
    </header>
  );
}

function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="app auth-app">
      <div className="backdrop" aria-hidden="true">
        <span className="backdrop-shape backdrop-shape-green" />
        <span className="backdrop-shape backdrop-shape-peach" />
        <span className="backdrop-grid" />
      </div>
      <AuthTopbar />
      {children}
      <footer className="auth-footer">
        <span>Список задач</span>
        <span aria-hidden="true">·</span>
        <span>Спокойно. По списку.</span>
      </footer>
    </div>
  );
}

interface RegisterFormProps {
  onRegister: (input: RegisterInput) => Promise<AuthActionResult>;
  onSwitchToLogin: () => void;
}

function RegisterForm({ onRegister, onSwitchToLogin }: RegisterFormProps) {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loginRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const trimmedLogin = login.trim();
    const nextErrors: RegisterErrors = {};

    const loginError = validateLoginValue(trimmedLogin);
    if (loginError) {
      nextErrors.login = loginError;
    }
    if (!password) {
      nextErrors.password = 'Придумайте пароль';
    } else if (password.length < PASSWORD_MIN_LENGTH) {
      nextErrors.password = `Пароль — минимум ${PASSWORD_MIN_LENGTH} символов`;
    }
    if (!passwordConfirm) {
      nextErrors.passwordConfirm = 'Повторите пароль';
    } else if (passwordConfirm !== password) {
      nextErrors.passwordConfirm = 'Пароли не совпадают';
    }

    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.login) {
        loginRef.current?.focus();
      } else if (nextErrors.password) {
        passwordRef.current?.focus();
      } else if (nextErrors.passwordConfirm) {
        confirmRef.current?.focus();
      }
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onRegister({
        login: trimmedLogin,
        password,
        passwordConfirm,
      });
      if (!result.ok) {
        if (result.field === 'login') {
          setErrors({ login: result.error });
          loginRef.current?.focus();
        } else {
          setFormError(result.error);
        }
        setIsSubmitting(false);
      }
    } catch {
      setFormError('Не удалось создать аккаунт. Попробуйте ещё раз.');
      setIsSubmitting(false);
    }
  };

  return (
    <form
      className="auth-form"
      onSubmit={handleSubmit}
      noValidate
      aria-label="Регистрация"
    >
      <div className="auth-form-head">
        <h2 className="auth-form-title">Создайте аккаунт</h2>
        <p className="auth-form-subtitle">
          Один логин и пароль — и можно записывать дела.
        </p>
      </div>

      {formError && (
        <div className="auth-alert" role="alert">
          <AlertIcon />
          <span>{formError}</span>
        </div>
      )}

      <div className="auth-field">
        <label className="auth-label" htmlFor="register-login">
          Логин
        </label>
        <input
          ref={loginRef}
          id="register-login"
          className={`auth-input auth-input--plain${errors.login ? ' has-error' : ''}`}
          type="text"
          value={login}
          onChange={(event) => {
            setLogin(event.target.value);
            if (errors.login) {
              setErrors((current) => ({ ...current, login: undefined }));
            }
            if (formError) {
              setFormError(null);
            }
          }}
          placeholder="Например, alex"
          autoComplete="username"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={LOGIN_MAX_LENGTH}
          disabled={isSubmitting}
          aria-invalid={errors.login ? true : undefined}
          aria-describedby={
            errors.login ? 'register-login-error' : 'register-login-hint'
          }
        />
        {errors.login ? (
          <p id="register-login-error" className="auth-field-error" role="alert">
            {errors.login}
          </p>
        ) : (
          <p id="register-login-hint" className="auth-hint">
            3–32 символа: буквы, цифры, точка, дефис или подчёркивание.
          </p>
        )}
      </div>

      <PasswordField
        id="register-password"
        label="Пароль"
        value={password}
        onChange={(value) => {
          setPassword(value);
          if (errors.password) {
            setErrors((current) => ({ ...current, password: undefined }));
          }
          if (formError) {
            setFormError(null);
          }
        }}
        visible={showPassword}
        onToggleVisibility={() => setShowPassword((visible) => !visible)}
        error={errors.password}
        hint="Минимум 6 символов."
        autoComplete="new-password"
        placeholder="Придумайте пароль"
        maxLength={PASSWORD_MAX_LENGTH}
        disabled={isSubmitting}
        inputRef={passwordRef}
      />

      <PasswordField
        id="register-password-confirm"
        label="Повтор пароля"
        value={passwordConfirm}
        onChange={(value) => {
          setPasswordConfirm(value);
          if (errors.passwordConfirm) {
            setErrors((current) => ({
              ...current,
              passwordConfirm: undefined,
            }));
          }
          if (formError) {
            setFormError(null);
          }
        }}
        visible={showConfirm}
        onToggleVisibility={() => setShowConfirm((visible) => !visible)}
        error={errors.passwordConfirm}
        hint="Введите тот же пароль ещё раз."
        autoComplete="new-password"
        placeholder="Повторите пароль"
        maxLength={PASSWORD_MAX_LENGTH}
        disabled={isSubmitting}
        inputRef={confirmRef}
      />

      <button type="submit" className="auth-submit" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <span className="spinner" aria-hidden="true" />
            Создаём аккаунт…
          </>
        ) : (
          <>
            Зарегистрироваться
            <ArrowRightIcon />
          </>
        )}
      </button>

      <p className="auth-switch">
        Уже есть аккаунт?
        <button type="button" className="auth-link" onClick={onSwitchToLogin}>
          Войти
        </button>
      </p>
    </form>
  );
}

interface LoginFormProps {
  onLogin: (input: LoginInput) => Promise<AuthActionResult>;
  onSwitchToRegister: () => void;
}

function LoginForm({ onLogin, onSwitchToRegister }: LoginFormProps) {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ login?: string; password?: string }>(
    {},
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loginRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const trimmedLogin = login.trim();
    const nextErrors: { login?: string; password?: string } = {};
    if (!trimmedLogin) {
      nextErrors.login = 'Введите логин';
    }
    if (!password) {
      nextErrors.password = 'Введите пароль';
    }

    setErrors(nextErrors);
    setFormError(null);

    if (nextErrors.login) {
      loginRef.current?.focus();
      return;
    }
    if (nextErrors.password) {
      passwordRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onLogin({ login: trimmedLogin, password });
      if (!result.ok) {
        setFormError(result.error);
        setIsSubmitting(false);
      }
    } catch {
      setFormError('Не удалось войти. Попробуйте ещё раз.');
      setIsSubmitting(false);
    }
  };

  return (
    <form
      className="auth-form"
      onSubmit={handleSubmit}
      noValidate
      aria-label="Вход"
    >
      <div className="auth-form-head">
        <h2 className="auth-form-title">С возвращением</h2>
        <p className="auth-form-subtitle">
          Войдите, чтобы открыть свой список задач.
        </p>
      </div>

      {formError && (
        <div className="auth-alert" role="alert">
          <AlertIcon />
          <span>{formError}</span>
        </div>
      )}

      <div className="auth-field">
        <label className="auth-label" htmlFor="login-login">
          Логин
        </label>
        <input
          ref={loginRef}
          id="login-login"
          className={`auth-input auth-input--plain${errors.login ? ' has-error' : ''}`}
          type="text"
          value={login}
          onChange={(event) => {
            setLogin(event.target.value);
            if (errors.login) {
              setErrors((current) => ({ ...current, login: undefined }));
            }
            if (formError) {
              setFormError(null);
            }
          }}
          placeholder="Ваш логин"
          autoComplete="username"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={LOGIN_MAX_LENGTH}
          disabled={isSubmitting}
          aria-invalid={errors.login ? true : undefined}
          aria-describedby={errors.login ? 'login-login-error' : undefined}
        />
        {errors.login && (
          <p id="login-login-error" className="auth-field-error" role="alert">
            {errors.login}
          </p>
        )}
      </div>

      <PasswordField
        id="login-password"
        label="Пароль"
        value={password}
        onChange={(value) => {
          setPassword(value);
          if (errors.password) {
            setErrors((current) => ({ ...current, password: undefined }));
          }
          if (formError) {
            setFormError(null);
          }
        }}
        visible={showPassword}
        onToggleVisibility={() => setShowPassword((visible) => !visible)}
        error={errors.password}
        autoComplete="current-password"
        placeholder="Ваш пароль"
        maxLength={PASSWORD_MAX_LENGTH}
        disabled={isSubmitting}
        inputRef={passwordRef}
      />

      <button type="submit" className="auth-submit" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <span className="spinner" aria-hidden="true" />
            Входим…
          </>
        ) : (
          <>
            Войти
            <ArrowRightIcon />
          </>
        )}
      </button>

      <p className="auth-switch">
        Ещё нет аккаунта?
        <button
          type="button"
          className="auth-link"
          onClick={onSwitchToRegister}
        >
          Зарегистрироваться
        </button>
      </p>
    </form>
  );
}

interface AuthScreenProps {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onRegister: (input: RegisterInput) => Promise<AuthActionResult>;
  onLogin: (input: LoginInput) => Promise<AuthActionResult>;
}

export function AuthScreen({
  mode,
  onModeChange,
  onRegister,
  onLogin,
}: AuthScreenProps) {
  return (
    <AuthShell>
      <main className="auth-main">
        <section className="auth-layout" aria-labelledby="auth-title">
          <div className="auth-intro">
            <p className="eyebrow">
              <span className="eyebrow-line" aria-hidden="true" />
              Личный список задач
            </p>
            <h1 id="auth-title" className="auth-title">
              Спокойно.
              <br />
              <em>
                По списку.
                <svg
                  className="title-scribble"
                  viewBox="0 0 240 14"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 9.5C42 3 80 3.5 116 7.5c34 3.8 75 2.6 120-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </em>
            </h1>
            <p className="auth-lead">
              Создайте аккаунт, чтобы задачи были только вашими. Логин и
              пароль — без почты, подтверждений и лишних вопросов.
            </p>
            <ul className="auth-points">
              <li>
                <CheckIcon />
                У каждого аккаунта свой список задач
              </li>
              <li>
                <CheckIcon />
                Задачи сохраняются после обновления страницы
              </li>
              <li>
                <CheckIcon />
                Пароль можно показать кнопкой с глазком
              </li>
            </ul>
          </div>

          <div className="auth-card">
            <div
              className="auth-tabs"
              role="group"
              aria-label="Вход или регистрация"
            >
              <button
                type="button"
                className={`auth-tab${mode === 'register' ? ' is-active' : ''}`}
                aria-pressed={mode === 'register'}
                onClick={() => onModeChange('register')}
              >
                Регистрация
              </button>
              <button
                type="button"
                className={`auth-tab${mode === 'login' ? ' is-active' : ''}`}
                aria-pressed={mode === 'login'}
                onClick={() => onModeChange('login')}
              >
                Вход
              </button>
            </div>

            {mode === 'register' ? (
              <RegisterForm
                onRegister={onRegister}
                onSwitchToLogin={() => onModeChange('login')}
              />
            ) : (
              <LoginForm
                onLogin={onLogin}
                onSwitchToRegister={() => onModeChange('register')}
              />
            )}
          </div>
        </section>
      </main>
    </AuthShell>
  );
}

export function AuthLoadingScreen() {
  return (
    <AuthShell>
      <main className="auth-main auth-main--center">
        <div className="auth-status-card" role="status" aria-live="polite">
          <span className="auth-spinner" aria-hidden="true" />
          <p>Проверяем вход…</p>
        </div>
      </main>
    </AuthShell>
  );
}

interface AuthErrorScreenProps {
  message: string;
  onRetry: () => void;
}

export function AuthErrorScreen({ message, onRetry }: AuthErrorScreenProps) {
  return (
    <AuthShell>
      <main className="auth-main auth-main--center">
        <div className="auth-status-card auth-status-card--error" role="alert">
          <span className="state-icon" aria-hidden="true">
            <AlertIcon />
          </span>
          <h1>Не удалось проверить вход</h1>
          <p>{message}</p>
          <button type="button" className="secondary-button" onClick={onRetry}>
            <RefreshIcon />
            Попробовать снова
          </button>
        </div>
      </main>
    </AuthShell>
  );
}

export default AuthScreen;
