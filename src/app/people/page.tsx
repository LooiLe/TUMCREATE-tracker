'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { 
  Users, 
  Search, 
  Building2, 
  MapPin, 
  Mail, 
  FolderKanban, 
  Sparkles, 
  Tag, 
  ArrowRight,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';

export default function PeopleDirectoryPage() {
  const { users, projects, updates } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('all');

  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      // Search match
      const query = searchQuery.toLowerCase().trim();
      const matchesQuery = !query || 
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.title?.toLowerCase().includes(query) ||
        user.skills?.some(s => s.toLowerCase().includes(query)) ||
        user.department?.toLowerCase().includes(query) ||
        user.institutionalId.toLowerCase().includes(query);

      // Role filter
      const matchesRole = selectedRole === 'all' || user.role === selectedRole;

      return matchesQuery && matchesRole;
    });
  }, [users, searchQuery, selectedRole]);

  return (
    <div className="space-y-8 pb-12">
      
      {/* Page Header */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
          <Users className="w-4 h-4" />
          <span>Research Directory</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight mt-1">
          TUMCREATE People & Researchers
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 max-w-2xl">
          Discover researchers, principal investigators, and engineers across TUMCREATE, explore their domain specializations, and view active project collaborations.
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          
          {/* Search Input */}
          <div className="md:col-span-8 relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, skill (e.g. FPGA, Battery), title, department, or ID..."
              className="w-full pl-10 pr-4 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>

          {/* Role Filter */}
          <div className="md:col-span-4">
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            >
              <option value="all">All Roles ({users.length})</option>
              <option value="researcher">Researcher</option>
              <option value="project_lead">Project Lead / PI</option>
              <option value="admin">Organisation Administrator</option>
            </select>
          </div>

        </div>

        {/* Quick Result Counter */}
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 pt-1 border-t border-zinc-100 dark:border-zinc-800/80">
          <span>Showing <strong>{filteredUsers.length}</strong> researchers & members</span>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-blue-600 dark:text-blue-400 hover:underline font-medium cursor-pointer"
            >
              Clear search
            </button>
          )}
        </div>
      </div>

      {/* Researcher Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredUsers.map((user) => {
          // Projects count
          const userProjects = projects.filter(
            p => p.leadId === user.id || p.memberIds.includes(user.id)
          );
          // Authored updates count
          const userUpdatesCount = updates.filter(u => u.authorId === user.id).length;

          return (
            <div
              key={user.id}
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-2xs hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700 transition-all flex flex-col justify-between group"
            >
              <div className="space-y-4">
                
                {/* Avatar & Identifiers */}
                <div className="flex items-start gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-zinc-200 dark:bg-zinc-700 overflow-hidden flex-shrink-0 border border-zinc-200 dark:border-zinc-700">
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-bold text-lg text-zinc-600 dark:text-zinc-300">
                        {user.name.charAt(0)}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <h2 className="text-base font-bold text-zinc-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {user.name}
                      </h2>
                    </div>
                    
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 truncate mt-0.5">
                      {user.title}
                    </p>

                    <div className="flex items-center gap-1.5 mt-1.5">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 capitalize">
                        {user.role.replace('_', ' ')}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-400">
                        {user.institutionalId}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bio snippet */}
                {user.bio && (
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                    {user.bio}
                  </p>
                )}

                {/* Expertise & Skills Badges */}
                {user.skills && user.skills.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
                      Specializations & Skills
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {user.skills.slice(0, 3).map((skill, idx) => (
                        <span
                          key={idx}
                          className="text-[11px] px-2 py-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                      {user.skills.length > 3 && (
                        <span className="text-[11px] px-1.5 py-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                          +{user.skills.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Department / Lab */}
                <div className="text-xs text-zinc-500 dark:text-zinc-400 pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-1.5">
                  <FolderKanban className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
                  <span className="truncate">
                    {user.department || 'TUMCREATE Research Lab'}
                  </span>
                </div>

              </div>

              {/* Card Footer: Metrics & Profile Link */}
              <div className="mt-5 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-3 text-xs text-zinc-500">
                  <span title="Active Projects">
                    <strong>{userProjects.length}</strong> {userProjects.length === 1 ? 'Project' : 'Projects'}
                  </span>
                  <span>•</span>
                  <span title="Published Updates">
                    <strong>{userUpdatesCount}</strong> Updates
                  </span>
                </div>

                <Link
                  href={`/people/${user.id}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 group-hover:translate-x-0.5 transition-transform"
                >
                  <span>View Profile</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
}
