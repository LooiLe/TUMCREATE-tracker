'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { History, ArrowRight } from 'lucide-react';

export default function TimelineRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    // Automatically redirect to the Completed Actions & History Archive on the Home page
    router.replace('/#archive');
  }, [router]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4 animate-pulse">
        <History className="w-6 h-6" />
      </div>
      <h1 className="text-lg font-bold text-zinc-900 dark:text-white mb-2">
        Timeline has moved to Home Page
      </h1>
      <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mb-4">
        Quarterly timeline history is now integrated directly under the Completed Actions Archive on the Home page.
      </p>
      <Link
        href="/#archive"
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
      >
        <span>Go to Completed Actions Archive</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}
