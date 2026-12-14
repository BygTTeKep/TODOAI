import { useEffect } from 'react';
import { AlertIcon, CloseIcon } from './Icons';

const TOAST_TIMEOUT_MS = 6000;

interface ErrorToastProps {
  message: string;
  onDismiss: () => void;
}

export function ErrorToast({ message, onDismiss }: ErrorToastProps) {
  useEffect(() => {
    const timeoutId = window.setTimeout(onDismiss, TOAST_TIMEOUT_MS);
    return () => window.clearTimeout(timeoutId);
  }, [message, onDismiss]);

  return (
    <div className="toast" role="alert">
      <span className="toast-icon" aria-hidden="true">
        <AlertIcon />
      </span>
      <p className="toast-text">{message}</p>
      <button
        type="button"
        className="toast-close"
        onClick={onDismiss}
        aria-label="Закрыть уведомление"
      >
        <CloseIcon />
      </button>
    </div>
  );
}
