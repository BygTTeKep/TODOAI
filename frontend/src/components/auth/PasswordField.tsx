import type { RefObject } from 'react';
import { EyeIcon, EyeOffIcon } from '../Icons';

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggleVisibility: () => void;
  error?: string;
  hint?: string;
  autoComplete: 'current-password' | 'new-password';
  placeholder?: string;
  maxLength?: number;
  disabled?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
}

export function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggleVisibility,
  error,
  hint,
  autoComplete,
  placeholder,
  maxLength = 72,
  disabled = false,
  inputRef,
}: PasswordFieldProps) {
  const toggleLabel = `${visible ? 'Скрыть' : 'Показать'} ${label.toLowerCase()}`;
  const descriptionId = error
    ? `${id}-error`
    : hint
      ? `${id}-hint`
      : undefined;

  return (
    <div className="auth-field">
      <label className="auth-label" htmlFor={id}>
        {label}
      </label>
      <div className={`auth-input-wrap${error ? ' has-error' : ''}`}>
        <input
          ref={inputRef}
          id={id}
          className="auth-input auth-input--password"
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          autoCapitalize="off"
          spellCheck={false}
          maxLength={maxLength}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={descriptionId}
        />
        <button
          type="button"
          className={`auth-eye${visible ? ' is-visible' : ''}`}
          onClick={onToggleVisibility}
          aria-label={toggleLabel}
          aria-pressed={visible}
          title={toggleLabel}
          disabled={disabled}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} className="auth-field-error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="auth-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
