import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { StoreProvider } from '@/lib/store';
import { Header } from '@/components/common/Header';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { ToastProvider } from '@/components/common/Toast';

import { DatabaseStatusBadge } from '@/components/DatabaseStatusBadge';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'TUMCREATE Progress — Research Activity & Milestone Platform',
  description: 'A lightweight research progress and project visibility platform for TUMCREATE research teams.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try { document.documentElement.classList.remove('dark'); localStorage.removeItem('tumcreate_theme'); } catch(e){}`,
          }}
        />
      </head>
      <body className={`${inter.className} min-h-full flex flex-col bg-zinc-50 text-zinc-900 antialiased overflow-x-hidden`}>
        <ToastProvider>
          <StoreProvider>
            <AuthGuard>
              <Header />
              <main className="flex-1 max-w-[1240px] 2xl:max-w-[1480px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
                {children}
              </main>
            </AuthGuard>
            <DatabaseStatusBadge />
            <footer className="border-t border-zinc-200 py-6 text-center text-xs text-zinc-500 bg-white">
              <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <img src="/logo.png" alt="TUMCREATE" className="h-5 w-auto object-contain" />
                  <span className="font-semibold text-zinc-700">Progress</span>
                  <span className="text-zinc-400">&bull; Phase 2 &bull; Supabase Database</span>
                </div>
                <p className="text-[11px] text-zinc-400">
                  Low-friction communication &bull; Project visibility &bull; Cloud Database Persisted
                </p>
              </div>
            </footer>
          </StoreProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
