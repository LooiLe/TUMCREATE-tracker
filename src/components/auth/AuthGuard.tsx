'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { Loader2 } from 'lucide-react';

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const { isAuthenticated, isLoaded } = useStore();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!isLoaded) return;

    if (!isAuthenticated && pathname !== '/login') {
      router.replace('/login');
    }
  }, [isLoaded, isAuthenticated, pathname, router]);

  // While loading stored session state from LocalStorage, show clean skeleton
  if (!isLoaded) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-xs text-zinc-500 font-medium tracking-wide">
          Verifying institutional session...
        </p>
      </div>
    );
  }

  // If not authenticated and not on /login, prevent flashing protected UI while redirecting
  if (!isAuthenticated && pathname !== '/login') {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        <p className="text-xs text-zinc-500 font-medium tracking-wide">
          Redirecting to Institutional Login...
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
