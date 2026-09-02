'use client';

import React, { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import {
  User,
  AvailabilityStatus,
  AVAILABILITY_LABELS,
  ROLE_LABELS
} from '@/types';
import {
  Users,
  Search,
  Mail,
  Calendar,
  Clock,
  Edit2,
  Shield,
  CheckCircle2,
  UserCheck,
  Building,
  Briefcase
} from 'lucide-react';

export default function MembersPage() {
  const { users, currentUser, updateMemberAvailability, actions } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('all');

  // Status edit modal (supports self and teammate editing)
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [targetMember, setTargetMember] = useState<User>(currentUser);
  const [statusDraft, setStatusDraft] = useState<AvailabilityStatus>(currentUser.availabilityStatus);
  const [noteDraft, setNoteDraft] = useState(currentUser.availabilityNote || '');
  const [returnDateDraft, setReturnDateDraft] = useState(currentUser.returnDate || '');

  const openStatusModalFor = (member: User) => {
    setTargetMember(member);
    setStatusDraft(member.availabilityStatus);
    setNoteDraft(member.availabilityNote || '');
    setReturnDateDraft(member.returnDate || '');
    setIsStatusModalOpen(true);
  };

  const filteredMembers = useMemo(() => {
    return users.filter((u) => {
      if (selectedStatusFilter !== 'all' && u.availabilityStatus !== selectedStatusFilter) return false;
      if (selectedRoleFilter !== 'all' && u.role !== selectedRoleFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const nameMatch = u.name.toLowerCase().includes(q);
        const emailMatch = u.email.toLowerCase().includes(q);
        const roleMatch = ROLE_LABELS[u.role].toLowerCase().includes(q);
        const noteMatch = u.availabilityNote?.toLowerCase().includes(q);
        if (!nameMatch && !emailMatch && !roleMatch && !noteMatch) return false;
      }
      return true;
    });
  }, [users, selectedStatusFilter, selectedRoleFilter, searchQuery]);

  const activeCount = users.filter((u) => u.availabilityStatus === 'active').length;
  const awayCount = users.filter((u) => u.availabilityStatus !== 'active').length;

  const handleSaveStatus = (e: React.FormEvent) => {
    e.preventDefault();
    if (targetMember) {
      updateMemberAvailability(targetMember.id, statusDraft, noteDraft, returnDateDraft);
    }
    setIsStatusModalOpen(false);
  };


  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-6">
      <div className="w-full max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6">
        
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
                Project Members & Availability
              </h1>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                {users.length} Members
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Check colleague availability, institutional roles, and current on-site presence before assigning work or meetings.
            </p>
          </div>

          {/* Quick Self Status Card / Trigger */}
          <button
            onClick={() => openStatusModalFor(currentUser)}
            className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs hover:border-blue-400 transition-all text-left cursor-pointer"
          >
            <div className="relative w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs overflow-hidden shrink-0 border border-zinc-200 dark:border-zinc-700">
              {currentUser?.avatarUrl ? (
                <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
              ) : (
                currentUser?.name?.charAt(0) || 'U'
              )}
              <span 
                className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-zinc-900" 
                style={{ backgroundColor: AVAILABILITY_LABELS[currentUser.availabilityStatus].color }}
              />
            </div>
            <div>
              <div className="text-[10px] text-zinc-400 font-semibold uppercase">Your Status</div>
              <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1">
                <span>{AVAILABILITY_LABELS[currentUser.availabilityStatus].label}</span>
                <Edit2 className="w-3 h-3 text-blue-600 ml-1" />
              </div>
            </div>
          </button>
        </div>


        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5 shadow-xs">
            <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Total Team</div>
            <div className="text-2xl font-bold text-zinc-900 dark:text-white mt-1">{users.length}</div>
            <div className="text-[10px] text-zinc-400 mt-0.5">Approved Project Members</div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-emerald-200 dark:border-emerald-900/40 rounded-xl p-3.5 shadow-xs bg-emerald-50/20 dark:bg-emerald-950/10">
            <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1">
              <UserCheck className="w-3 h-3" />
              <span>Active In Office / Lab</span>
            </div>
            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1">{activeCount}</div>
            <div className="text-[10px] text-emerald-600/80 mt-0.5">Available for coordination</div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-amber-200 dark:border-amber-900/40 rounded-xl p-3.5 shadow-xs bg-amber-50/20 dark:bg-amber-950/10">
            <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              <span>On Leave / Away</span>
            </div>
            <div className="text-2xl font-bold text-amber-700 dark:text-amber-300 mt-1">
              {users.filter((u) => u.availabilityStatus === 'vacation' || u.availabilityStatus === 'away' || u.availabilityStatus === 'on_leave').length}
            </div>
            <div className="text-[10px] text-amber-600/80 mt-0.5">Check return dates</div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-rose-200 dark:border-rose-900/40 rounded-xl p-3.5 shadow-xs bg-rose-50/20 dark:bg-rose-950/10">
            <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>Sick Leave</span>
            </div>
            <div className="text-2xl font-bold text-rose-700 dark:text-rose-300 mt-1">
              {users.filter((u) => u.availabilityStatus === 'sick').length}
            </div>
            <div className="text-[10px] text-rose-600/80 mt-0.5">Medical absence</div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 mb-6 shadow-xs flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search member by name, email, role, or note..."
              className="w-full text-xs pl-8 pr-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto text-xs">
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="w-full sm:w-auto px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="vacation">Vacation</option>
              <option value="sick">Sick Leave</option>
              <option value="away">Away / Off-site</option>
              <option value="on_leave">On Leave</option>
            </select>

            <select
              value={selectedRoleFilter}
              onChange={(e) => setSelectedRoleFilter(e.target.value)}
              className="w-full sm:w-auto px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
            >
              <option value="all">All Roles</option>
              <option value="pi">PI</option>
              <option value="research_fellow">Research Fellow</option>
              <option value="research_engineer">Research Engineer</option>
              <option value="research_assistant">Research Assistant</option>
            </select>
          </div>
        </div>

        {/* Members Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMembers.map((member) => {
            const statusConfig = AVAILABILITY_LABELS[member.availabilityStatus];
            const memberActions = actions.filter((a) => a.ownerId === member.id && a.status !== 'completed');

            return (
              <div
                key={member.id}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Top Row: Avatar + Name + Status */}
                  <div className="flex items-start gap-3">
                    <div className="relative shrink-0">
                      <div className="w-12 h-12 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-sm border border-zinc-200 dark:border-zinc-700 shadow-xs overflow-hidden">
                        {member.avatarUrl ? (
                          <img src={member.avatarUrl} alt={member.name} className="w-full h-full object-cover" />
                        ) : (
                          member.name.charAt(0)
                        )}
                      </div>
                      <span
                        className="absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-white dark:ring-zinc-900"
                        style={{ backgroundColor: statusConfig.color }}
                        title={statusConfig.label}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-bold text-sm text-zinc-900 dark:text-white truncate">
                          {member.name}
                        </h3>
                        {member.isAdministrator && (
                          <span className="text-[9px] bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-300 font-bold px-1.5 py-0.2 rounded">
                            Admin
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-blue-600 dark:text-blue-400 font-semibold mt-0.5">
                        {ROLE_LABELS[member.role]}
                      </div>

                      {member.title && (
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                          {member.title}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Status Banner */}
                  <div className="mt-3.5 p-2.5 rounded-xl border border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-850/50 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusConfig.badgeClass}`}>
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: statusConfig.color }} />
                        {statusConfig.label}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {member.returnDate && (
                          <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">
                            Returns {member.returnDate}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => openStatusModalFor(member)}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 px-1.5 py-0.5 rounded hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors cursor-pointer"
                          title={`Update availability status for ${member.name}`}
                        >
                          <Edit2 className="w-2.5 h-2.5" />
                          <span>Update</span>
                        </button>
                      </div>
                    </div>

                    {member.availabilityNote ? (
                      <p className="text-[11px] text-zinc-600 dark:text-zinc-300 mt-1.5 italic leading-relaxed">
                        &ldquo;{member.availabilityNote}&rdquo;
                      </p>
                    ) : (
                      <p className="text-[11px] text-zinc-400 mt-1 italic">
                        No additional note provided.
                      </p>
                    )}
                  </div>
                </div>

                {/* Footer: Email & Active Actions Count */}
                <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                  <a
                    href={`mailto:${member.email}`}
                    className="inline-flex items-center gap-1 hover:text-blue-600 transition-colors text-[11px]"
                  >
                    <Mail className="w-3 h-3" />
                    <span className="truncate max-w-[140px]">{member.email}</span>
                  </a>

                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                    {memberActions.length} active actions
                  </span>
                </div>
              </div>
            );
          })}
        </div>

      </div>

      {/* Status Modal (Self or Peer update) */}
      {isStatusModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-5 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  {targetMember?.id === currentUser?.id
                    ? 'Update Your Availability Status'
                    : `Update Status for ${targetMember?.name}`}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {targetMember?.id === currentUser?.id
                    ? 'Your status is immediately visible to all team members across the workspace.'
                    : `Help update ${targetMember?.name}'s on-site status or leave note so the team stays informed.`}
                </p>
              </div>
              <div className="shrink-0 w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs">
                {targetMember?.avatarUrl ? (
                  <img src={targetMember.avatarUrl} alt={targetMember.name} className="w-full h-full rounded-full object-cover" />
                ) : (
                  targetMember?.name.charAt(0)
                )}
              </div>
            </div>

            <form onSubmit={handleSaveStatus} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Select Status
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(['active', 'vacation', 'sick', 'away', 'on_leave'] as AvailabilityStatus[]).map((st) => {
                    const cfg = AVAILABILITY_LABELS[st];
                    const isPicked = statusDraft === st;
                    return (
                      <button
                        type="button"
                        key={st}
                        onClick={() => setStatusDraft(st)}
                        className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-medium text-left transition-all cursor-pointer ${
                          isPicked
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
                  Availability Note / Location
                </label>
                <input
                  type="text"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="e.g. In CREATE Tower Lab B, or Working remotely"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {(statusDraft === 'vacation' || statusDraft === 'away' || statusDraft === 'on_leave' || statusDraft === 'sick') && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Expected Return Date
                  </label>
                  <input
                    type="date"
                    value={returnDateDraft}
                    onChange={(e) => setReturnDateDraft(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsStatusModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm cursor-pointer"
                >
                  Save Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
