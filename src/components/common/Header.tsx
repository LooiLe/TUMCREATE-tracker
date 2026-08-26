'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useStore } from '@/lib/store';
import { 
  Activity, 
  UserCheck, 
  FolderKanban, 
  Files,
  Search, 
  Sparkles, 
  ShieldAlert, 
  RotateCcw,
  ChevronDown
} from 'lucide-react';

export function Header() {
  const pathname = usePathname();
  const { currentUser, setCurrentUser, users, resetToDefaults } = useStore();
  const [showPersonaMenu, setShowPersonaMenu] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const navItems = [
    { label: 'Activity Feed', href: '/', icon: Activity },
    { label: 'My Workspace', href: '/workspace', icon: UserCheck },
    { label: 'Projects', href: '/projects', icon: FolderKanban },
    { label: 'Documents', href: '/documents', icon: Files },
    { label: 'Search & Discover', href: '/search', icon: Search },
  ];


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
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-zinc-800/60'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-400'}`} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Persona Switcher & Controls */}
          <div className="flex items-center gap-3">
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
                {showResetConfirm ? 'Confirm Reset?' : 'Reset Data'}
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
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400 ml-1" />
              </button>

              {showPersonaMenu && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setShowPersonaMenu(false)} 
                  />
                  <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-zinc-900 rounded-xl shadow-xl border border-zinc-200 dark:border-zinc-800 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-3.5 py-2 border-b border-zinc-100 dark:border-zinc-800">
                      <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                        Switch Demo Persona
                      </p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        Test how visibility & permissions adapt in real-time
                      </p>
                    </div>

                    <div className="py-1">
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
                              <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                                {u.name}
                              </div>
                              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                                {u.title || u.institutionalId}
                              </div>
                            </div>
                            {isSelected && (
                              <span className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

          </div>

        </div>
      </div>
      
      {/* Mobile Navigation Sub-bar */}
      <div className="md:hidden border-t border-zinc-200 dark:border-zinc-800 px-4 py-2 flex items-center justify-around bg-zinc-50 dark:bg-zinc-900">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 py-1 px-2 rounded text-[11px] font-medium ${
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
    </header>
  );
}
