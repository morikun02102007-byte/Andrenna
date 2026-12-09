import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ClerkFailed,
  ClerkLoaded,
  ClerkLoading,
  ClerkProvider,
} from '@clerk/react';
import App from './App.tsx';
import './index.css';
import { ThemeProvider } from './lib/theme';
import { LanguageProvider } from './lib/i18n';
import { fetchPublicConfig } from './lib/andrennaService';

class RootErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const LoadingScreen = () => (
  <div className="min-h-screen w-full bg-white dark:bg-[#0B0B0B] flex items-center justify-center">
    <div className="text-xs tracking-[0.22em] uppercase text-neutral-400 dark:text-neutral-500 animate-pulse">
      ANDRENNA
    </div>
  </div>
);

const RootShell: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [clerkPublishableKey, setClerkPublishableKey] = useState('');

  useEffect(() => {
    let mounted = true;
    fetchPublicConfig()
      .then((cfg) => {
        if (!mounted) return;
        setClerkPublishableKey(cfg.clerkPublishableKey || '');
      })
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (!ready) {
    return <LoadingScreen />;
  }

  const hasValidClerkKey = Boolean(
    clerkPublishableKey && clerkPublishableKey.startsWith('pk_')
  );

  if (hasValidClerkKey) {
    return (
      <RootErrorBoundary fallback={<App clerkEnabled={false} />}>
        <ClerkProvider publishableKey={clerkPublishableKey} afterSignOutUrl="/">
          <ClerkLoading>
            <LoadingScreen />
          </ClerkLoading>
          <ClerkFailed>
            <App clerkEnabled={false} />
          </ClerkFailed>
          <ClerkLoaded>
            <App clerkEnabled />
          </ClerkLoaded>
        </ClerkProvider>
      </RootErrorBoundary>
    );
  }

  return <App clerkEnabled={false} />;
};

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <ThemeProvider>
      <RootShell />
    </ThemeProvider>
  </LanguageProvider>
);
