'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import {
  CheckSquare,
  Target,
  Calendar as CalendarIcon,
  Users,
  HelpCircle,
  Bell,
  RotateCcw,
  ChevronDown,
  Download,
  FileJson,
  FileSpreadsheet,
  Check,
  CheckCheck,
  Sparkles,
  LogOut,
  AlertCircle,
  Clock,
  Briefcase,
  Lock,
  Eye,
  EyeOff,
  History,
  UserCheck,
  Camera,
  Upload,
  Trash2,
  UserCog,
  Smile,
  Layers,
  FileText
} from 'lucide-react';
import { AVAILABILITY_LABELS, AvailabilityStatus, ROLE_LABELS, UserRole, User } from '@/types';
import { ReportModal } from '@/components/reports/ReportModal';

const AVATAR_PRESETS = [
  { label: 'Executive / PI', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=250&auto=format&fit=crop&q=80' },
  { label: 'Senior Scientist', url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=250&auto=format&fit=crop&q=80' },
  { label: 'Lead Engineer', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=250&auto=format&fit=crop&q=80' },
  { label: 'AI Researcher', url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=250&auto=format&fit=crop&q=80' },
  { label: 'Research Assistant', url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=250&auto=format&fit=crop&q=80' },
  { label: 'Faculty Director', url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=250&auto=format&fit=crop&q=80' },
  { label: 'Postdoc Fellow', url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=250&auto=format&fit=crop&q=80' },
  { label: 'Systems Engineer', url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=250&auto=format&fit=crop&q=80' },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    currentUser,
    setCurrentUser,
    signOut,
    users,
    updateUser,
    updateAvailabilityStatus,
    resetToDefaults,
    exportActionsCSV,
    exportWorkspaceJSON,
    workingAreas,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead
  } = useStore();

  const [showPersonaMenu, setShowPersonaMenu] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  // Status edit form state
  const [newStatus, setNewStatus] = useState<AvailabilityStatus>(currentUser?.availabilityStatus || 'active');
  const [newNote, setNewNote] = useState(currentUser?.availabilityNote || '');
  const [newReturnDate, setNewReturnDate] = useState(currentUser?.returnDate || '');

  // Profile edit form state
  const [editName, setEditName] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('intern');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [editWorkingAreaIds, setEditWorkingAreaIds] = useState<string[]>(['general']);
  const [workingAreaError, setWorkingAreaError] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isSavedToast, setIsSavedToast] = useState(false);
  const [isOnboarding, setIsOnboarding] = useState(false);

  const toggleEditWorkingArea = (id: string) => {
    if (editWorkingAreaIds.includes(id)) {
      if (editWorkingAreaIds.length <= 1) {
        setWorkingAreaError('Minimally one working area or leadership role must be assigned.');
        return;
      }
      setEditWorkingAreaIds(editWorkingAreaIds.filter(a => a !== id));
      setWorkingAreaError(null);
    } else {
      setEditWorkingAreaIds([...editWorkingAreaIds, id]);
      setWorkingAreaError(null);
    }
  };

  const openProfileModal = () => {
    if (!currentUser) return;
    setEditName(currentUser.name || '');
    setEditTitle(currentUser.title || '');
    setEditEmail(currentUser.email || '');
    setEditRole(currentUser.role || 'intern');
    setEditAvatarUrl(currentUser.avatarUrl || '');
    const userAreas = currentUser.workingAreaIds && currentUser.workingAreaIds.length > 0
      ? currentUser.workingAreaIds
      : (currentUser.primaryWorkingAreaId ? [currentUser.primaryWorkingAreaId] : ['general']);
    setEditWorkingAreaIds(userAreas);
    setWorkingAreaError(null);
    setNewPassword('');
    setConfirmPassword('');
    setShowNewPassword(false);
    setPasswordError(null);
    setIsOnboarding(false);
    setShowPersonaMenu(false);
    setShowProfileModal(true);
  };

  const handleAvatarFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size exceeds 5MB limit. Please choose a smaller photo.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (typeof ev.target?.result === 'string') {
          setEditAvatarUrl(ev.target.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    if (newPassword.trim()) {
      if (newPassword.trim().length < 6) {
        setPasswordError('New password must be at least 6 characters long.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setPasswordError('Passwords do not match. Please re-enter.');
        return;
      }
    }

    if (editWorkingAreaIds.length === 0) {
      setWorkingAreaError('Minimally one working area or leadership role must be assigned.');
      return;
    }

    const updates: Partial<User> = {
      name: editName.trim() || currentUser.name,
      title: editTitle.trim() || undefined,
      email: editEmail.trim() || currentUser.email,
      role: editRole,
      avatarUrl: editAvatarUrl.trim() || undefined,
      primaryWorkingAreaId: editWorkingAreaIds[0] || 'general',
      workingAreaIds: editWorkingAreaIds,
      ...(newPassword.trim() ? { password: newPassword.trim() } : {}),
    };

    updateUser(currentUser.id, updates);
    setIsSavedToast(true);
    setTimeout(() => {
      setIsSavedToast(false);
      setShowProfileModal(false);
      setIsOnboarding(false);
      setNewPassword('');
      setConfirmPassword('');
      setPasswordError(null);
    }, 600);
  };

  // Automatically open "Edit Profile / Complete Details" popup when newly registered
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const shouldOpen = localStorage.getItem('tumcreate_open_profile_onboarding') === 'true';
    if (shouldOpen && currentUser) {
      localStorage.removeItem('tumcreate_open_profile_onboarding');
      setEditName(currentUser.name || '');
      setEditTitle(currentUser.title || (currentUser.role === 'intern' ? 'Research Intern' : 'Research Associate'));
      setEditEmail(currentUser.email || '');
      setEditRole(currentUser.role || 'intern');
      setEditAvatarUrl(currentUser.avatarUrl || '');
      const userAreas = currentUser.workingAreaIds && currentUser.workingAreaIds.length > 0
        ? currentUser.workingAreaIds
        : (currentUser.primaryWorkingAreaId ? [currentUser.primaryWorkingAreaId] : ['general']);
      setEditWorkingAreaIds(userAreas);
      setWorkingAreaError(null);
      setIsOnboarding(true);
      setShowPersonaMenu(false);
      setShowProfileModal(true);
    }
  }, [currentUser]);

  const navItems = [
    { label: 'Actions', href: '/', icon: CheckSquare },
    { label: 'KPIs & Milestones', href: '/kpis', icon: Target },
    { label: 'Calendar', href: '/calendar', icon: CalendarIcon },
    { label: 'Members', href: '/members', icon: Users },
    { label: 'Questions', href: '/questions', icon: HelpCircle },
  ];

  const isLoginPage = pathname === '/login';

  const handleSaveStatus = (e: React.FormEvent) => {
    e.preventDefault();
    updateAvailabilityStatus(newStatus, newNote, newReturnDate);
    setShowStatusModal(false);
  };

  const currentStatusConfig = currentUser ? AVAILABILITY_LABELS[currentUser.availabilityStatus] : AVAILABILITY_LABELS.active;

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-zinc-900/95 backdrop-blur border-b border-zinc-200 dark:border-zinc-800 transition-colors">
        <div className="w-full max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6">
          <div className="flex items-center justify-between gap-2 md:gap-4 h-16">

            {/* Logo & Brand */}
            <div className="flex items-center shrink-0">
              <Link href="/" className="flex items-center gap-2.5 group py-1 shrink-0">
                <Image
                  src="/logo.png"
                  alt="TUMCREATE Logo"
                  width={216}
                  height={24}
                  style={{ width: '110px', height: 'auto' }}
                  className="object-contain group-hover:opacity-90 transition-opacity shrink-0"
                  priority
                />
                <div className="h-5 w-px bg-zinc-200 dark:bg-zinc-700 mx-0.5 shrink-0" />
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-bold text-zinc-900 dark:text-white tracking-tight text-base whitespace-nowrap">
                    Progress
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300 uppercase tracking-wider whitespace-nowrap">
                    Workspace
                  </span>
                </div>
              </Link>
            </div>

            {/* Navigation Tabs */}
            {!isLoginPage && (
              <nav className="hidden md:flex items-center gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${isActive
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 shadow-xs'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                        }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600 dark:text-blue-400' : ''}`} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            )}

            {/* Right Actions */}
            {!isLoginPage && (
              <div className="flex items-center gap-1.5 sm:gap-2">
                {/* Export Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setShowExportMenu(!showExportMenu)}
                    title="Export Data"
                    className="p-2 text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                  >
                    <Download className="w-4 h-4" />
                  </button>

                  {showExportMenu && (
                    <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-zinc-900 rounded-xl shadow-xl border border-zinc-200 dark:border-zinc-800 py-1.5 z-50 text-xs animate-in fade-in zoom-in-95">
                      <div className="px-3 py-1 font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider text-[10px]">
                        Reporting & Export
                      </div>
                      <button
                        onClick={() => { setShowReportModal(true); setShowExportMenu(false); }}
                        className="w-full text-left px-3 py-2 hover:bg-blue-50 dark:hover:bg-blue-950/40 flex items-center justify-between text-blue-700 dark:text-blue-300 font-semibold transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          <span>Progress Report</span>
                        </div>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-bold uppercase">
                          Word / PDF
                        </span>
                      </button>
                      <div className="my-1 border-t border-zinc-100 dark:border-zinc-800" />
                      <button
                        onClick={() => { exportActionsCSV(); setShowExportMenu(false); }}
                        className="w-full text-left px-3 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Actions (CSV)</span>
                      </button>
                      <button
                        onClick={() => { exportWorkspaceJSON(); setShowExportMenu(false); }}
                        className="w-full text-left px-3 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                      >
                        <FileJson className="w-3.5 h-3.5 text-amber-600" />
                        <span>Full Workspace (JSON)</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Reset Data
                <button
                  onClick={() => setShowResetConfirm(true)}
                  title="Reset Demo Data"
                  className="p-2 text-zinc-500 hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button> */}

                {/* Notifications Bell */}
                <div className="relative">
                  <button
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="p-2 text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg relative transition-colors"
                    aria-label="Notifications"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadNotificationsCount > 0 && (
                      <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-white dark:ring-zinc-900 animate-pulse" />
                    )}
                  </button>

                  {showNotifications && (
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-zinc-900 rounded-xl shadow-2xl border border-zinc-200 dark:border-zinc-800 py-2 z-50 animate-in fade-in zoom-in-95">
                      <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-100 dark:border-zinc-800">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-zinc-900 dark:text-white">Notifications</span>
                          {unreadNotificationsCount > 0 && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
                              {unreadNotificationsCount} new
                            </span>
                          )}
                        </div>
                        {unreadNotificationsCount > 0 && (
                          <button
                            onClick={() => markAllNotificationsRead()}
                            className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center gap-1 font-medium"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                            Mark all read
                          </button>
                        )}
                      </div>

                      <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/60">
                        {notifications.length === 0 ? (
                          <div className="px-4 py-8 text-center text-xs text-zinc-400">
                            No notifications right now
                          </div>
                        ) : (
                          notifications.map((notif) => (
                            <div
                              key={notif.id}
                              onClick={() => {
                                markNotificationRead(notif.id);
                                if (notif.targetType === 'action') router.push('/');
                                if (notif.targetType === 'kpi' || notif.targetType === 'milestone') router.push('/kpis');
                                if (notif.targetType === 'event') router.push('/calendar');
                                if (notif.targetType === 'question') router.push('/questions');
                                setShowNotifications(false);
                              }}
                              className={`p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 cursor-pointer transition-colors ${!notif.isRead ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                                }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="font-semibold text-xs text-zinc-900 dark:text-zinc-100">
                                  {notif.title}
                                </div>
                                <span className="text-[10px] text-zinc-400 shrink-0">
                                  {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                              <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-1 leading-snug">
                                {notif.body}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="h-6 w-px bg-zinc-200 dark:bg-zinc-800 mx-1" />

                {/* User Persona & Status Menu */}
                <div className="relative">
                  <button
                    onClick={() => setShowPersonaMenu(!showPersonaMenu)}
                    className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <div className="relative">
                      <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs overflow-hidden border border-zinc-200 dark:border-zinc-700">
                        {currentUser?.avatarUrl ? (
                          <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
                        ) : (
                          currentUser?.name?.charAt(0) || 'U'
                        )}
                      </div>
                      <span
                        className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-zinc-900"
                        style={{ backgroundColor: currentStatusConfig.color }}
                        title={currentStatusConfig.label}
                      />
                    </div>

                    <div className="text-left hidden lg:block">
                      <div className="text-xs font-semibold text-zinc-900 dark:text-white leading-tight flex items-center gap-1.5">
                        <span className="truncate max-w-[130px]">{currentUser?.name}</span>
                        {currentUser?.isAdministrator && (
                          <span className="text-[9px] bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-300 font-bold px-1 py-0.2 rounded">
                            Admin
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-zinc-500 dark:text-zinc-400 leading-tight">
                        {ROLE_LABELS[currentUser?.role || 'research_assistant']}
                      </div>
                    </div>

                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400 ml-0.5" />
                  </button>

                  {showPersonaMenu && (
                    <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-zinc-900 rounded-xl shadow-2xl border border-zinc-200 dark:border-zinc-800 py-2 z-50 text-xs animate-in fade-in zoom-in-95">
                      {/* Active Persona Banner */}
                      <div className="px-3 py-2.5 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-850/50 rounded-t-xl">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-zinc-900 dark:text-white text-xs truncate">
                              {currentUser?.name}
                            </div>
                            <div className="text-zinc-500 dark:text-zinc-400 text-[10px] truncate">{currentUser?.email}</div>
                          </div>
                          <span className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${currentStatusConfig.badgeClass}`}>
                            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: currentStatusConfig.color }} />
                            {currentStatusConfig.label}
                          </span>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-zinc-200/60 dark:border-zinc-700/60 grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={openProfileModal}
                            className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 font-semibold text-[11px] transition-colors cursor-pointer"
                          >
                            <UserCog className="w-3.5 h-3.5" />
                            <span>Edit Profile</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowPersonaMenu(false);
                              setNewStatus(currentUser.availabilityStatus);
                              setNewNote(currentUser.availabilityNote || '');
                              setNewReturnDate(currentUser.returnDate || '');
                              setShowStatusModal(true);
                            }}
                            className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700 font-medium text-[11px] transition-colors cursor-pointer"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Set Status</span>
                          </button>
                        </div>
                      </div>

                      <div className="pt-1">
                        <button
                          onClick={() => {
                            setShowPersonaMenu(false);
                            signOut();
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 dark:text-rose-400 flex items-center gap-2"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

              </div>
            )}
          </div>
        </div>

        {/* Mobile Navigation */}
        {!isLoginPage && (
          <div className="md:hidden border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 flex items-center justify-around overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded text-[10px] font-medium whitespace-nowrap ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        )}
      </header>

      {/* Update Availability Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-5 shadow-2xl animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-1">
              Update Availability Status
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              Keep your team updated on your current presence and working location.
            </p>

            <form onSubmit={handleSaveStatus} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Current Status
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(['active', 'vacation', 'sick', 'away', 'on_leave'] as AvailabilityStatus[]).map((st) => {
                    const cfg = AVAILABILITY_LABELS[st];
                    const isPicked = newStatus === st;
                    return (
                      <button
                        type="button"
                        key={st}
                        onClick={() => setNewStatus(st)}
                        className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-medium text-left transition-all ${isPicked
                            ? 'border-blue-600 bg-blue-50/50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300 shadow-xs'
                            : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                          }`}
                      >
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cfg.color }} />
                        <span className="truncate">{cfg.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Status Note / Location
                </label>
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="e.g. In CREATE Tower Lab B, or Working remotely"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {(newStatus === 'vacation' || newStatus === 'away' || newStatus === 'on_leave' || newStatus === 'sick') && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Expected Return Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={newReturnDate}
                    onChange={(e) => setNewReturnDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowStatusModal(false)}
                  className="px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
                >
                  Save Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-sm w-full p-5 shadow-2xl">
            <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center mb-3">
              <RotateCcw className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white mb-1">
              Reset Workspace to PRD v7 Defaults?
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              This will restore all default Actions, KPIs, Milestones, Calendar Events, Questions, and Members.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  resetToDefaults();
                  setShowResetConfirm(false);
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile & Avatar Modal */}
      {showProfileModal && currentUser && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="relative bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full shadow-2xl animate-in fade-in zoom-in-95 my-auto flex flex-col max-h-[calc(100dvh-2rem)] sm:max-h-[min(90vh,820px)] overflow-hidden">
            {/* Pinned Modal Header */}
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-zinc-100 dark:border-zinc-800 shrink-0 bg-white dark:bg-zinc-900 z-10">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300 flex items-center justify-center shrink-0">
                  <UserCog className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-zinc-900 dark:text-white leading-tight">
                    {isOnboarding ? 'Complete Your Profile' : 'Edit Profile & Information'}
                  </h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    {isOnboarding
                      ? 'Welcome to TUMCREATE Progress! Set your role, title, and profile picture.'
                      : 'Customize your name, role, title, and profile photo.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowProfileModal(false);
                  setIsOnboarding(false);
                }}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              {/* Scrollable Form Body */}
              <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
                {/* Onboarding Welcome Banner */}
                {isOnboarding && (
                  <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <div className="font-bold text-blue-900 dark:text-blue-100">Welcome to TUMCREATE Progress! 🎉</div>
                      <div className="text-blue-700 dark:text-blue-300 text-[11px] mt-0.5">
                        Your institutional account is verified. Confirm your system role and profile details to get started.
                      </div>
                    </div>
                  </div>
                )}

                {/* Avatar Section */}
                <div className="p-3.5 bg-zinc-50 dark:bg-zinc-850/60 rounded-xl border border-zinc-100 dark:border-zinc-800">
                  <label className="block text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider mb-2.5">
                    Profile Picture
                  </label>

                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    {/* Avatar Preview */}
                    <div className="relative shrink-0">
                      <div className="w-20 h-20 rounded-full bg-blue-600 text-white font-bold text-xl flex items-center justify-center border-2 border-white dark:border-zinc-800 shadow-md overflow-hidden ring-2 ring-blue-500/20">
                        {editAvatarUrl ? (
                          <img src={editAvatarUrl} alt={editName || 'Avatar'} className="w-full h-full object-cover" />
                        ) : (
                          (editName || 'U').charAt(0)
                        )}
                      </div>
                      <span
                        className="absolute bottom-1 right-1 w-4 h-4 rounded-full ring-2 ring-white dark:ring-zinc-900"
                        style={{ backgroundColor: currentStatusConfig.color }}
                        title="Current availability status"
                      />
                    </div>

                    {/* Avatar Actions */}
                    <div className="flex-1 w-full space-y-2">
                      <div className="flex items-center gap-2">
                        {/* Local File Upload */}
                        <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-200 cursor-pointer shadow-2xs transition-colors">
                          <Upload className="w-3.5 h-3.5 text-blue-600" />
                          <span>Upload Photo</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleAvatarFileUpload}
                            className="hidden"
                          />
                        </label>

                        {/* Remove Button */}
                        {editAvatarUrl && (
                          <button
                            type="button"
                            onClick={() => setEditAvatarUrl('')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 text-xs font-semibold transition-colors cursor-pointer"
                            title="Remove custom photo and use initials avatar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>

                      {/* Image URL Input */}
                      <div>
                        <input
                          type="url"
                          value={editAvatarUrl}
                          onChange={(e) => setEditAvatarUrl(e.target.value)}
                          placeholder="Or paste an image URL (https://...)"
                          className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Preset Avatars Grid */}
                  <div className="mt-3 pt-3 border-t border-zinc-200/60 dark:border-zinc-750">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                        Quick Preset Avatars:
                      </span>
                      <span className="text-[10px] text-zinc-400">Click to select</span>
                    </div>
                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                      {AVATAR_PRESETS.map((preset, idx) => {
                        const isSelected = editAvatarUrl === preset.url;
                        return (
                          <button
                            type="button"
                            key={idx}
                            onClick={() => setEditAvatarUrl(preset.url)}
                            title={preset.label}
                            className={`relative rounded-full aspect-square overflow-hidden border-2 transition-transform hover:scale-105 cursor-pointer ${isSelected
                                ? 'border-blue-600 ring-2 ring-blue-500/50 scale-105'
                                : 'border-transparent opacity-80 hover:opacity-100'
                              }`}
                          >
                            <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                            {isSelected && (
                              <div className="absolute inset-0 bg-blue-600/30 flex items-center justify-center">
                                <Check className="w-3 h-3 text-white drop-shadow" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Personal Details Fields */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="e.g. Prof. Dr. Markus Bauer"
                      className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        System Role
                      </label>
                      <select
                        value={editRole}
                        onChange={(e) => {
                          const newRole = e.target.value as UserRole;
                          setEditRole(newRole);
                          if (!editTitle || editTitle === 'Research Associate' || editTitle === 'Research Intern' || editTitle === 'Research Assistant') {
                            setEditTitle(ROLE_LABELS[newRole] || 'Researcher');
                          }
                        }}
                        className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="pi">Principal Investigator (PI)</option>
                        <option value="research_fellow">Research Fellow</option>
                        <option value="research_engineer">Research Engineer</option>
                        <option value="research_associate">Research Associate</option>
                        <option value="research_assistant">Research Assistant</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Job Title / Designation
                      </label>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="e.g. Research Intern"
                        className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      placeholder="e.g. user@tum-create.edu.sg"
                      className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        <span className="flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          <span>Assigned Working Area / Research Track <span className="text-rose-500">*</span></span>
                        </span>
                      </label>
                      <span className="text-[10px] text-zinc-400 font-medium">Minimally 1 required</span>
                    </div>

                    {workingAreaError && (
                      <div className="mb-2 p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-[11px] text-rose-600 dark:text-rose-400">
                        {workingAreaError}
                      </div>
                    )}

                    <div className="space-y-1.5 max-h-48 overflow-y-auto p-1.5 bg-zinc-50 dark:bg-zinc-800/80 rounded-xl border border-zinc-200 dark:border-zinc-700">
                      {/* General Leadership Option */}
                      <div
                        onClick={() => toggleEditWorkingArea('general')}
                        className={`flex items-start gap-2.5 p-2 rounded-lg cursor-pointer transition-colors text-xs border ${
                          editWorkingAreaIds.includes('general')
                            ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-300 dark:border-purple-800 text-purple-900 dark:text-purple-200 font-semibold'
                            : 'bg-white dark:bg-zinc-850 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={editWorkingAreaIds.includes('general')}
                          onChange={() => {}}
                          className="mt-0.5 rounded text-purple-600 focus:ring-purple-500 pointer-events-none"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-extrabold uppercase tracking-wider bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-300">
                              Leadership
                            </span>
                            <span className="truncate">Cross-Track / General Leadership</span>
                          </div>
                          <p className="text-[10px] font-normal text-zinc-500 dark:text-zinc-400 mt-0.5">
                            PI, Project Management, and cross-cutting research initiatives.
                          </p>
                        </div>
                      </div>

                      {/* Research Tracks */}
                      {workingAreas.map((w, idx) => {
                        const isChecked = editWorkingAreaIds.includes(w.id);
                        return (
                          <div
                            key={w.id}
                            onClick={() => toggleEditWorkingArea(w.id)}
                            className={`flex items-start gap-2.5 p-2 rounded-lg cursor-pointer transition-colors text-xs border ${
                              isChecked
                                ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800 text-blue-900 dark:text-blue-200 font-semibold'
                                : 'bg-white dark:bg-zinc-850 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {}}
                              className="mt-0.5 rounded text-blue-600 focus:ring-blue-500 pointer-events-none"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-extrabold uppercase tracking-wider bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300">
                                  Track {idx + 1}
                                </span>
                                <span className="truncate">{w.name}</span>
                              </div>
                              {w.description && (
                                <p className="text-[10px] font-normal text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-1">
                                  {w.description}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[10px] text-zinc-400 mt-1">
                      Assigns your profile under research tracks for KPI milestones and deliverable filtering. Multiple areas can be selected.
                    </p>
                  </div>

                  {/* Password & Security Section */}
                  <div className="pt-3 border-t border-zinc-200/60 dark:border-zinc-700">
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5 uppercase tracking-wider">
                        <Lock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span>Security & Password</span>
                      </label>
                      <span className="text-[10px] text-zinc-400">Optional</span>
                    </div>

                    <div className="p-3 bg-zinc-50 dark:bg-zinc-850/60 rounded-xl border border-zinc-100 dark:border-zinc-800 space-y-2.5">
                      {passwordError && (
                        <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{passwordError}</span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                            New Password
                          </label>
                          <div className="relative">
                            <input
                              type={showNewPassword ? 'text' : 'password'}
                              value={newPassword}
                              onChange={(e) => {
                                setNewPassword(e.target.value);
                                if (passwordError) setPasswordError(null);
                              }}
                              placeholder="Min 6 characters"
                              className="w-full text-xs px-3 py-2 pr-9 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                            />
                            <button
                              type="button"
                              onClick={() => setShowNewPassword(!showNewPassword)}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
                            >
                              {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                            Confirm New Password
                          </label>
                          <input
                            type={showNewPassword ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => {
                              setConfirmPassword(e.target.value);
                              if (passwordError) setPasswordError(null);
                            }}
                            placeholder="Repeat password"
                            className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>

                      <p className="text-[10px] text-zinc-400">
                        Leave blank to keep your existing password unchanged.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Info Note */}
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30 rounded-lg p-2.5 flex items-start gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                  <span>
                    Updates to your profile and details sync in real time across all Actions, KPIs, Calendar events, Questions, and the Members directory.
                  </span>
                </div>
              </div>

              {/* Pinned Modal Actions Footer */}
              <div className="flex items-center justify-between p-3.5 sm:px-6 sm:py-3.5 border-t border-zinc-100 dark:border-zinc-800 shrink-0 bg-zinc-50/80 dark:bg-zinc-850/80 backdrop-blur-xs">
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileModal(false);
                    setIsOnboarding(false);
                  }}
                  className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
                >
                  {isOnboarding ? 'Skip for Now' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isSavedToast}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white rounded-lg shadow-sm transition-all cursor-pointer ${isSavedToast
                      ? 'bg-emerald-600'
                      : 'bg-blue-600 hover:bg-blue-700'
                    }`}
                >
                  {isSavedToast ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Changes Saved!</span>
                    </>
                  ) : (
                    <span>{isOnboarding ? 'Complete Profile & Get Started' : 'Save Profile Changes'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quarterly & Annual Progress Report Modal */}
      <ReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
      />
    </>
  );
}
