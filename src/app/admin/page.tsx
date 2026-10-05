'use client';

import React, { useState } from 'react';
import { useStore } from '@/lib/store';
import { ROLE_LABELS } from '@/types';
import {
  ShieldCheck,
  Tag,
  History,
  Plus,
  Edit2,
  Trash2,
  Users,
  CheckCircle2,
  AlertTriangle,
  RotateCcw
} from 'lucide-react';

export default function AdminPage() {
  const {
    currentUser,
    workingAreas,
    createWorkingArea,
    updateWorkingArea,
    users,
    updateUser,
    auditLogs,
    resetToDefaults,
    isLoaded,
  } = useStore();

  const isPIOrAdmin = currentUser?.role === 'pi' || currentUser?.isAdministrator;

  const [activeTab, setActiveTab] = useState<'areas' | 'users' | 'audit'>('areas');
  const [newAreaName, setNewAreaName] = useState('');
  const [newAreaDesc, setNewAreaDesc] = useState('');

  const [editingAreaId, setEditingAreaId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const handleAddArea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAreaName.trim()) return;
    createWorkingArea(newAreaName.trim(), newAreaDesc.trim() || undefined);
    setNewAreaName('');
    setNewAreaDesc('');
  };

  const handleStartEditArea = (area: typeof workingAreas[0]) => {
    setEditingAreaId(area.id);
    setEditName(area.name);
    setEditDesc(area.description || '');
  };

  const handleSaveEditArea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editingAreaId) return;
    updateWorkingArea(editingAreaId, editName.trim(), editDesc.trim() || undefined);
    setEditingAreaId(null);
  };

  if (!isLoaded) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isPIOrAdmin) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <ShieldCheck className="w-12 h-12 text-zinc-400 mb-3" />
        <h2 className="text-base font-bold text-zinc-900 dark:text-white">Administrator Access Required</h2>
        <p className="text-xs text-zinc-500 max-w-sm mt-1">
          Working area configurations and system audit logs are restricted to Principal Investigators and Administrators.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-6">
      <div className="w-full max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-purple-600" />
              <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
                Workspace Administration
              </h1>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Manage the 5 project working areas, member permissions, and live system audit logs.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (confirm('Reset workspace seed data to default?')) {
                  resetToDefaults();
                }
              }}
              className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Seed</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 mb-6 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('areas')}
            className={`pb-2.5 px-3 border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'areas'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>Working Areas ({workingAreas.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`pb-2.5 px-3 border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'users'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Member Roles & Admin Permissions</span>
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`pb-2.5 px-3 border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'audit'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-zinc-500 hover:text-zinc-900'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Audit Log History ({auditLogs.length})</span>
          </button>
        </div>

        {/* Tab 1: Working Areas */}
        {activeTab === 'areas' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white mb-1">
                Configured Working Areas
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
                These five areas organize actions, milestones, questions, and calendar activities across the project workspace.
              </p>

              <div className="space-y-3">
                {workingAreas.map((area) => (
                  <div
                    key={area.id}
                    className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-850/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Tag className="w-3.5 h-3.5 text-blue-600" />
                        <h3 className="text-sm font-bold text-zinc-900 dark:text-white">{area.name}</h3>
                        <span className="text-[10px] font-semibold px-2 py-0.2 rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300">
                          Order #{area.displayOrder}
                        </span>
                      </div>
                      {area.description && (
                        <p className="text-xs text-zinc-500 mt-1">{area.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleStartEditArea(area)}
                        className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 text-zinc-700 dark:text-zinc-300 flex items-center gap-1"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Rename / Edit</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Add New Area Form */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
              <h3 className="text-xs font-bold text-zinc-900 dark:text-white uppercase tracking-wider mb-2">
                Add Working Area
              </h3>
              <form onSubmit={handleAddArea} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Area Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newAreaName}
                    onChange={(e) => setNewAreaName(e.target.value)}
                    placeholder="e.g. Battery & Power Electronics"
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={newAreaDesc}
                    onChange={(e) => setNewAreaDesc(e.target.value)}
                    placeholder="Scope, sub-team, or equipment..."
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-sm"
                  >
                    Add Working Area
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Tab 2: Users & Admin Permissions */}
        {activeTab === 'users' && (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white mb-1">
              Project Member Roles & Permissions
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              Roles define operational responsibilities. Administrator permission allows editing system settings and working areas.
            </p>

            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {users.map((u) => (
                <div key={u.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold overflow-hidden">
                      {u.avatarUrl ? <img src={u.avatarUrl} alt={u.name} className="w-full h-full object-cover" /> : u.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                        <span>{u.name}</span>
                        {u.isAdministrator && (
                          <span className="text-[9px] bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-300 font-bold px-1.5 py-0.2 rounded">
                            Admin
                          </span>
                        )}
                      </div>
                      <div className="text-zinc-500 text-[11px]">{u.email}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={u.role}
                      onChange={(e) => updateUser(u.id, { role: e.target.value as any })}
                      className="px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200"
                    >
                      <option value="pi">PI</option>
                      <option value="research_fellow">Research Fellow</option>
                      <option value="research_engineer">Research Engineer</option>
                      <option value="research_associate">Research Associate</option>
                      <option value="research_assistant">Research Assistant</option>
                    </select>

                    <button
                      onClick={() => updateUser(u.id, { isAdministrator: !u.isAdministrator })}
                      className={`px-2.5 py-1.5 rounded-lg font-semibold border ${
                        u.isAdministrator
                          ? 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300'
                          : 'bg-zinc-100 text-zinc-600 border-zinc-200 hover:bg-zinc-200'
                      }`}
                    >
                      {u.isAdministrator ? 'Revoke Admin' : 'Make Admin'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Audit Logs */}
        {activeTab === 'audit' && (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white mb-1">
              Live Workspace Audit Trail
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              Immutable record of actions, KPI updates, milestone completions, and configuration changes.
            </p>

            {auditLogs.length === 0 ? (
              <div className="py-8 text-center text-zinc-400 dark:text-zinc-500 text-xs">
                No audit trail entries recorded yet.
              </div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
                {auditLogs.map((log) => {
                  const actor = users.find((u) => u.id === log.actorId);
                  const actorDisplay = actor?.name || (log.actorId === 'system' ? 'System Automations' : log.actorId);
                  const dateObj = new Date(log.timestamp);
                  const dateStr = !isNaN(dateObj.getTime())
                    ? `${dateObj.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                    : log.timestamp;

                  return (
                    <div key={log.id} className="pt-2 text-xs flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {log.details || log.action}
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-0.5">
                          By <span className="text-zinc-600 dark:text-zinc-300 font-medium">{actorDisplay}</span> • Target: <code className="font-mono text-[10px] bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 rounded">{log.targetType}/{log.targetId}</code>
                        </div>
                      </div>
                      <span className="text-[10px] text-zinc-400 shrink-0 font-mono text-right">
                        {dateStr}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      </div>

      {/* Edit Area Modal */}
      {editingAreaId && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-sm w-full p-5 shadow-2xl animate-in fade-in zoom-in-95">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white mb-2">
              Rename Working Area
            </h3>
            <form onSubmit={handleSaveEditArea} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Description</label>
                <input
                  type="text"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingAreaId(null)}
                  className="px-3 py-1.5 text-zinc-600 hover:bg-zinc-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-blue-600 text-white font-semibold rounded-lg"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
