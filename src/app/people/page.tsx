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
  ChevronRight,
  Network,
  LayoutGrid,
  Layers,
  Award
} from 'lucide-react';

export default function PeopleDirectoryPage() {
  const { users, projects, updates } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'synergy'>('grid');

  // Unique departments
  const departments = useMemo(() => {
    const set = new Set<string>();
    users.forEach(u => {
      if (u.department) set.add(u.department);
    });
    return Array.from(set);
  }, [users]);

  // Filtered researchers
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const query = searchQuery.toLowerCase().trim();
      const matchesQuery = !query || 
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.title?.toLowerCase().includes(query) ||
        user.skills?.some(s => s.toLowerCase().includes(query)) ||
        user.department?.toLowerCase().includes(query) ||
        user.institutionalId.toLowerCase().includes(query);

      const matchesRole = selectedRole === 'all' || user.role === selectedRole;
      const matchesDept = selectedDept === 'all' || user.department === selectedDept;

      return matchesQuery && matchesRole && matchesDept;
    });
  }, [users, searchQuery, selectedRole, selectedDept]);

  // Interdisciplinary Synergy Insights
  const multiProjectResearchers = useMemo(() => {
    return users.map(user => {
      const userProjects = projects.filter(
        p => p.leadId === user.id || p.memberIds.includes(user.id)
      );
      return {
        user,
        projects: userProjects,
        count: userProjects.length
      };
    }).filter(item => item.count > 1).sort((a, b) => b.count - a.count);
  }, [users, projects]);

  return (
    <div className="space-y-8 pb-12">
      
      {/* Page Header */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <Users className="w-4 h-4" />
            <span>Research Directory & Roster</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight mt-1">
            TUMCREATE People & Researchers
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 max-w-2xl">
            Discover researchers, principal investigators, and engineers across TUMCREATE, explore specializations, and view cross-project collaborations.
          </p>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-2xl self-start sm:self-auto border border-zinc-200 dark:border-zinc-700">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-white dark:bg-zinc-750 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Directory Grid</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('synergy')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'synergy'
                ? 'bg-white dark:bg-zinc-750 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            <span>Cross-Project Synergies</span>
          </button>
        </div>
      </div>

      {viewMode === 'synergy' ? (
        /* Interdisciplinary Synergy Network View */
        <div className="space-y-6 animate-in fade-in duration-150">
          
          {/* Synergy Banner */}
          <div className="p-5 bg-gradient-to-r from-blue-50/80 via-indigo-50/80 to-purple-50/80 dark:from-blue-950/30 dark:via-indigo-950/30 dark:to-purple-950/30 rounded-2xl border border-blue-200/80 dark:border-blue-900/50 space-y-2">
            <div className="flex items-center gap-2 text-blue-950 dark:text-blue-200 font-bold text-sm">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Cross-Initiative Talent & Skill Intersections</span>
            </div>
            <p className="text-xs text-blue-900/80 dark:text-blue-300 leading-relaxed max-w-3xl">
              TUMCREATE's 2-tier Project-First model allows researchers to bridge multiple research grants and labs simultaneously. Below are researchers actively connecting two or more initiative streams.
            </p>
          </div>

          {/* Cross-Project Collaborators Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {multiProjectResearchers.map(({ user, projects: userProjects, count }) => (
              <div
                key={user.id}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs space-y-4 hover:border-indigo-300 dark:hover:border-indigo-800 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={user.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                      alt={user.name}
                      className="w-12 h-12 rounded-2xl object-cover border border-zinc-200 dark:border-zinc-700"
                    />
                    <div>
                      <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                        {user.name}
                      </h3>
                      <p className="text-xs text-zinc-500 truncate">{user.title}</p>
                      <span className="text-[10px] text-zinc-400">{user.department}</span>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
                    <Layers className="w-3 h-3" />
                    <span>{count} Projects</span>
                  </span>
                </div>

                {/* Projects Bridged */}
                <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                    Initiatives Collaborated On:
                  </div>
                  <div className="space-y-1.5">
                    {userProjects.map(p => (
                      <Link
                        key={p.id}
                        href={`/projects/${p.id}`}
                        className="p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/40 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-between text-xs transition-colors group"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="font-bold text-zinc-800 dark:text-zinc-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
                            {p.name}
                          </div>
                          <div className="text-[10px] text-zinc-400 capitalize">
                            Role: {p.leadId === user.id ? 'Principal Investigator / Lead' : 'Active Contributor'}
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-indigo-600 transition-colors flex-shrink-0" />
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Skills Bridged */}
                {user.skills && user.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {user.skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}

              </div>
            ))}
          </div>

        </div>
      ) : (
        /* Standard Directory Grid View */
        <div className="space-y-6">
          
          {/* Search & Filter Bar */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-xs space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              
              {/* Search Input */}
              <div className="md:col-span-6 relative">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, skill (e.g. FPGA, Battery), title, or ID..."
                  className="w-full pl-10 pr-4 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              {/* Department Filter */}
              <div className="md:col-span-3">
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                >
                  <option value="all">All Departments ({departments.length})</option>
                  {departments.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              {/* Role Filter */}
              <div className="md:col-span-3">
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-xs sm:text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                >
                  <option value="all">All Roles</option>
                  <option value="researcher">Researcher / PhD</option>
                  <option value="project_lead">Project Lead / PI</option>
                  <option value="admin">Organisation Administrator</option>
                </select>
              </div>

            </div>

            {/* Quick Result Counter */}
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 pt-1 border-t border-zinc-100 dark:border-zinc-800/80">
              <span>Showing <strong>{filteredUsers.length}</strong> researchers & members</span>
              {(searchQuery || selectedDept !== 'all' || selectedRole !== 'all') && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedDept('all');
                    setSelectedRole('all');
                  }}
                  className="text-blue-600 dark:text-blue-400 hover:underline font-medium cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>

          {/* Researcher Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredUsers.map((user) => {
              const userProjects = projects.filter(
                p => p.leadId === user.id || p.memberIds.includes(user.id)
              );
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
      )}

    </div>
  );
}
