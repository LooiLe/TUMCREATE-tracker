'use client';

import React, { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import {
  User,
  AvailabilityStatus,
  AVAILABILITY_LABELS,
  ROLE_LABELS,
  PRIORITY_CONFIG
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
  Briefcase,
  Award,
  GraduationCap,
  History,
  UserMinus,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Plus,
  FileCheck2,
  Tag,
  AlertCircle,
  ExternalLink,
  Layers,
  Target,
  UserCog,
  List
} from 'lucide-react';

const ROLE_PRIORITY_TEAM: Record<string, number> = {
  research_fellow: 1,
  research_engineer: 2,
  research_associate: 3,
  research_assistant: 4,
  intern: 5,
};

const STATUS_PRIORITY_TEAM: Record<AvailabilityStatus, number> = {
  sick: 1,
  vacation: 2,
  on_leave: 3,
  away: 4,
  active: 5,
};

const STATUS_PRIORITY_PI: Record<AvailabilityStatus, number> = {
  active: 1, // Visiting Singapore
  away: 2,   // Stationed in Germany
  vacation: 3,
  sick: 4,
  on_leave: 5,
};

const ROLE_BADGE_STYLES: Record<string, string> = {
  pi: 'bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/60',
  research_fellow: 'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60',
  research_engineer: 'bg-cyan-50 text-cyan-700 border-cyan-200/80 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800/60',
  research_associate: 'bg-teal-50 text-teal-700 border-teal-200/80 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/60',
  research_assistant: 'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60',
  intern: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
};

export default function MembersPage() {
  const {
    users,
    currentUser,
    updateMemberAvailability,
    markMemberResigned,
    reinstateMember,
    updateUser,
    actions,
    workingAreas,
    kpis
  } = useStore();

  const [viewMode, setViewMode] = useState<'list' | 'working_area'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('all');
  const [selectedAreaFilter, setSelectedAreaFilter] = useState<string>('all');

  // Status edit modal (supports self and teammate editing)
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [targetMember, setTargetMember] = useState<User>(currentUser);
  const [statusDraft, setStatusDraft] = useState<AvailabilityStatus>(currentUser?.availabilityStatus || 'active');
  const [noteDraft, setNoteDraft] = useState(currentUser?.availabilityNote || '');
  const [returnDateDraft, setReturnDateDraft] = useState(currentUser?.returnDate || '');

  // Edit Member Profile Modal
  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);
  const [profileTargetMember, setProfileTargetMember] = useState<User | null>(null);
  const [profileNameDraft, setProfileNameDraft] = useState('');
  const [profileRoleDraft, setProfileRoleDraft] = useState<any>('research_fellow');
  const [profileTitleDraft, setProfileTitleDraft] = useState('');
  const [profileEmailDraft, setProfileEmailDraft] = useState('');
  const [profileAreaIdsDraft, setProfileAreaIdsDraft] = useState<string[]>(['general']);
  const [profileAreaError, setProfileAreaError] = useState<string | null>(null);
  const [profileAvatarDraft, setProfileAvatarDraft] = useState('');

  const toggleProfileAreaDraft = (id: string) => {
    if (profileAreaIdsDraft.includes(id)) {
      if (profileAreaIdsDraft.length <= 1) {
        setProfileAreaError('Minimally one working area or leadership role must be assigned.');
        return;
      }
      setProfileAreaIdsDraft(profileAreaIdsDraft.filter((a) => a !== id));
      setProfileAreaError(null);
    } else {
      setProfileAreaIdsDraft([...profileAreaIdsDraft, id]);
      setProfileAreaError(null);
    }
  };

  // Record Resignation Modal
  const [isResignModalOpen, setIsResignModalOpen] = useState(false);
  const [memberToResignId, setMemberToResignId] = useState<string>('');
  const [resignDateDraft, setResignDateDraft] = useState(new Date().toISOString().split('T')[0]);
  const [resignReasonDraft, setResignReasonDraft] = useState('');
  const [resignContribDraft, setResignContribDraft] = useState('');

  // Edit Resigned Record Modal
  const [isEditResignModalOpen, setIsEditResignModalOpen] = useState(false);
  const [resignedMemberBeingEdited, setResignedMemberBeingEdited] = useState<User | null>(null);
  const [editResignDate, setEditResignDate] = useState('');
  const [editResignReason, setEditResignReason] = useState('');
  const [editResignContrib, setEditResignContrib] = useState('');

  // Reinstate Confirmation Modal
  const [reinstateTargetMember, setReinstateTargetMember] = useState<User | null>(null);

  // Deliverables Accordion State (stores user ID whose deliverables are expanded)
  const [expandedDeliverablesUserId, setExpandedDeliverablesUserId] = useState<string | null>(null);

  // Active vs Resigned separation
  const activeMembers = useMemo(() => {
    return users.filter((u) => !u.isResigned);
  }, [users]);

  const resignedMembers = useMemo(() => {
    return users.filter((u) => !!u.isResigned);
  }, [users]);

  // Filtered active members
  const filteredActiveMembers = useMemo(() => {
    return activeMembers.filter((u) => {
      if (selectedStatusFilter !== 'all' && u.availabilityStatus !== selectedStatusFilter) return false;
      if (selectedRoleFilter !== 'all' && u.role !== selectedRoleFilter) return false;
      if (selectedAreaFilter !== 'all') {
        if (selectedAreaFilter === 'unassigned') {
          const isGeneral = u.workingAreaIds
            ? u.workingAreaIds.includes('general')
            : !u.primaryWorkingAreaId;
          if (!isGeneral) return false;
        } else {
          const hasTrack = u.workingAreaIds
            ? u.workingAreaIds.includes(selectedAreaFilter)
            : u.primaryWorkingAreaId === selectedAreaFilter;
          if (!hasTrack) return false;
        }
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const nameMatch = u.name.toLowerCase().includes(q);
        const emailMatch = u.email.toLowerCase().includes(q);
        const roleMatch = ROLE_LABELS[u.role].toLowerCase().includes(q);
        const noteMatch = u.availabilityNote?.toLowerCase().includes(q);
        const titleMatch = u.title?.toLowerCase().includes(q);
        const areaMatch = workingAreas.some((w) =>
          (u.workingAreaIds ? u.workingAreaIds.includes(w.id) : u.primaryWorkingAreaId === w.id) &&
          w.name.toLowerCase().includes(q)
        ) || (
            (u.workingAreaIds ? u.workingAreaIds.includes('general') : !u.primaryWorkingAreaId) &&
            'general leadership cross-track'.includes(q)
          );
        if (!nameMatch && !emailMatch && !roleMatch && !noteMatch && !titleMatch && !areaMatch) return false;
      }
      return true;
    });
  }, [activeMembers, selectedStatusFilter, selectedRoleFilter, selectedAreaFilter, searchQuery, workingAreas]);

  // Filtered resigned members (also respects search and role filter)
  const filteredResignedMembers = useMemo(() => {
    return resignedMembers.filter((u) => {
      if (selectedRoleFilter !== 'all' && u.role !== selectedRoleFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const nameMatch = u.name.toLowerCase().includes(q);
        const emailMatch = u.email.toLowerCase().includes(q);
        const roleMatch = ROLE_LABELS[u.role].toLowerCase().includes(q);
        const reasonMatch = u.resignationReason?.toLowerCase().includes(q);
        const contribMatch = u.contributionsSummary?.toLowerCase().includes(q);
        const titleMatch = u.title?.toLowerCase().includes(q);
        if (!nameMatch && !emailMatch && !roleMatch && !reasonMatch && !contribMatch && !titleMatch) return false;
      }
      return true;
    });
  }, [resignedMembers, selectedRoleFilter, searchQuery]);

  // Sorted PIs: active (visiting SG) first, then away (Germany), then vacation/sick/on_leave, then alphabetical
  const sortedPiMembers = useMemo(() => {
    return filteredActiveMembers
      .filter((u) => u.role === 'pi')
      .sort((a, b) => {
        const statusA = STATUS_PRIORITY_PI[a.availabilityStatus] || 99;
        const statusB = STATUS_PRIORITY_PI[b.availabilityStatus] || 99;
        if (statusA !== statusB) return statusA - statusB;
        return a.name.localeCompare(b.name);
      });
  }, [filteredActiveMembers]);

  // Sorted Research Team & Staff:
  // 1. Leave/Absent priority: sick, vacation, on_leave, away first; active last
  // 2. Role hierarchy within same status: fellow -> engineer -> associate -> assistant -> intern
  // 3. Alphabetical by name
  const sortedTeamMembers = useMemo(() => {
    return filteredActiveMembers
      .filter((u) => u.role !== 'pi')
      .sort((a, b) => {
        const statusA = STATUS_PRIORITY_TEAM[a.availabilityStatus] || 99;
        const statusB = STATUS_PRIORITY_TEAM[b.availabilityStatus] || 99;
        if (statusA !== statusB) return statusA - statusB;

        const roleA = ROLE_PRIORITY_TEAM[a.role] || 99;
        const roleB = ROLE_PRIORITY_TEAM[b.role] || 99;
        if (roleA !== roleB) return roleA - roleB;

        return a.name.localeCompare(b.name);
      });
  }, [filteredActiveMembers]);

  // Stats
  const activeCount = activeMembers.filter((u) => u.availabilityStatus === 'active').length;
  const leaveCount = activeMembers.filter(
    (u) => u.availabilityStatus === 'vacation' || u.availabilityStatus === 'away' || u.availabilityStatus === 'on_leave'
  ).length;
  const sickCount = activeMembers.filter((u) => u.availabilityStatus === 'sick').length;
  const resignedCount = resignedMembers.length;

  // Open availability modal
  const openStatusModalFor = (member: User) => {
    setTargetMember(member);
    setStatusDraft(member.availabilityStatus);
    setNoteDraft(member.availabilityNote || '');
    setReturnDateDraft(member.returnDate || '');
    setIsStatusModalOpen(true);
  };

  const handleSaveStatus = (e: React.FormEvent) => {
    e.preventDefault();
    if (targetMember) {
      updateMemberAvailability(targetMember.id, statusDraft, noteDraft, returnDateDraft);
    }
    setIsStatusModalOpen(false);
  };

  // Open Edit Profile Modal
  const openEditProfileModalFor = (member: User) => {
    setProfileTargetMember(member);
    setProfileNameDraft(member.name || '');
    setProfileRoleDraft(member.role || 'research_fellow');
    setProfileTitleDraft(member.title || '');
    setProfileEmailDraft(member.email || '');
    const userAreas = member.workingAreaIds && member.workingAreaIds.length > 0
      ? member.workingAreaIds
      : (member.primaryWorkingAreaId ? [member.primaryWorkingAreaId] : ['general']);
    setProfileAreaIdsDraft(userAreas);
    setProfileAreaError(null);
    setProfileAvatarDraft(member.avatarUrl || '');
    setIsEditProfileModalOpen(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileTargetMember) return;
    if (profileAreaIdsDraft.length === 0) {
      setProfileAreaError('Minimally one working area or leadership role must be assigned.');
      return;
    }
    updateUser(profileTargetMember.id, {
      name: profileNameDraft.trim() || profileTargetMember.name,
      role: profileRoleDraft,
      title: profileTitleDraft.trim() || undefined,
      email: profileEmailDraft.trim() || profileTargetMember.email,
      primaryWorkingAreaId: profileAreaIdsDraft[0] || 'general',
      workingAreaIds: profileAreaIdsDraft,
      avatarUrl: profileAvatarDraft.trim() || undefined,
    });
    setIsEditProfileModalOpen(false);
  };

  // Open resignation modal
  const openResignModalFor = (member?: User) => {
    if (member) {
      setMemberToResignId(member.id);
    } else {
      setMemberToResignId(activeMembers[0]?.id || '');
    }
    setResignDateDraft(new Date().toISOString().split('T')[0]);
    setResignReasonDraft('');
    setResignContribDraft('');
    setIsResignModalOpen(true);
  };

  const handleConfirmResignation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberToResignId) return;
    markMemberResigned(memberToResignId, {
      resignedDate: resignDateDraft,
      resignationReason: resignReasonDraft.trim(),
      contributionsSummary: resignContribDraft.trim() || undefined,
    });
    setIsResignModalOpen(false);
  };

  // Open edit resigned record modal
  const openEditResignedModal = (member: User) => {
    setResignedMemberBeingEdited(member);
    setEditResignDate(member.resignedDate || new Date().toISOString().split('T')[0]);
    setEditResignReason(member.resignationReason || '');
    setEditResignContrib(member.contributionsSummary || '');
    setIsEditResignModalOpen(true);
  };

  const handleSaveEditedResignation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resignedMemberBeingEdited) return;
    updateUser(resignedMemberBeingEdited.id, {
      resignedDate: editResignDate,
      resignationReason: editResignReason.trim(),
      contributionsSummary: editResignContrib.trim(),
    });
    setIsEditResignModalOpen(false);
  };

  // Handle reinstate
  const handleConfirmReinstate = () => {
    if (reinstateTargetMember) {
      reinstateMember(reinstateTargetMember.id);
      setReinstateTargetMember(null);
    }
  };

  // Get completed actions and working areas for a member
  const getMemberContributions = (userId: string) => {
    const completed = actions.filter(
      (a) => (a.ownerId === userId || a.completedBy === userId) && a.status === 'completed'
    );
    const areaIds = Array.from(new Set(completed.map((a) => a.workingAreaId)));
    const areas = workingAreas.filter((w) => areaIds.includes(w.id));
    return {
      completedActions: completed,
      workingAreas: areas,
    };
  };

  const scrollToResignedSection = () => {
    const el = document.getElementById('resigned-members-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-6">
      <div className="w-full max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6">

        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
                Project Members & Availability
              </h1>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                {activeMembers.length} Active Members
              </span>
              <button
                type="button"
                onClick={scrollToResignedSection}
                className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100/80 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 hover:bg-amber-200 transition-colors flex items-center gap-1 cursor-pointer"
                title="Scroll down to view resigned contributors"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>{resignedCount} Past Contributors (Alumni)</span>
              </button>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Check colleague availability, institutional roles, and current presence before assigning work. Historical project contributors are archived at the bottom.
            </p>
          </div>

          {/* Quick Action Buttons & Status Trigger */}
          <div className="flex items-center gap-2">

            {currentUser && !currentUser.isResigned && (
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
                    style={{ backgroundColor: AVAILABILITY_LABELS[currentUser.availabilityStatus]?.color || '#10B981' }}
                  />
                </div>
                <div>
                  <div className="text-[10px] text-zinc-400 font-semibold uppercase">Your Status</div>
                  <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1">
                    <span>{AVAILABILITY_LABELS[currentUser.availabilityStatus]?.label || 'Active'}</span>
                    <Edit2 className="w-3 h-3 text-blue-600 ml-1" />
                  </div>
                </div>
              </button>
            )}
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3.5 shadow-xs">
            <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">Active Team</div>
            <div className="text-2xl font-bold text-zinc-900 dark:text-white mt-1">{activeMembers.length}</div>
            <div className="text-[10px] text-zinc-400 mt-0.5">Active Project Members</div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-emerald-200 dark:border-emerald-900/40 rounded-xl p-3.5 shadow-xs bg-emerald-50/20 dark:bg-emerald-950/10">
            <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1">
              <UserCheck className="w-3 h-3" />
              <span>In Office / Lab</span>
            </div>
            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1">{activeCount}</div>
            <div className="text-[10px] text-emerald-600/80 mt-0.5">Available for coordination</div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-amber-200 dark:border-amber-900/40 rounded-xl p-3.5 shadow-xs bg-amber-50/20 dark:bg-amber-950/10">
            <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              <span>On Leave / Away</span>
            </div>
            <div className="text-2xl font-bold text-amber-700 dark:text-amber-300 mt-1">{leaveCount}</div>
            <div className="text-[10px] text-amber-600/80 mt-0.5">Check return dates</div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-rose-200 dark:border-rose-900/40 rounded-xl p-3.5 shadow-xs bg-rose-50/20 dark:bg-rose-950/10">
            <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>Sick Leave</span>
            </div>
            <div className="text-2xl font-bold text-rose-700 dark:text-rose-300 mt-1">{sickCount}</div>
            <div className="text-[10px] text-rose-600/80 mt-0.5">Medical absence</div>
          </div>

          <button
            type="button"
            onClick={scrollToResignedSection}
            className="bg-white dark:bg-zinc-900 border border-indigo-200 dark:border-indigo-900/40 rounded-xl p-3.5 shadow-xs bg-indigo-50/20 dark:bg-indigo-950/10 text-left hover:border-indigo-400 transition-all cursor-pointer group"
          >
            <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1">
              <Award className="w-3 h-3" />
              <span>Project Alumni</span>
            </div>
            <div className="text-2xl font-bold text-indigo-700 dark:text-indigo-300 mt-1 flex items-center justify-between">
              <span>{resignedCount}</span>
              <ChevronDown className="w-4 h-4 text-indigo-400 group-hover:translate-y-0.5 transition-transform" />
            </div>
            <div className="text-[10px] text-indigo-600/80 mt-0.5">Resigned contributors recorded</div>
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 mb-6 shadow-xs flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by member name, role, email, or working area..."
              className="w-full text-xs pl-8 pr-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto text-xs flex-wrap sm:flex-nowrap">
            <select
              value={selectedAreaFilter}
              onChange={(e) => setSelectedAreaFilter(e.target.value)}
              className="w-full sm:w-auto px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
            >
              <option value="all">All Working Areas</option>
              {workingAreas.map((w, idx) => (
                <option key={w.id} value={w.id}>
                  Track {idx + 1}: {w.name.slice(0, 22)}...
                </option>
              ))}
              <option value="unassigned">Cross-Track / General</option>
            </select>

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
              <option value="research_associate">Research Associate</option>
              <option value="research_assistant">Research Assistant</option>
              <option value="intern">Research Intern</option>
            </select>
          </div>
        </div>

        {/* Section 1: Active Members Header with View Mode Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-600" />
              <span>Current Project Team</span>
            </h2>
            <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
              ({filteredActiveMembers.length} {filteredActiveMembers.length === 1 ? 'member' : 'members'})
            </span>
          </div>

          {/* View Mode Toggle: Row List vs Grouped by Working Area */}
          <div className="flex items-center bg-zinc-100 dark:bg-zinc-800/80 p-1 rounded-xl border border-zinc-200 dark:border-zinc-700/80 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${viewMode === 'list'
                  ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Row List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('working_area')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${viewMode === 'working_area'
                  ? 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Grouped by Working Area</span>
            </button>
          </div>
        </div>

        {/* Member Row Component Renderer */}
        {(() => {
          const renderMemberRow = (member: User) => {
            const statusConfig = AVAILABILITY_LABELS[member.availabilityStatus] || AVAILABILITY_LABELS.active;
            const memberActions = actions.filter((a) => a.ownerId === member.id && a.status !== 'completed');
            const completedActions = actions.filter((a) => a.ownerId === member.id && a.status === 'completed');
            const roleStyle = ROLE_BADGE_STYLES[member.role] || ROLE_BADGE_STYLES.research_fellow;

            return (
              <div
                key={member.id}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 sm:px-4 sm:py-2.5 shadow-2xs hover:border-blue-400 dark:hover:border-blue-600 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-3 group"
              >
                {/* 1. Member Avatar & Name / Title / Email */}
                <div className="flex items-center gap-3 min-w-0 lg:w-[32%] shrink-0">
                  <div className="relative shrink-0">
                    <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs border border-zinc-200 dark:border-zinc-700 shadow-xs overflow-hidden">
                      {member.avatarUrl ? (
                        <img src={member.avatarUrl} alt={member.name} className="w-full h-full object-cover" />
                      ) : (
                        member.name.charAt(0)
                      )}
                    </div>
                    <span
                      className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-zinc-900"
                      style={{ backgroundColor: statusConfig.color }}
                      title={statusConfig.label}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-xs sm:text-sm text-zinc-900 dark:text-white truncate">
                        {member.name}
                      </span>
                      {member.isAdministrator && (
                        <span className="text-[9px] bg-purple-100 text-purple-800 dark:bg-purple-900/60 dark:text-purple-300 font-bold px-1.5 py-0.2 rounded shrink-0">
                          Admin
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate flex items-center gap-1.5 mt-0.5">
                      {member.title && (
                        <>
                          <span className="truncate max-w-[130px] sm:max-w-[160px]">{member.title}</span>
                          <span className="text-zinc-300 dark:text-zinc-600">•</span>
                        </>
                      )}
                      <a
                        href={`mailto:${member.email}`}
                        className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors truncate max-w-[140px] sm:max-w-[180px]"
                        title={member.email}
                      >
                        {member.email}
                      </a>
                    </div>
                  </div>
                </div>

                {/* 2. Role & Assigned Research Tracks */}
                <div className="flex items-center gap-1.5 flex-wrap lg:w-[22%] shrink-0">
                  <span className={`text-[10px] sm:text-[11px] font-semibold px-2 py-0.5 rounded-md border shrink-0 ${roleStyle}`}>
                    {ROLE_LABELS[member.role]}
                  </span>

                  {/* Leadership Badge */}
                  {(member.workingAreaIds ? member.workingAreaIds.includes('general') : !member.primaryWorkingAreaId) && (
                    <button
                      type="button"
                      onClick={() => openEditProfileModalFor(member)}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-purple-700 dark:text-purple-300 bg-purple-50/80 dark:bg-purple-950/40 border border-purple-200/80 dark:border-purple-900/60 hover:bg-purple-100 dark:hover:bg-purple-900/50 px-1.5 py-0.5 rounded transition-colors cursor-pointer"
                      title="Cross-Track / General Leadership (Click to edit tracks)"
                    >
                      <Layers className="w-2.5 h-2.5 text-purple-500 shrink-0" />
                      <span>Leadership</span>
                    </button>
                  )}

                  {/* Track Badges */}
                  {workingAreas
                    .filter((w) => member.workingAreaIds ? member.workingAreaIds.includes(w.id) : member.primaryWorkingAreaId === w.id)
                    .map((area) => {
                      const areaIdx = workingAreas.findIndex((w) => w.id === area.id);
                      return (
                        <button
                          key={area.id}
                          type="button"
                          onClick={() => openEditProfileModalFor(member)}
                          className="inline-flex items-center gap-1 text-[10px] font-medium text-blue-700 dark:text-blue-300 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-900/60 hover:bg-blue-100 dark:hover:bg-blue-900/50 px-1.5 py-0.5 rounded transition-colors cursor-pointer"
                          title={`Track ${areaIdx + 1}: ${area.name} (Click to edit tracks)`}
                        >
                          <span>Track {areaIdx + 1}</span>
                        </button>
                      );
                    })}
                </div>

                {/* 3. Availability Status + Return Date + Note */}
                <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusConfig.badgeClass} shrink-0`}>
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: statusConfig.color }} />
                    <span>{statusConfig.label}</span>
                  </span>

                  {member.returnDate && (
                    <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900/40 shrink-0">
                      Returns {member.returnDate}
                    </span>
                  )}

                  {member.availabilityNote && (
                    <span
                      className="text-[11px] text-zinc-600 dark:text-zinc-300 italic truncate max-w-[200px] xl:max-w-[280px]"
                      title={member.availabilityNote}
                    >
                      &ldquo;{member.availabilityNote}&rdquo;
                    </span>
                  )}
                </div>

                {/* 4. Active Tasks & Actions */}
                <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-zinc-100 dark:border-zinc-800">
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 shrink-0"
                    title={`${completedActions.length} completed deliverables`}
                  >
                    {memberActions.length} active
                  </span>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openStatusModalFor(member)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 px-2 py-1 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors cursor-pointer"
                      title={`Update availability status for ${member.name}`}
                    >
                      <Edit2 className="w-3 h-3" />
                      <span className="hidden sm:inline">Status</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditProfileModalFor(member)}
                      className="text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      title={`Edit profile and tracks for ${member.name}`}
                    >
                      <UserCog className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => openResignModalFor(member)}
                      className="text-zinc-400 hover:text-amber-700 dark:hover:text-amber-400 p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      title={`Record departure / mark ${member.name} as resigned`}
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          };

          if (filteredActiveMembers.length === 0) {
            return (
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8 text-center text-zinc-500 dark:text-zinc-400 mb-10">
                <p className="text-sm font-medium">No active team members match the current filter criteria.</p>
                <p className="text-xs text-zinc-400 mt-1">Try adjusting your search query, status filter, or working area filter.</p>
              </div>
            );
          }

          if (viewMode === 'list') {
            return (
              <div className="space-y-6 mb-12">
                {/* SECTION 1: Principal Investigators (PIs) */}
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-3 border-b border-zinc-100 dark:border-zinc-800">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold text-xs">
                        <Shield className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                          <span>Principal Investigators (PIs)</span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border border-purple-200/60 dark:border-purple-900/40">
                            {sortedPiMembers.length} {sortedPiMembers.length === 1 ? 'PI' : 'PIs'}
                          </span>
                        </h3>
                      </div>
                    </div>
                  </div>

                  {sortedPiMembers.length === 0 ? (
                    <div className="py-6 px-4 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl text-center text-xs text-zinc-400">
                      No Principal Investigators match the current filter criteria.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {sortedPiMembers.map((member) => renderMemberRow(member))}
                    </div>
                  )}
                </div>

                {/* SECTION 2: Research Team & Staff */}
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-3 border-b border-zinc-100 dark:border-zinc-800">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold text-xs">
                        <Users className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                          <span>Research Team & Staff</span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border border-blue-200/60 dark:border-blue-900/40">
                            {sortedTeamMembers.length} {sortedTeamMembers.length === 1 ? 'Member' : 'Members'}
                          </span>
                        </h3>
                      </div>
                    </div>
                  </div>

                  {sortedTeamMembers.length === 0 ? (
                    <div className="py-6 px-4 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl text-center text-xs text-zinc-400">
                      No research team members match the current filter criteria.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {sortedTeamMembers.map((member) => renderMemberRow(member))}
                    </div>
                  )}
                </div>
              </div>
            );
          }

          // Grouped by Working Area View
          return (
            <div className="space-y-6 mb-12">
              {workingAreas.map((area, idx) => {
                const areaMembers = filteredActiveMembers.filter((m) =>
                  m.workingAreaIds ? m.workingAreaIds.includes(area.id) : m.primaryWorkingAreaId === area.id
                );
                const kpiForArea = kpis[idx];

                // If filtering by a specific area and this isn't it, skip
                if (selectedAreaFilter !== 'all' && selectedAreaFilter !== area.id) {
                  return null;
                }

                return (
                  <div
                    key={area.id}
                    id={`area-${area.id}`}
                    className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs transition-all"
                  >
                    {/* Track Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-zinc-100 dark:border-zinc-800">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                          <Layers className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300">
                              Track {idx + 1}
                            </span>
                            <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white">
                              {area.name}
                            </h3>
                          </div>
                          {area.description && (
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-3xl">
                              {area.description}
                            </p>
                          )}
                          {kpiForArea && (
                            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1.5 flex items-center gap-1.5">
                              <Target className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                              <span><strong>Corresponding KPI:</strong> {kpiForArea.name}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                          {areaMembers.length} {areaMembers.length === 1 ? 'member' : 'members'}
                        </span>
                      </div>
                    </div>

                    {/* Area Members Rows */}
                    {areaMembers.length === 0 ? (
                      <div className="py-6 px-4 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl text-center text-xs text-zinc-400">
                        No team members currently assigned to this research working area.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {areaMembers.map((member) => renderMemberRow(member))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Cross-Track / Leadership Section */}
              {(() => {
                if (selectedAreaFilter !== 'all' && selectedAreaFilter !== 'unassigned') {
                  return null;
                }
                const unassignedMembers = filteredActiveMembers.filter((m) =>
                  m.workingAreaIds ? m.workingAreaIds.includes('general') : !m.primaryWorkingAreaId
                );
                if (unassignedMembers.length === 0) return null;

                return (
                  <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-zinc-100 dark:border-zinc-800">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-900/50 text-purple-800 dark:text-purple-300">
                            General
                          </span>
                          <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white">
                            Project Leadership & Cross-Track Members
                          </h3>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                          Members coordinating across all project tracks and research working areas.
                        </p>
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 self-start sm:self-center">
                        {unassignedMembers.length} {unassignedMembers.length === 1 ? 'member' : 'members'}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {unassignedMembers.map((member) => renderMemberRow(member))}
                    </div>
                  </div>
                );
              })()}
            </div>
          );
        })()}

        {/* DIVIDER BETWEEN ACTIVE AND RESIGNED SECTIONS */}
        <div id="resigned-members-section" className="relative my-8 pt-6 border-t-2 border-dashed border-zinc-200 dark:border-zinc-800">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800/80 flex items-center justify-center text-amber-800 dark:text-amber-300 shrink-0 shadow-xs">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-white tracking-tight">
                    Project Alumni & Resigned Members
                  </h2>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
                    {resignedMembers.length} Past {resignedMembers.length === 1 ? 'Contributor' : 'Contributors'}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-3xl">
                  Permanent record honoring researchers, fellows, and engineers who previously contributed to TUMCREATE project deliverables, publications, and milestones.
                </p>
              </div>
            </div>

            <button
              onClick={() => openResignModalFor()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer self-start md:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record Member Departure</span>
            </button>
          </div>

          {/* Resigned Members Cards Grid */}
          {filteredResignedMembers.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 border border-amber-200/60 dark:border-amber-900/40 rounded-2xl p-8 text-center text-zinc-500 dark:text-zinc-400">
              <History className="w-8 h-8 text-zinc-300 dark:text-zinc-600 mx-auto mb-2" />
              <p className="text-sm font-medium">No resigned members match the current search filter.</p>
              <p className="text-xs text-zinc-400 mt-1">
                Use the &ldquo;Record Member Departure&rdquo; button above to track team members who have concluded their tenure on the project.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredResignedMembers.map((member) => {
                const { completedActions, workingAreas: memberAreas } = getMemberContributions(member.id);
                const isExpanded = expandedDeliverablesUserId === member.id;

                return (
                  <div
                    key={member.id}
                    className="bg-white dark:bg-zinc-900 border border-amber-200/80 dark:border-amber-900/40 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between relative overflow-hidden"
                  >
                    {/* Top Decorative Alumni Corner Stripe */}
                    <div className="absolute top-0 right-0 w-24 h-24 overflow-hidden pointer-events-none">
                      <div className="bg-amber-500/10 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[9px] font-bold py-0.5 text-center transform rotate-45 translate-x-7 translate-y-3 w-28 uppercase tracking-widest border-b border-amber-300 dark:border-amber-700/60">
                        Alumni
                      </div>
                    </div>

                    <div>
                      {/* Top Row: Avatar + Name + Former Role */}
                      <div className="flex items-start gap-3.5">
                        <div className="relative shrink-0">
                          <div className="w-13 h-13 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-bold flex items-center justify-center text-sm border-2 border-amber-300 dark:border-amber-700 shadow-xs overflow-hidden">
                            {member.avatarUrl ? (
                              <img src={member.avatarUrl} alt={member.name} className="w-full h-full object-cover filter grayscale-20" />
                            ) : (
                              member.name.charAt(0)
                            )}
                          </div>
                          <span
                            className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center ring-2 ring-white dark:ring-zinc-900 shadow-xs"
                            title="Project Alumni"
                          >
                            <Award className="w-3 h-3" />
                          </span>
                        </div>

                        <div className="flex-1 min-w-0 pr-12">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="font-bold text-base text-zinc-900 dark:text-white truncate">
                              {member.name}
                            </h3>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                              Departed
                            </span>
                          </div>

                          <div className="text-xs text-zinc-600 dark:text-zinc-300 font-semibold mt-0.5">
                            {ROLE_LABELS[member.role]}
                          </div>

                          {member.title && (
                            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                              {member.title}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Departure Details Pill & Destination */}
                      <div className="mt-3.5 p-3 rounded-xl border border-zinc-100 dark:border-zinc-800/80 bg-amber-50/30 dark:bg-amber-950/20 text-xs">
                        <div className="flex items-center justify-between gap-2 flex-wrap text-[11px]">
                          <div className="flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
                            <Calendar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span className="font-semibold">Resignation / Departure Date:</span>
                            <span className="font-mono text-zinc-900 dark:text-white font-medium">
                              {member.resignedDate || 'Recorded on file'}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => openEditResignedModal(member)}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 hover:text-amber-800 dark:text-amber-400 px-1.5 py-0.5 rounded hover:bg-amber-100/50 dark:hover:bg-amber-900/40 transition-colors cursor-pointer"
                            title="Edit departure record"
                          >
                            <Edit2 className="w-2.5 h-2.5" />
                            <span>Edit Record</span>
                          </button>
                        </div>

                        {member.resignationReason && (
                          <div className="mt-2 pt-2 border-t border-amber-200/50 dark:border-amber-900/40 flex items-start gap-1.5 text-[11px] text-zinc-700 dark:text-zinc-300">
                            <Briefcase className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-semibold text-zinc-800 dark:text-zinc-200">Next Destination / Reason: </span>
                              <span>{member.resignationReason}</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Key Contributions Section */}
                      <div className="mt-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-850/60 text-xs">
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="text-[11px] font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
                            <Award className="w-3.5 h-3.5 text-amber-600" />
                            <span>Project Contributions & Legacy</span>
                          </div>

                          {/* Quick Deliverables Counter Badge */}
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                            {completedActions.length} Tracked {completedActions.length === 1 ? 'Deliverable' : 'Deliverables'}
                          </span>
                        </div>

                        {member.contributionsSummary ? (
                          <p className="text-[11px] text-zinc-700 dark:text-zinc-300 leading-relaxed italic">
                            &ldquo;{member.contributionsSummary}&rdquo;
                          </p>
                        ) : (
                          <p className="text-[11px] text-zinc-400 italic">
                            Contributed to project research deliverables and collaborative milestones.
                          </p>
                        )}

                        {/* Working Areas Tags */}
                        {memberAreas.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-zinc-200/60 dark:border-zinc-700/60 flex flex-wrap gap-1">
                            <span className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 mr-1">
                              Areas:
                            </span>
                            {memberAreas.map((area) => (
                              <span
                                key={area.id}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white dark:bg-zinc-800 text-[10px] text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700"
                              >
                                <Tag className="w-2.5 h-2.5 text-zinc-400" />
                                <span className="truncate max-w-[180px]">{area.name}</span>
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Expand/Collapse Contributed Deliverables List */}
                        {completedActions.length > 0 && (
                          <div className="mt-2.5 pt-2 border-t border-zinc-200/60 dark:border-zinc-700/60">
                            <button
                              type="button"
                              onClick={() => setExpandedDeliverablesUserId(isExpanded ? null : member.id)}
                              className="w-full flex items-center justify-between text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 transition-colors py-0.5 cursor-pointer"
                            >
                              <div className="flex items-center gap-1.5">
                                <FileCheck2 className="w-3.5 h-3.5" />
                                <span>
                                  {isExpanded ? 'Hide completed deliverables' : `View ${completedActions.length} completed deliverables`}
                                </span>
                              </div>
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>

                            {/* Expanded Deliverables List */}
                            {isExpanded && (
                              <div className="mt-2 space-y-2 max-h-56 overflow-y-auto pr-1">
                                {completedActions.map((act) => {
                                  const area = workingAreas.find((w) => w.id === act.workingAreaId);
                                  return (
                                    <div
                                      key={act.id}
                                      className="p-2.5 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs"
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 text-[11px] leading-snug">
                                          {act.title}
                                        </h4>
                                        <span className={`shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded border ${PRIORITY_CONFIG[act.priority]?.badgeClass || ''}`}>
                                          {PRIORITY_CONFIG[act.priority]?.label}
                                        </span>
                                      </div>

                                      {act.completionComment && (
                                        <p className="text-[10px] text-zinc-600 dark:text-zinc-300 mt-1 italic leading-tight">
                                          &ldquo;{act.completionComment}&rdquo;
                                        </p>
                                      )}

                                      {act.completionOutput && (
                                        <div className="mt-1 text-[10px] text-emerald-800 dark:text-emerald-300 font-medium bg-emerald-50 dark:bg-emerald-950/40 p-1 rounded border border-emerald-200 dark:border-emerald-900">
                                          Output: {act.completionOutput}
                                        </div>
                                      )}

                                      <div className="mt-1 flex items-center justify-between text-[9px] text-zinc-400">
                                        <span>Completed: {act.completedAt ? new Date(act.completedAt).toLocaleDateString() : (act.dueDate || 'Archived')}</span>
                                        {area && <span className="truncate max-w-[120px]">{area.name}</span>}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Resigned Card Footer */}
                    <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                      <a
                        href={`mailto:${member.email}`}
                        className="inline-flex items-center gap-1 hover:text-blue-600 transition-colors text-[11px]"
                      >
                        <Mail className="w-3 h-3" />
                        <span className="truncate max-w-[130px]">{member.email}</span>
                      </a>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setReinstateTargetMember(member)}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-zinc-600 hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400 px-2 py-1 rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                          title={`Reinstate ${member.name} back to active project team`}
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          <span>Reinstate Member</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* MODAL 1: Status Modal (Self or Peer update) */}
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
              {targetMember?.role === 'pi' && (
                <div className="p-2.5 rounded-lg bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-900/50 text-[11px] text-blue-800 dark:text-blue-300">
                  <strong>PI Presence:</strong> Select <strong>Active</strong> when visiting Singapore, or <strong>Away / Off-site</strong> when stationed in Germany.
                </div>
              )}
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
                        className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-medium text-left transition-all cursor-pointer ${isPicked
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

              {/* Transition to departure link */}
              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setIsStatusModalOpen(false);
                    openResignModalFor(targetMember);
                  }}
                  className="text-[11px] text-amber-700 dark:text-amber-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <UserMinus className="w-3 h-3" />
                  <span>Member is resigning or leaving project? Record departure instead</span>
                </button>
              </div>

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

      {/* MODAL: Edit Member Profile */}
      {isEditProfileModalOpen && profileTargetMember && (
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
                    {profileTargetMember.id === currentUser?.id ? 'Edit Your Profile' : `Edit Profile: ${profileTargetMember.name}`}
                  </h3>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Manage member details, academic designation, and assigned research track.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditProfileModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              {/* Scrollable Form Body */}
              <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={profileNameDraft}
                    onChange={(e) => setProfileNameDraft(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      System Role
                    </label>
                    <select
                      value={profileRoleDraft}
                      onChange={(e) => setProfileRoleDraft(e.target.value as any)}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="pi">Principal Investigator (PI)</option>
                      <option value="research_fellow">Research Fellow</option>
                      <option value="research_engineer">Research Engineer</option>
                      <option value="research_associate">Research Associate</option>
                      <option value="research_assistant">Research Assistant</option>
                      <option value="intern">Research Intern</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Job Title / Designation
                    </label>
                    <input
                      type="text"
                      value={profileTitleDraft}
                      onChange={(e) => setProfileTitleDraft(e.target.value)}
                      placeholder="e.g. Senior Postdoctoral Fellow"
                      className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={profileEmailDraft}
                    onChange={(e) => setProfileEmailDraft(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Assigned Working Area / Research Track Field Under Profile */}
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

                  {profileAreaError && (
                    <div className="mb-2 p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-[11px] text-rose-600 dark:text-rose-400">
                      {profileAreaError}
                    </div>
                  )}

                  <div className="space-y-1.5 max-h-48 overflow-y-auto p-1.5 bg-zinc-50 dark:bg-zinc-800/80 rounded-xl border border-zinc-200 dark:border-zinc-700">
                    {/* General Leadership Option */}
                    <div
                      onClick={() => toggleProfileAreaDraft('general')}
                      className={`flex items-start gap-2.5 p-2 rounded-lg cursor-pointer transition-colors text-xs border ${profileAreaIdsDraft.includes('general')
                          ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-300 dark:border-purple-800 text-purple-900 dark:text-purple-200 font-semibold'
                          : 'bg-white dark:bg-zinc-850 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                        }`}
                    >
                      <input
                        type="checkbox"
                        checked={profileAreaIdsDraft.includes('general')}
                        onChange={() => { }}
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
                      const isChecked = profileAreaIdsDraft.includes(w.id);
                      return (
                        <div
                          key={w.id}
                          onClick={() => toggleProfileAreaDraft(w.id)}
                          className={`flex items-start gap-2.5 p-2 rounded-lg cursor-pointer transition-colors text-xs border ${isChecked
                              ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800 text-blue-900 dark:text-blue-200 font-semibold'
                              : 'bg-white dark:bg-zinc-850 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                            }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => { }}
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
                    Groups this member under their research tracks and KPI dashboard. Multiple tracks can be assigned.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Avatar Image URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={profileAvatarDraft}
                    onChange={(e) => setProfileAvatarDraft(e.target.value)}
                    placeholder="https://..."
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Pinned Modal Actions Footer */}
              <div className="flex justify-end gap-2 p-3.5 sm:px-6 sm:py-3.5 border-t border-zinc-100 dark:border-zinc-800 shrink-0 bg-zinc-50/80 dark:bg-zinc-850/80 backdrop-blur-xs">
                <button
                  type="button"
                  onClick={() => setIsEditProfileModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm cursor-pointer"
                >
                  Save Profile Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Record Member Resignation */}
      {isResignModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800/80 flex items-center justify-center text-amber-800 dark:text-amber-300 shrink-0">
                  <UserMinus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                    Record Member Resignation / Departure
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Move member to the Project Alumni archive to preserve all contributions and deliverables.
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleConfirmResignation} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Select Member <span className="text-red-500">*</span>
                </label>
                <select
                  value={memberToResignId}
                  onChange={(e) => setMemberToResignId(e.target.value)}
                  required
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                >
                  <option value="" disabled>Select active member...</option>
                  {activeMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({ROLE_LABELS[m.role]})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Effective Resignation Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={resignDateDraft}
                  onChange={(e) => setResignDateDraft(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Next Destination / Affiliation / Departure Reason
                </label>
                <input
                  type="text"
                  value={resignReasonDraft}
                  onChange={(e) => setResignReasonDraft(e.target.value)}
                  placeholder="e.g. Joined A*STAR I2R as Senior Scientist, or Completed Doctoral Fellowship at TUM Munich"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Key Project Contributions & Summary Notes
                </label>
                <textarea
                  rows={3}
                  value={resignContribDraft}
                  onChange={(e) => setResignContribDraft(e.target.value)}
                  placeholder="Summarize key modules, papers, algorithms, or hardware subsystems this member developed for TUMCREATE..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 leading-relaxed"
                />
              </div>

              <div className="p-3 bg-amber-50/50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900/50 flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  Moving this member to the resigned section will preserve all their past completed deliverables and comments in project history. They can be reinstated at any time.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsResignModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-sm cursor-pointer"
                >
                  Confirm Resignation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Edit Resigned Member Record */}
      {isEditResignModalOpen && resignedMemberBeingEdited && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/60 border border-blue-300 dark:border-blue-800/80 flex items-center justify-center text-blue-800 dark:text-blue-300 shrink-0">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                    Edit Departure Record: {resignedMemberBeingEdited.name}
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Update departure date, new institutional affiliation, or project contribution summary.
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveEditedResignation} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Resignation Date
                </label>
                <input
                  type="date"
                  required
                  value={editResignDate}
                  onChange={(e) => setEditResignDate(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Next Affiliation / Reason
                </label>
                <input
                  type="text"
                  value={editResignReason}
                  onChange={(e) => setEditResignReason(e.target.value)}
                  placeholder="e.g. Joined A*STAR I2R as Senior Scientist"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Project Contributions Summary
                </label>
                <textarea
                  rows={3}
                  value={editResignContrib}
                  onChange={(e) => setEditResignContrib(e.target.value)}
                  placeholder="Summarize key modules, papers, algorithms, or hardware subsystems this member developed for TUMCREATE..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 leading-relaxed"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsEditResignModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Reinstate Confirmation Modal */}
      {reinstateTargetMember && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-5 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800/80 flex items-center justify-center text-emerald-800 dark:text-emerald-300 shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  Reinstate {reinstateTargetMember.name}?
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  This will restore {reinstateTargetMember.name} back to the active team list with an active status. Their historical contributions and deliverables remain intact.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setReinstateTargetMember(null)}
                className="px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReinstate}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm cursor-pointer"
              >
                Yes, Reinstate Member
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
