import { useCallback, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { usePageMeta } from '../hooks/usePageMeta';
import AuthScreen, {
  AuthErrorScreen,
  AuthLoadingScreen,
  type AuthMode,
} from './AuthPage';
import { TODO_APP_META } from './landingContent';
import TodoApp from './TodoApp';

function AppPage() {
  usePageMeta({
    title: TODO_APP_META.title,
    description: TODO_APP_META.description,
    robots: TODO_APP_META.robots,
  });

  const {
    status,
    user,
    error,
    reload,
    register,
    login,
    logout,
    expireSession,
  } = useAuth();
  const [mode, setMode] = useState<AuthMode>('register');

  const handleLogout = useCallback(async () => {
    await logout();
    setMode('login');
  }, [logout]);

  const handleUnauthorized = useCallback(() => {
    expireSession();
    setMode('login');
  }, [expireSession]);

  if (status === 'loading') {
    return <AuthLoadingScreen />;
  }

  if (status === 'error') {
    return (
      <AuthErrorScreen
        message={error ?? 'Проверьте подключение и попробуйте ещё раз.'}
        onRetry={() => {
          void reload();
        }}
      />
    );
  }

  if (status === 'anonymous' || !user) {
    return (
      <AuthScreen
        mode={mode}
        onModeChange={setMode}
        onRegister={register}
        onLogin={login}
      />
    );
  }

  return (
    <TodoApp
      user={user}
      onLogout={handleLogout}
      onUnauthorized={handleUnauthorized}
    />
  );
}

export default AppPage;
