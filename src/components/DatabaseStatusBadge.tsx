'use client';

import React, { useEffect, useState } from 'react';
import { Database, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { useStore } from '@/lib/store';

interface DbStatus {
  connected: boolean;
  message: string;
  latencyMs?: string;
  isVercel?: boolean;
  environment?: string;
}

export function DatabaseStatusBadge() {
  const { lastSyncedAt, isSyncing } = useStore();
  const [status, setStatus] = useState<DbStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [showFull, setShowFull] = useState(false);
  const [syncTimeAgo, setSyncTimeAgo] = useState('Just now');

  const checkStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/db-check');
      const data = await res.json();
      setStatus({
        connected: data.connected === true,
        message: data.message,
        latencyMs: data.latencyMs,
        isVercel: data.isVercel,
        environment: data.environment,
      });
    } catch {
      setStatus({
        connected: false,
        message: 'Could not connect to /api/db-check endpoint.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  useEffect(() => {
    const updateAgo = () => {
      if (!lastSyncedAt) {
        setSyncTimeAgo('On app load');
        return;
      }
      const diffSec = Math.floor((Date.now() - lastSyncedAt.getTime()) / 1000);
      if (diffSec < 45) {
        setSyncTimeAgo('Just now');
      } else if (diffSec < 90) {
        setSyncTimeAgo('1m ago');
      } else {
        setSyncTimeAgo(`${Math.floor(diffSec / 60)}m ago`);
      }
    };

    updateAgo();
    const interval = setInterval(updateAgo, 15000);
    return () => clearInterval(interval);
  }, [lastSyncedAt]);

  return (
    <div
      className="fixed bottom-3 right-3 z-50"
      onMouseEnter={() => setShowFull(true)}
      onMouseLeave={() => { if (!expanded) setShowFull(false); }}
    >
      {!showFull ? (
        /* Minimal dot indicator */
        <button
          onClick={() => { setShowFull(true); setExpanded(!expanded); }}
          className={`w-6 h-6 rounded-full flex items-center justify-center shadow-md border transition-all ${
            loading || isSyncing
              ? 'bg-zinc-800 border-zinc-600'
              : status?.connected
              ? 'bg-emerald-950/80 border-emerald-700/50 hover:bg-emerald-900'
              : 'bg-rose-950/80 border-rose-700/50 hover:bg-rose-900'
          }`}
          title={
            isSyncing 
              ? 'Syncing data...' 
              : loading 
              ? 'Checking DB...' 
              : status?.connected 
              ? `DB Connected (${status.latencyMs}) · Synced ${syncTimeAgo}` 
              : 'DB Disconnected'
          }
        >
          <span className={`w-2 h-2 rounded-full ${
            loading || isSyncing ? 'bg-amber-400 animate-pulse' : status?.connected ? 'bg-emerald-400' : 'bg-rose-400'
          }`} />
        </button>
      ) : (
        /* Expanded badge */
        <div
          onClick={() => setExpanded(!expanded)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer shadow-md transition-all border backdrop-blur-md ${
            loading
              ? 'bg-zinc-900/80 text-zinc-300 border-zinc-700'
              : status?.connected
              ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/50 hover:bg-emerald-900/90'
              : 'bg-rose-950/80 text-rose-300 border-rose-700/50 hover:bg-rose-900/90'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          {loading ? (
            <span className="flex items-center gap-1.5">
              <RefreshCw className="w-3 h-3 animate-spin" /> Checking DB...
            </span>
          ) : isSyncing ? (
            <span className="flex items-center gap-1.5 text-amber-300">
              <RefreshCw className="w-3 h-3 animate-spin text-amber-400" /> Syncing...
            </span>
          ) : status?.connected ? (
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Connected &bull; Synced {syncTimeAgo}
            </span>
          ) : (
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-400"></span>
              DB Disconnected
            </span>
          )}
        </div>
      )}

      {expanded && status && (
        <div className="mt-2 p-3 w-72 bg-zinc-900/95 border border-zinc-700/80 rounded-xl shadow-2xl backdrop-blur-md text-xs text-zinc-300 space-y-2">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
            <span className="font-semibold text-white">Database Status</span>
            <button 
              onClick={(e) => { e.stopPropagation(); checkStatus(); }}
              className="text-zinc-400 hover:text-white flex items-center gap-1 text-[11px]"
              title="Test connection latency"
            >
              <RefreshCw className="w-3 h-3" /> Test Ping
            </button>
          </div>
          <p className="text-[11px] text-zinc-400">{status.message}</p>
          <div className="grid grid-cols-2 gap-1 text-[10px] text-zinc-400 pt-1">
            <div>Environment: <span className="text-zinc-200">{status.environment || 'local'}</span></div>
            <div>Platform: <span className="text-zinc-200">{status.isVercel ? 'Vercel' : 'Local'}</span></div>
            <div>Data Sync: <span className="text-zinc-200">{isSyncing ? 'Syncing...' : syncTimeAgo}</span></div>
            <div>Auto-Sync: <span className="text-emerald-400">Smart Heartbeat</span></div>
          </div>
        </div>
      )}
    </div>
  );
}
