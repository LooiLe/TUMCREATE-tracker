'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { UserRole, ProjectStatus } from '@/types';
import { ProjectStatusBadge } from '@/components/project/ProjectStatusBadge';
import { 
  ShieldCheck, 
  Users, 
  Building2, 
  FolderKanban, 
  History, 
  UserPlus, 
  Search, 
  Filter, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Download, 
  FileSpreadsheet, 
  FileJson, 
  RotateCcw, 
  Sparkles,
  Plus,
  Edit,
  Tag,
  Calendar,
  Lock,
  Eye,
  Sliders,
  FileText
} from 'lucide-react';
import { ReportModal } from '@/components/reports/ReportModal';

export default function AdminConsolePage() {
  const { 
    currentUser, 
    setCurrentUser, 
    users, 
    projects, 
    auditLogs, 
    usersMap, 
    updateUserRole, 
    addUser, 
    updateProjectStatus, 
    updateProject,
    exportUpdatesCSV,
    exportSummaryJSON,
    resetToDefaults
  } = useStore();

  const [activeTab, setActiveTab] = useState<'users' | 'projects' | 'audit'>('users');

  // Search & Filter States
  const [userSearch, setUserSearch] = useState('');
  const [auditSearch, setAuditSearch] = useState('');
  const [auditTypeFilter, setAuditTypeFilter] = useState<string>('all');

  // New User Modal State
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserInstId, setNewUserInstId] = useState('');
  const [newUserTitle, setNewUserTitle] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('researcher');
  const [newUserDepartment, setNewUserDepartment] = useState('Electromobility & Energy Systems');

  // Is Admin?
  const isAdmin = currentUser.role === 'admin';

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const q = userSearch.toLowerCase().trim();
      return !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.institutionalId.toLowerCase().includes(q);
    });
  }, [users, userSearch]);

  // Filtered Audit Logs
  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter(log => {
      const matchesType = auditTypeFilter === 'all' || log.targetType === auditTypeFilter;
      const q = auditSearch.toLowerCase().trim();
      const actor = usersMap.get(log.actorId)?.name.toLowerCase() || '';
      const matchesQuery = !q || log.action.toLowerCase().includes(q) || (log.details && log.details.toLowerCase().includes(q)) || actor.includes(q);
      return matchesType && matchesQuery;
    });
  }, [auditLogs, auditTypeFilter, auditSearch, usersMap]);

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) return;

    addUser({
      name: newUserName.trim(),
      email: newUserEmail.trim(),
      institutionalId: newUserInstId.trim() || `TUM-${Math.floor(1000 + Math.random() * 9000)}`,
      role: newUserRole,
      title: newUserTitle.trim() || undefined,
      department: newUserDepartment.trim() || undefined,
    });

    // Reset & Close
    setNewUserName('');
    setNewUserEmail('');
    setNewUserInstId('');
    setNewUserTitle('');
    setNewUserRole('researcher');
    setShowAddUserModal(false);
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* Admin Notice & Header */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Governance & System Administration</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight mt-1">
              TUMCREATE Administration Console
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 max-w-2xl">
              Manage user accounts, assign role permissions, govern research groups, configure project leads, and inspect the real-time system audit trail.
            </p>
          </div>

          {/* Persona Switch / Admin Badge */}
          <div className="flex items-center gap-2">
            {!isAdmin && (
              <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-2.5 rounded-2xl text-xs text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-600" />
                <span>You are currently viewing as <strong>{currentUser.role.replace('_', ' ')}</strong>.</span>
                <button
                  onClick={() => {
                    const adminUser = users.find(u => u.role === 'admin') || users[users.length - 1];
                    setCurrentUser(adminUser);
                  }}
                  className="px-2 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold shadow-2xs transition-colors ml-1 cursor-pointer"
                >
                  Switch to Admin Persona
                </button>
              </div>
            )}

            <button
              onClick={() => setShowReportModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Grant Deliverables Studio</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 overflow-x-auto">
        <button
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-all ${
            activeTab === 'users'
              ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
              : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>User Accounts & Roles ({users.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('projects')}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-all ${
            activeTab === 'projects'
              ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
              : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <FolderKanban className="w-4 h-4" />
          <span>Projects Governance ({projects.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-all ${
            activeTab === 'audit'
              ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
              : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Live Audit Log ({auditLogs.length})</span>
        </button>
      </div>

      {/* TAB 1: User Accounts & Role Permissions */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          
          {/* Action Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search user by name, email, or institutional ID..."
                className="w-full pl-10 pr-4 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>

            <button
              onClick={() => setShowAddUserModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors self-start sm:self-auto cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Create User Account</span>
            </button>
          </div>

          {/* Users Table */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 dark:bg-zinc-800/60 text-zinc-500 dark:text-zinc-400 font-semibold border-b border-zinc-200 dark:border-zinc-800 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Researcher</th>
                    <th className="px-4 py-3">Institutional ID</th>
                    <th className="px-4 py-3">Department / Lab</th>
                    <th className="px-4 py-3">Assigned Role</th>
                    <th className="px-4 py-3 text-right">Quick Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {filteredUsers.map((u) => {
                    const isSelf = u.id === currentUser.id;

                    return (
                      <tr key={u.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition-colors">
                        
                        {/* User Profile */}
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs flex-shrink-0">
                              {u.name.charAt(0)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-zinc-900 dark:text-white flex items-center gap-1.5">
                                <span className="truncate">{u.name}</span>
                                {isSelf && (
                                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200 font-semibold">
                                    Current
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-zinc-500 truncate">{u.email}</div>
                            </div>
                          </div>
                        </td>

                        {/* ID */}
                        <td className="px-4 py-3 font-mono text-zinc-600 dark:text-zinc-300">
                          {u.institutionalId}
                        </td>

                        {/* Department */}
                        <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                          {u.department || 'TUMCREATE Lab'}
                        </td>

                        {/* Role Selector */}
                        <td className="px-4 py-3">
                          <select
                            value={u.role}
                            onChange={(e) => updateUserRole(u.id, e.target.value as UserRole)}
                            className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          >
                            <option value="researcher">Researcher</option>
                            <option value="project_lead">Project Lead</option>
                            <option value="admin">Administrator</option>
                          </select>
                        </td>

                        {/* Action / Switch Persona */}
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => setCurrentUser(u)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 transition-colors"
                          >
                            Switch Persona
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: Projects Governance */}
      {activeTab === 'projects' && (
        <div className="space-y-4">
          
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
              Projects Governance & Lead Assignments
            </h2>
            <Link
              href="/projects"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Go to Projects Hub →
            </Link>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 dark:bg-zinc-800/60 text-zinc-500 dark:text-zinc-400 font-semibold border-b border-zinc-200 dark:border-zinc-800 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Project</th>
                    <th className="px-4 py-3">Project Lead PI</th>
                    <th className="px-4 py-3">Timeline</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Settings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {projects.map((proj) => {
                    const lead = usersMap.get(proj.leadId);

                    return (
                      <tr key={proj.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition-colors">
                        
                        <td className="px-4 py-3.5">
                          <Link href={`/projects/${proj.id}`} className="font-bold text-zinc-900 dark:text-zinc-100 hover:text-blue-600 dark:hover:text-blue-400">
                            {proj.name}
                          </Link>
                          <div className="text-[11px] text-zinc-500 line-clamp-1 max-w-sm">
                            {proj.description}
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <select
                            value={proj.leadId}
                            onChange={(e) => updateProject(proj.id, { leadId: e.target.value })}
                            className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          >
                            {users.map(u => (
                              <option key={u.id} value={u.id}>{u.name}</option>
                            ))}
                          </select>
                        </td>

                        <td className="px-4 py-3.5 font-mono text-[11px] text-zinc-500">
                          {proj.startDate} {proj.targetEndDate ? `→ ${proj.targetEndDate}` : ''}
                        </td>

                        <td className="px-4 py-3.5">
                          <select
                            value={proj.status}
                            onChange={(e) => updateProjectStatus(proj.id, e.target.value as ProjectStatus)}
                            className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 capitalize focus:outline-none focus:ring-1 focus:ring-blue-500"
                          >
                            <option value="not_started">Not Started</option>
                            <option value="on_track">On Track</option>
                            <option value="at_risk">At Risk</option>
                            <option value="blocked">Blocked</option>
                            <option value="completed">Completed</option>
                            <option value="on_hold">On Hold</option>
                          </select>
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          <Link
                            href={`/projects/${proj.id}`}
                            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            Manage →
                          </Link>
                        </td>

                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TAB 4: Live System Audit Log */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          
          {/* Search & Filter Controls */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              
              <div className="sm:col-span-8 relative">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Search audit trail by actor, action description, or target..."
                  className="w-full pl-10 pr-4 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <div className="sm:col-span-4">
                <select
                  value={auditTypeFilter}
                  onChange={(e) => setAuditTypeFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                >
                  <option value="all">All Audit Target Types</option>
                  <option value="update">Activity Updates</option>
                  <option value="milestone">Milestones</option>
                  <option value="kpi">KPI Targets</option>
                  <option value="project">Projects</option>
                  <option value="document">Documents & Folders</option>
                  <option value="permission">Permissions & Roles</option>
                  <option value="user">User Accounts</option>
                  <option value="team">Teams</option>
                </select>
              </div>

            </div>

            <div className="flex items-center justify-between text-xs text-zinc-500 pt-1 border-t border-zinc-100 dark:border-zinc-800">
              <span>Showing <strong>{filteredAuditLogs.length}</strong> system event records</span>
              <button
                onClick={exportSummaryJSON}
                className="flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Audit Log (JSON)</span>
              </button>
            </div>
          </div>

          {/* Audit Timeline Stream */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-2xs space-y-4">
            {filteredAuditLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-500">
                No audit events found matching the search criteria.
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {filteredAuditLogs.map((log) => {
                  const actor = usersMap.get(log.actorId);
                  return (
                    <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-start gap-3">
                        <div className="w-7 h-7 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center font-bold text-xs text-zinc-600 dark:text-zinc-300 flex-shrink-0 mt-0.5 overflow-hidden">
                          {actor?.avatarUrl ? (
                            <img src={actor.avatarUrl} alt={actor.name} className="w-full h-full object-cover" />
                          ) : (
                            actor ? actor.name.charAt(0) : 'S'
                          )}
                        </div>

                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-zinc-900 dark:text-zinc-100">
                              {actor ? actor.name : log.actorId}
                            </span>
                            <span className="text-[10px] font-semibold px-2 py-0.2 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                              {log.targetType}
                            </span>
                          </div>

                          <div className="text-xs text-zinc-700 dark:text-zinc-300 font-medium">
                            {log.action}
                          </div>

                          {log.details && (
                            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                              {log.details}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="text-[11px] font-mono text-zinc-400 whitespace-nowrap self-start sm:self-auto">
                        {new Date(log.timestamp).toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      )}

      {/* Provision User Modal */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <h3 className="font-bold text-base text-zinc-900 dark:text-white">
                Provision New Researcher Account
              </h3>
              <button onClick={() => setShowAddUserModal(false)} className="text-zinc-400 hover:text-zinc-600 text-sm">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="e.g. Dr. Julian Keller"
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Institutional Email *
                </label>
                <input
                  type="email"
                  required
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="julian.keller@tum-create.edu.sg"
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Institutional ID
                  </label>
                  <input
                    type="text"
                    value={newUserInstId}
                    onChange={(e) => setNewUserInstId(e.target.value)}
                    placeholder="TUM-9021"
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Role
                  </label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  >
                    <option value="researcher">Researcher</option>
                    <option value="project_lead">Project Lead</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Department / Laboratory
                </label>
                <input
                  type="text"
                  value={newUserDepartment}
                  onChange={(e) => setNewUserDepartment(e.target.value)}
                  placeholder="e.g. Electromobility & Energy Systems"
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs"
                >
                  Provision Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Grant Deliverables & Progress Report Studio Modal */}
      <ReportModal isOpen={showReportModal} onClose={() => setShowReportModal(false)} />

    </div>
  );
}
