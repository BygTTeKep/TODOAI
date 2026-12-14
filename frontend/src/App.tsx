import { useEffect, useState } from 'react';
import AppPage from './pages/AppPage';
import LandingPage from './pages/LandingPage';

export function normalizePathname(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed || '/';
}

function usePathname(): string {
  const [pathname, setPathname] = useState(() =>
    normalizePathname(window.location.pathname),
  );

  useEffect(() => {
    const handlePopState = () => {
      setPathname(normalizePathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  return pathname;
}

function App() {
  const pathname = usePathname();

  if (pathname === '/app') {
    return <AppPage />;
  }

  return <LandingPage />;
}

export default App;
