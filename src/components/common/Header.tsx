'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { 
  Activity, 
  BarChart3,
  UserCheck, 
  FolderKanban, 
  Files,
  Users,
  Building2,
  Handshake,
  Search, 
  ShieldCheck, 
  RotateCcw,
  ChevronDown,
  Download,
  FileJson,
  FileSpreadsheet,
  Bell,
  AlertOctagon,
  Flag,
  CheckCheck,
  Check,
  Sparkles,
  KeyRound,
  LogOut
} from 'lucide-react';
import { SSOModal } from '@/components/auth/SSOModal';

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { 
    currentUser, 
    setCurrentUser, 
    signOut,
    users, 
    resetToDefaults, 
    exportUpdatesCSV, 
    exportSummaryJSON,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead 
  } = useStore();

  const [showPersonaMenu, setShowPersonaMenu] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSSOModal, setShowSSOModal] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'blocker' | 'milestone_due' | 'project_update' | 'collaboration_signal'>('all');

  const navItems = [
    { label: 'Feed', href: '/', icon: Activity },
    { label: 'Overview', href: '/overview', icon: BarChart3 },
    { label: 'Projects', href: '/projects', icon: FolderKanban },
    { label: 'Documents', href: '/documents', icon: Files },
    { label: 'People', href: '/people', icon: Users },
    { label: 'Workspace', href: '/workspace', icon: UserCheck },
    { label: 'Search', href: '/search', icon: Search },
    { label: 'Admin', href: '/admin', icon: ShieldCheck },
  ];

  const isLoginPage = pathname === '/login';

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-zinc-900/95 backdrop-blur border-b border-zinc-200 dark:border-zinc-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-3 group py-1">
              <Image 
                src="/logo.png" 
                alt="TUMCREATE Logo" 
                width={130} 
                height={28} 
                style={{ width: 'auto', height: '28px' }}
                className="h-7 w-auto object-contain group-hover:opacity-90 transition-opacity"
                priority
              />
              <div className="h-6 w-px bg-zinc-200 dark:bg-zinc-700 mx-0.5" />
              <div className="flex items-center gap-2">
                <span className="font-bold text-zinc-900 dark:text-white tracking-tight text-lg">
                  Progress
                </span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                  Pilot
                </span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            {!isLoginPage && (
              <nav className="hidden xl:flex items-center gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-zinc-800/60'
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-400'}`} />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Compact Nav for Tablet/Laptop */}
          {!isLoginPage && (
            <nav className="hidden md:flex xl:hidden items-center gap-1">
              {navItems.slice(0, 5).map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Persona Switcher & Notification Controls */}
          {!isLoginPage ? (
            <div className="flex items-center gap-2 sm:gap-3">
              
              {/* Notification Bell & Popover Drawer */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                title="Notifications and research alerts"
                className="relative text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors flex items-center border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800/80 shadow-2xs cursor-pointer"
              >
                <Bell className="w-4 h-4 text-zinc-600 dark:text-zinc-300" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-rose-600 text-white shadow-xs animate-pulse">
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-800 py-3 z-50 animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[85vh]">
                    
                    {/* Header */}
                    <div className="px-4 pb-2.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                          Research Alerts & Updates
                        </h3>
                        {unreadNotificationsCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                            {unreadNotificationsCount} new
                          </span>
                        )}
                      </div>

                      {unreadNotificationsCount > 0 && (
                        <button
                          onClick={markAllNotificationsRead}
                          className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>Mark all read</span>
                        </button>
                      )}
                    </div>

                    {/* Filter Tabs */}
                    <div className="flex items-center gap-1 px-4 py-2 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 overflow-x-auto text-[11px]">
                      {(['all', 'blocker', 'milestone_due', 'collaboration_signal', 'project_update'] as const).map((tab) => {
                        const count = notifications.filter(n => tab === 'all' || n.type === tab).length;
                        return (
                          <button
                            key={tab}
                            onClick={() => setNotifFilter(tab)}
                            className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                              notifFilter === tab
                                ? 'bg-white dark:bg-zinc-800 text-blue-600 dark:text-blue-400 shadow-2xs font-semibold'
                                : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                            }`}
                          >
                            {tab === 'all' ? 'All' : tab === 'blocker' ? '🚨 Blockers' : tab === 'milestone_due' ? '🎯 Milestones' : tab === 'collaboration_signal' ? '🤝 Collab' : '📝 Activity'}
                            {count > 0 && ` (${count})`}
                          </button>
                        );
                      })}
                    </div>

                    {/* Notification Items List */}
                    <div className="overflow-y-auto flex-1 divide-y divide-zinc-100 dark:divide-zinc-800/60 p-2 space-y-1">
                      {notifications
                        .filter(n => notifFilter === 'all' || n.type === notifFilter)
                        .map((notif) => {
                          const isBlocker = notif.type === 'blocker';
                          const isMilestone = notif.type === 'milestone_due';
                          const isCollab = notif.type === 'collaboration_signal';

                          return (
                            <div
                              key={notif.id}
                              onClick={() => {
                                markNotificationRead(notif.id);
                                if (notif.link) {
                                  setShowNotifications(false);
                                  router.push(notif.link);
                                }
                              }}
                              className={`p-2.5 rounded-xl transition-all cursor-pointer flex gap-3 ${
                                notif.read
                                  ? 'bg-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800/40 opacity-75'
                                  : isBlocker
                                  ? 'bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 hover:bg-rose-50'
                                  : isMilestone
                                  ? 'bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 hover:bg-amber-50'
                                  : isCollab
                                  ? 'bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/50 hover:bg-purple-50'
                                  : 'bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 hover:bg-blue-50'
                              }`}
                            >
                              <div className="mt-0.5 flex-shrink-0">
                                {isBlocker ? (
                                  <div className="w-6 h-6 rounded-lg bg-rose-100 dark:bg-rose-900 text-rose-600 dark:text-rose-300 flex items-center justify-center">
                                    <AlertOctagon className="w-3.5 h-3.5" />
                                  </div>
                                ) : isMilestone ? (
                                  <div className="w-6 h-6 rounded-lg bg-amber-100 dark:bg-amber-900 text-amber-600 dark:text-amber-300 flex items-center justify-center">
                                    <Flag className="w-3.5 h-3.5" />
                                  </div>
                                ) : isCollab ? (
                                  <div className="w-6 h-6 rounded-lg bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-300 flex items-center justify-center">
                                    <Handshake className="w-3.5 h-3.5" />
                                  </div>
                                ) : (
                                  <div className="w-6 h-6 rounded-lg bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300 flex items-center justify-center">
                                    <Activity className="w-3.5 h-3.5" />
                                  </div>
                                )}
                              </div>

                              <div className="flex-1 min-w-0 space-y-0.5">
                                <div className="flex items-start justify-between gap-1">
                                  <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                    {notif.title}
                                  </h4>
                                  {!notif.read && (
                                    <span className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0 mt-1" />
                                  )}
                                </div>
                                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                                  {notif.message}
                                </p>
                              </div>
                            </div>
                          );
                        })}

                      {notifications.filter(n => notifFilter === 'all' || n.type === notifFilter).length === 0 && (
                        <div className="py-8 text-center space-y-2">
                          <Check className="w-7 h-7 text-emerald-500 mx-auto" />
                          <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">All Caught Up!</p>
                          <p className="text-[11px] text-zinc-400 max-w-xs mx-auto">No pending blockers or urgent milestones for your projects.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Quick Export Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowExportMenu(!showExportMenu)}
                title="Export research reports & activity data"
                className="text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors flex items-center gap-1.5 border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800/80 shadow-2xs"
              >
                <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span className="hidden sm:inline">Export</span>
                <ChevronDown className="w-3 h-3 text-zinc-400" />
              </button>

              {showExportMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowExportMenu(false)} />
                  <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-zinc-900 rounded-xl shadow-xl border border-zinc-200 dark:border-zinc-800 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-3.5 py-1.5 border-b border-zinc-100 dark:border-zinc-800">
                      <p className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">
                        Export Research Data
                      </p>
                    </div>
                    <div className="py-1">
                      <button
                        onClick={() => {
                          exportUpdatesCSV();
                          setShowExportMenu(false);
                        }}
                        className="w-full text-left px-3.5 py-2 flex items-center gap-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 text-xs text-zinc-700 dark:text-zinc-200 transition-colors"
                      >
                        <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <div>
                          <div className="font-semibold">Updates as CSV</div>
                          <div className="text-[10px] text-zinc-400">Activity feed & tagged updates</div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          exportSummaryJSON();
                          setShowExportMenu(false);
                        }}
                        className="w-full text-left px-3.5 py-2 flex items-center gap-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 text-xs text-zinc-700 dark:text-zinc-200 transition-colors"
                      >
                        <FileJson className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        <div>
                          <div className="font-semibold">Research Summary JSON</div>
                          <div className="text-[10px] text-zinc-400">Projects, KPIs, Milestones & Teams</div>
                        </div>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Reset Demo Data Button */}
            <button
              onClick={() => {
                if (showResetConfirm) {
                  resetToDefaults();
                  setShowResetConfirm(false);
                } else {
                  setShowResetConfirm(true);
                  setTimeout(() => setShowResetConfirm(false), 3500);
                }
              }}
              title="Reset mock data to clean default"
              className="text-xs text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200 p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">
                {showResetConfirm ? 'Confirm Reset?' : 'Reset'}
              </span>
            </button>

            {/* Persona Switcher Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowPersonaMenu(!showPersonaMenu)}
                className="flex items-center gap-2.5 p-1.5 pr-3 rounded-full border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/80 hover:border-blue-400 dark:hover:border-blue-500 transition-all text-left"
              >
                <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-medium text-xs overflow-hidden">
                  {currentUser.avatarUrl ? (
                    <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
                  ) : (
                    currentUser.name.charAt(0)
                  )}
                </div>
                <div className="hidden sm:block">
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 leading-tight">
                    {currentUser.name}
                  </div>
                  <div className="text-[10px] text-zinc-500 dark:text-zinc-400 capitalize">
                    {currentUser.role.replace('_', ' ')}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 ml-0.5" />
              </button>

              {showPersonaMenu && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setShowPersonaMenu(false)} 
                  />
                  <div className="absolute right-0 mt-2 w-76 bg-white dark:bg-zinc-900 rounded-xl shadow-xl border border-zinc-200 dark:border-zinc-800 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-3.5 py-2 border-b border-zinc-100 dark:border-zinc-800">
                      <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                        Switch Active Persona
                      </p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        Test role-based visibility, admin controls & permission rules
                      </p>
                    </div>

                    <div className="py-1 max-h-80 overflow-y-auto">
                      {users.map((u) => {
                        const isSelected = u.id === currentUser.id;
                        return (
                          <button
                            key={u.id}
                            onClick={() => {
                              setCurrentUser(u);
                              setShowPersonaMenu(false);
                            }}
                            className={`w-full text-left px-3.5 py-2.5 flex items-center gap-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 transition-colors ${
                              isSelected ? 'bg-blue-50/60 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-medium' : 'text-zinc-700 dark:text-zinc-300'
                            }`}
                          >
                            <div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center text-xs font-medium text-zinc-700 dark:text-zinc-200 overflow-hidden flex-shrink-0">
                              {u.avatarUrl ? (
                                <img src={u.avatarUrl} alt={u.name} className="w-full h-full object-cover" />
                              ) : (
                                u.name.charAt(0)
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                  {u.name}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 capitalize">
                                  {u.role.replace('_', ' ')}
                                </span>
                              </div>
                              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                                {u.title || u.institutionalId}
                              </div>
                            </div>
                            {isSelected && (
                              <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                      {/* Dropdown Footer: Sign Out */}
                      <div className="p-2 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/40 space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            setShowPersonaMenu(false);
                            signOut();
                            router.push('/login');
                          }}
                          className="w-full py-1.5 px-3 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Sign Out</span>
                        </button>
                      </div>

                    </div>
                  </>
                )}
              </div>

              {/* Direct Login Quick Action Button */}
              <button
                onClick={() => router.push('/login')}
                title="Institutional Email Verification"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-all cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span className="hidden xs:inline">Institutional Login</span>
                <span className="xs:hidden">Login</span>
              </button>
            </div>
          ) : (
            <div className="text-xs text-zinc-400 font-medium">
              Institutional Access Gate
            </div>
          )}

        </div>
      </div>
      
      {/* Mobile Navigation Sub-bar */}
      {!isLoginPage && (
        <div className="md:hidden border-t border-zinc-200 dark:border-zinc-800 px-2 py-1.5 flex items-center justify-around bg-zinc-50 dark:bg-zinc-900 overflow-x-auto">
          <button
            onClick={() => setShowSSOModal(true)}
            className="flex flex-col items-center gap-1 py-1 px-2 rounded text-[10px] font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>Sign In</span>
          </button>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 py-1 px-2 rounded text-[10px] font-medium whitespace-nowrap ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      )}

      {/* Institutional Email Code & Onboarding Modal */}
      <SSOModal isOpen={showSSOModal} onClose={() => setShowSSOModal(false)} />
    </header>
  );
}
