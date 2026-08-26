'use client';

import React from 'react';
import { DocumentExplorer } from '@/components/documents/DocumentExplorer';
import { Sparkles, Files, ShieldCheck } from 'lucide-react';

export default function DocumentsPage() {
  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-slate-800 to-zinc-900 rounded-3xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold backdrop-blur-xs mb-3">
            <Files className="w-3.5 h-3.5 text-blue-300" />
            <span>Research Repository & File Storage</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Documents & Knowledge Assets
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Centralized document hub for research papers, simulation logs, hardware specifications, and experimental test protocols organized by project folders.
          </p>
        </div>

        {/* Decorative background shape */}
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* Global Document Explorer */}
      <DocumentExplorer title="All Project & Lab Documents" />
    </div>
  );
}
