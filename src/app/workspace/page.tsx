'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { ProjectCard } from '@/components/project/ProjectCard';
import { UpdateCard } from '@/components/feed/UpdateCard';
import { QuickComposer } from '@/components/composer/QuickComposer';
import { 
  UserCheck, 
  FolderKanban, 
  History, 
  Flag, 
  Calendar,
  Lock,
  Sparkles,
  Info,
  Edit,
  X,
  MapPin,
  Building2,
  Tag,
  Check,
  KeyRound,
  ShieldCheck
} from 'lucide-react';
import { SSOModal } from '@/components/auth/SSOModal';

export default function WorkspacePage() {
  const { currentUser, projects, milestones, updates, updateUserProfile } = useStore();

  const [showEditModal, setShowEditModal] = useState(false);
  const [showSSOModal, setShowSSOModal] = useState(false);
  const [editTitle, setEditTitle] = useState(currentUser.title || '');
  const [editBio, setEditBio] = useState(currentUser.bio || '');
  const [editDept, setEditDept] = useState(currentUser.department || '');
  const [editLocation, setEditLocation] = useState(currentUser.location || '');
  const [editSkills, setEditSkills] = useState(currentUser.skills?.join(', ') || '');
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Filter projects for current user
  const myProjects = projects.filter(
    p => p.memberIds.includes(currentUser.id) || p.leadId === currentUser.id
  );

  // Filter all updates created by current user (including drafts and restricted)
  const myUpdates = updates
    .filter(u => u.authorId === currentUser.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Upcoming milestones for my projects
  const myProjectIds = new Set(myProjects.map(p => p.id));
  const myMilestones = milestones
    .filter(m => myProjectIds.has(m.projectId))
    .sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime());

  const upcomingMilestones = myMilestones.filter(m => m.status !== 'completed');

  const handleOpenEdit = () => {
    setEditTitle(currentUser.title || '');
    setEditBio(currentUser.bio || '');
    setEditDept(currentUser.department || '');
    setEditLocation(currentUser.location || '');
    setEditSkills(currentUser.skills?.join(', ') || '');
    setSavedSuccess(false);
    setShowEditModal(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const skillsArray = editSkills
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    updateUserProfile(currentUser.id, {
      title: editTitle.trim() || undefined,
      bio: editBio.trim() || undefined,
      department: editDept.trim() || undefined,
      location: editLocation.trim() || undefined,
      skills: skillsArray.length > 0 ? skillsArray : undefined,
    });

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      setShowEditModal(false);
    }, 900);
  };

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-xl font-bold overflow-hidden shadow-sm flex-shrink-0">
            {currentUser.avatarUrl ? (
              <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
            ) : (
              currentUser.name.charAt(0)
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                {currentUser.name}
              </h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-medium capitalize">
                {currentUser.role.replace('_', ' ')}
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {currentUser.title || 'Researcher'} &bull; {currentUser.institutionalId}
            </p>
            {currentUser.department && (
              <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5">
                {currentUser.department} {currentUser.location ? `• ${currentUser.location}` : ''}
              </p>
            )}
          </div>
        </div>

        {/* Edit Profile Action & Institutional Sign In */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
          <button
            onClick={() => setShowSSOModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Switch / Verify Email</span>
          </button>

          <button
            onClick={handleOpenEdit}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
          >
            <Edit className="w-3.5 h-3.5" />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="flex items-center gap-2 text-zinc-900 dark:text-white font-bold text-base">
                <UserCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <span>Edit Researcher Profile</span>
              </div>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 text-sm font-semibold p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Job Title / Academic Designation
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="e.g. Senior Research Scientist, Postdoctoral Fellow"
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 focus:outline-none focus:border-blue-500 text-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Department / Lab
                  </label>
                  <input
                    type="text"
                    value={editDept}
                    onChange={(e) => setEditDept(e.target.value)}
                    placeholder="e.g. Embedded Computing Lab"
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 focus:outline-none focus:border-blue-500 text-zinc-900 dark:text-zinc-100"
                  />
                </div>

                <div>
                  <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Location / Office
                  </label>
                  <input
                    type="text"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    placeholder="e.g. CREATE Tower, Level 10"
                    className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 focus:outline-none focus:border-blue-500 text-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Research Expertise / Skills (comma separated)
                </label>
                <input
                  type="text"
                  value={editSkills}
                  onChange={(e) => setEditSkills(e.target.value)}
                  placeholder="e.g. FPGA, RISC-V, Embedded C, ROS2, Linux Kernel"
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 focus:outline-none focus:border-blue-500 text-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="block font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Research Bio / Focus Summary
                </label>
                <textarea
                  rows={3}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Briefly describe your current research interests and ongoing project roles..."
                  className="w-full px-3 py-2 bg-zinc-50 dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 focus:outline-none focus:border-blue-500 text-zinc-900 dark:text-zinc-100 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer"
                >
                  {savedSuccess ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Saved!</span>
                    </>
                  ) : (
                    <span>Save Profile</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Composer for convenience */}
      <QuickComposer />

      {/* 3-Column Workspace Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: My Projects (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-blue-600" />
              My Projects ({myProjects.length})
            </h2>
            <Link href="/projects" className="text-xs font-semibold text-blue-600 hover:underline">
              Browse Directory
            </Link>
          </div>

          <div className="space-y-3.5">
            {myProjects.map(p => (
              <ProjectCard key={p.id} project={p} />
            ))}

            {myProjects.length === 0 && (
              <div className="p-8 text-center text-xs text-zinc-400 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-2xl">
                You are not currently assigned to any projects.
              </div>
            )}
          </div>
        </div>

        {/* Center / Right Column: My Recent Updates & Milestones (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Upcoming Milestones */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Flag className="w-4 h-4 text-emerald-600" />
              Upcoming Project Milestones ({upcomingMilestones.length})
            </h2>

            <div className="space-y-2.5">
              {upcomingMilestones.map(ms => {
                const proj = projects.find(p => p.id === ms.projectId);
                return (
                  <div
                    key={ms.id}
                    className="p-3 rounded-xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/40 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {ms.name}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                        {proj?.name}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-zinc-600 dark:text-zinc-300 bg-white dark:bg-zinc-800 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 flex items-center gap-1 flex-shrink-0">
                      <Calendar className="w-3 h-3 text-zinc-400" />
                      {ms.targetDate}
                    </span>
                  </div>
                );
              })}

              {upcomingMilestones.length === 0 && (
                <p className="text-xs text-zinc-400 italic py-2">
                  No upcoming milestones pending for your projects.
                </p>
              )}
            </div>
          </div>

          {/* My Post History */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-600" />
                My Activity History ({myUpdates.length})
              </h2>
            </div>

            <div className="space-y-3.5">
              {myUpdates.map(update => (
                <UpdateCard key={update.id} update={update} />
              ))}

              {myUpdates.length === 0 && (
                <div className="p-8 text-center text-xs text-zinc-400 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-2xl">
                  You haven't posted any updates yet. Use the composer above to share your first progress update.
                </div>
              )}
            </div>
          </div>

        </div>

      </div>

      {/* Institutional SSO Modal */}
      <SSOModal isOpen={showSSOModal} onClose={() => setShowSSOModal(false)} />
    </div>
  );
}
