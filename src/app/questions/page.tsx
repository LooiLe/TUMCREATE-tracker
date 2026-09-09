'use client';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import {
  Question,
  QuestionPriority,
  QuestionStatus,
  PRIORITY_CONFIG,
  QUESTION_STATUS_CONFIG,
  ROLE_LABELS
} from '@/types';
import {
  HelpCircle,
  Plus,
  Search,
  MessageSquare,
  CheckCircle2,
  AlertTriangle,
  ArrowUp,
  Minus,
  ArrowDown,
  Tag,
  Check,
  Send,
  Sparkles,
  Link as LinkIcon,
  Trash2,
  RotateCcw,
  ExternalLink,
  Edit3,
  User as UserIcon
} from 'lucide-react';
import Link from 'next/link';
import { canResolveQuestion, canEditQuestion, canDeleteQuestion } from '@/lib/permissions';

function QuestionsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const {
    questions,
    questionAnswers,
    workingAreas,
    actions,
    milestones,
    users,
    currentUser,
    createQuestion,
    updateQuestion,
    addQuestionAnswer,
    acceptQuestionAnswer,
    resolveQuestion,
    reopenQuestion,
    deleteQuestion,
  } = useStore();

  const isPIOrAdmin = currentUser.role === 'pi' || currentUser.isAdministrator;

  // Filters & State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [selectedPriorityFilter, setSelectedPriorityFilter] = useState<string>('all');
  const [selectedWorkingAreaFilter, setSelectedWorkingAreaFilter] = useState<string>('all');
  const [selectedAskerFilter, setSelectedAskerFilter] = useState<string>('all');

  // Active expanded question for detail/discussion view
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>(questions[0]?.id || '');

  // Modals & Inputs
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [qTitle, setQTitle] = useState('');
  const [qDetails, setQDetails] = useState('');
  const [qPriority, setQPriority] = useState<QuestionPriority>('high');
  const [qWorkingAreaId, setQWorkingAreaId] = useState(workingAreas[0]?.id || '');
  const [qActionId, setQActionId] = useState('');
  const [qMilestoneId, setQMilestoneId] = useState('');

  // Edit Question Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editQId, setEditQId] = useState('');
  const [editQTitle, setEditQTitle] = useState('');
  const [editQDetails, setEditQDetails] = useState('');
  const [editQPriority, setEditQPriority] = useState<QuestionPriority>('high');
  const [editQWorkingAreaId, setEditQWorkingAreaId] = useState('');
  const [editQActionId, setEditQActionId] = useState('');
  const [editQMilestoneId, setEditQMilestoneId] = useState('');

  // Reply Draft
  const [replyText, setReplyText] = useState('');

  // Delete Question Confirmation Modal State
  const [questionToDelete, setQuestionToDelete] = useState<Question | null>(null);

  // Handle URL query parameters if directed from Actions or Milestones
  useEffect(() => {
    const actionIdParam = searchParams.get('actionId');
    const milestoneIdParam = searchParams.get('milestoneId');
    const areaIdParam = searchParams.get('areaId');

    if (actionIdParam) {
      // Find if an existing question matches
      const existing = questions.find((q) => q.actionId === actionIdParam);
      if (existing) {
        setSelectedQuestionId(existing.id);
      } else {
        const linkedAct = actions.find((a) => a.id === actionIdParam);
        setQTitle(linkedAct ? `Blocker: ${linkedAct.title}` : '');
        setQDetails(linkedAct?.notes ? `Context: ${linkedAct.notes}\n\nNeed guidance on resolving this blocker.` : '');
        setQActionId(actionIdParam);
        if (areaIdParam) setQWorkingAreaId(areaIdParam);
        setQPriority('urgent');
        setIsCreateModalOpen(true);
      }
    } else if (milestoneIdParam) {
      const existing = questions.find((q) => q.milestoneId === milestoneIdParam);
      if (existing) {
        setSelectedQuestionId(existing.id);
      } else {
        const linkedMs = milestones.find((m) => m.id === milestoneIdParam);
        setQTitle(linkedMs ? `Milestone Checkpoint Help: ${linkedMs.name}` : '');
        setQDetails(linkedMs?.description ? `Milestone context: ${linkedMs.description}\n\nSeeking team advice.` : '');
        setQMilestoneId(milestoneIdParam);
        if (areaIdParam) setQWorkingAreaId(areaIdParam);
        setQPriority('high');
        setIsCreateModalOpen(true);
      }
    }
  }, [searchParams, questions, actions, milestones]);

  // Filtered list
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (selectedStatusFilter !== 'all' && q.status !== selectedStatusFilter) return false;
      if (selectedPriorityFilter !== 'all' && q.priority !== selectedPriorityFilter) return false;
      if (selectedWorkingAreaFilter !== 'all' && q.workingAreaId !== selectedWorkingAreaFilter) return false;
      if (selectedAskerFilter !== 'all' && q.askerId !== selectedAskerFilter) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const titleMatch = q.title.toLowerCase().includes(query);
        const detailsMatch = q.details.toLowerCase().includes(query);
        const asker = users.find((u) => u.id === q.askerId);
        const askerMatch = asker?.name.toLowerCase().includes(query);
        if (!titleMatch && !detailsMatch && !askerMatch) return false;
      }
      return true;
    }).sort((a, b) => {
      // Open / unresolved first, then priority order
      if (a.status === 'resolved' && b.status !== 'resolved') return 1;
      if (a.status !== 'resolved' && b.status === 'resolved') return -1;
      return PRIORITY_CONFIG[a.priority].order - PRIORITY_CONFIG[b.priority].order;
    });
  }, [questions, selectedStatusFilter, selectedPriorityFilter, selectedWorkingAreaFilter, selectedAskerFilter, searchQuery, users]);

  const activeQuestion = questions.find((q) => q.id === selectedQuestionId) || filteredQuestions[0];
  const activeAnswers = questionAnswers.filter((a) => a.questionId === activeQuestion?.id);

  const handleCreateQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qTitle.trim() || !qDetails.trim()) return;

    const newQ = createQuestion({
      title: qTitle.trim(),
      details: qDetails.trim(),
      priority: qPriority,
      workingAreaId: qWorkingAreaId || undefined,
      actionId: qActionId || undefined,
      milestoneId: qMilestoneId || undefined,
    });

    setIsCreateModalOpen(false);
    setSelectedQuestionId(newQ.id);
  };

  const handleOpenEditModal = (q: Question) => {
    setEditQId(q.id);
    setEditQTitle(q.title);
    setEditQDetails(q.details);
    setEditQPriority(q.priority);
    setEditQWorkingAreaId(q.workingAreaId || '');
    setEditQActionId(q.actionId || '');
    setEditQMilestoneId(q.milestoneId || '');
    setIsEditModalOpen(true);
  };

  const handleUpdateQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editQTitle.trim() || !editQDetails.trim() || !editQId) return;

    updateQuestion(editQId, {
      title: editQTitle.trim(),
      details: editQDetails.trim(),
      priority: editQPriority,
      workingAreaId: editQWorkingAreaId || undefined,
      actionId: editQActionId || undefined,
      milestoneId: editQMilestoneId || undefined,
    });

    setIsEditModalOpen(false);
  };

  const handlePostAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !activeQuestion) return;

    addQuestionAnswer(activeQuestion.id, replyText.trim());
    setReplyText('');
  };

  const renderPriorityBadge = (priority: QuestionPriority) => {
    const config = PRIORITY_CONFIG[priority];
    let Icon = Minus;
    if (priority === 'urgent') Icon = AlertTriangle;
    if (priority === 'high') Icon = ArrowUp;
    if (priority === 'low') Icon = ArrowDown;

    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${config.badgeClass}`}>
        <Icon className="w-3 h-3 shrink-0" />
        <span>{config.label}</span>
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-6">
      <div className="w-full max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
                Questions & Blockers Hub
              </h1>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                {questions.filter((q) => q.status !== 'resolved').length} Open Threads
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Raise technical blockers, request peer guidance, and find verified answers from your TUMCREATE team.
            </p>
          </div>

          <button
            onClick={() => {
              setQTitle('');
              setQDetails('');
              setQPriority('high');
              setQWorkingAreaId(workingAreas[0]?.id || '');
              setQActionId('');
              setQMilestoneId('');
              setIsCreateModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs hover:shadow transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Ask Question / Report Blocker</span>
          </button>
        </div>

        {/* Filter Bar with Asker Filter */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 mb-6 shadow-xs flex flex-col md:flex-row items-center gap-2.5">
          <div className="relative flex-1 w-full">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search blocker threads, questions, authors..."
              className="w-full text-xs pl-8 pr-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto text-xs">
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="in_discussion">In Discussion</option>
              <option value="answered">Answered</option>
              <option value="resolved">Resolved</option>
            </select>

            <select
              value={selectedPriorityFilter}
              onChange={(e) => setSelectedPriorityFilter(e.target.value)}
              className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              value={selectedWorkingAreaFilter}
              onChange={(e) => setSelectedWorkingAreaFilter(e.target.value)}
              className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
            >
              <option value="all">All Areas</option>
              {workingAreas.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>

            {/* Asker Filter */}
            <select
              value={selectedAskerFilter}
              onChange={(e) => setSelectedAskerFilter(e.target.value)}
              className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
            >
              <option value="all">All Askers</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 2-Column Split View: Left Threads List, Right Active Thread Detail */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Question Threads List (5 cols) */}
          <div className="lg:col-span-5 space-y-3">
            {filteredQuestions.length === 0 ? (
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8 text-center text-xs text-zinc-400">
                No question threads matching your filters.
              </div>
            ) : (
              filteredQuestions.map((q) => {
                const isSelected = activeQuestion?.id === q.id;
                const asker = users.find((u) => u.id === q.askerId);
                const area = workingAreas.find((w) => w.id === q.workingAreaId);
                const answerCount = questionAnswers.filter((a) => a.questionId === q.id).length;
                const statusConfig = QUESTION_STATUS_CONFIG[q.status];

                return (
                  <div
                    key={q.id}
                    onClick={() => setSelectedQuestionId(q.id)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer group ${
                      isSelected
                        ? 'border-blue-600 dark:border-blue-500 bg-blue-50/30 dark:bg-blue-950/20 shadow-md ring-1 ring-blue-600/30'
                        : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700 shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {renderPriorityBadge(q.priority)}
                        <span className={`px-2 py-0.2 rounded text-[10px] font-semibold border ${statusConfig.badgeClass}`}>
                          {statusConfig.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-zinc-400">
                          {new Date(q.createdAt).toLocaleDateString()}
                        </span>
                        {canDeleteQuestion(currentUser, q) && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setQuestionToDelete(q);
                            }}
                            className="p-1 text-zinc-400 hover:text-rose-600 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                            title="Delete Question"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    <h3 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-white leading-snug">
                      {q.title}
                    </h3>

                    <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                      {q.details}
                    </p>

                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 text-xs text-zinc-500">
                      {asker && (
                        <div className="flex items-center gap-1.5">
                          <div className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[9px] font-bold overflow-hidden">
                            {asker.avatarUrl ? (
                              <img src={asker.avatarUrl} alt={asker.name} className="w-full h-full object-cover" />
                            ) : (
                              asker.name.charAt(0)
                            )}
                          </div>
                          <span className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300 truncate max-w-[120px]">
                            {asker.name}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center gap-1 text-[11px] font-semibold text-zinc-500">
                        <MessageSquare className="w-3 h-3" />
                        <span>{answerCount} replies</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right Column: Active Thread Detail & Answers (7 cols) */}
          <div className="lg:col-span-7">
            {activeQuestion ? (
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xs p-5 space-y-5 sticky top-20">
                
                {/* Thread Header */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      {renderPriorityBadge(activeQuestion.priority)}
                      <span className={`px-2 py-0.5 rounded text-xs font-semibold border ${QUESTION_STATUS_CONFIG[activeQuestion.status].badgeClass}`}>
                        {QUESTION_STATUS_CONFIG[activeQuestion.status].label}
                      </span>
                    </div>

                    {/* Resolution & Management Controls */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {/* Author only resolution controls */}
                      {canResolveQuestion(currentUser, activeQuestion) ? (
                        activeQuestion.status !== 'resolved' ? (
                          <button
                            onClick={() => resolveQuestion(activeQuestion.id)}
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-xs transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Resolved</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => reopenQuestion(activeQuestion.id)}
                            className="px-3 py-1 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reopen Thread</span>
                          </button>
                        )
                      ) : activeQuestion.status !== 'resolved' ? (
                        <span className="text-[11px] text-zinc-400 dark:text-zinc-500 italic px-1.5 py-0.5">
                          Author resolution only
                        </span>
                      ) : null}

                      {/* Author / Admin Edit button */}
                      {canEditQuestion(currentUser, activeQuestion) && (
                        <button
                          onClick={() => handleOpenEditModal(activeQuestion)}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1 transition-colors"
                          title="Edit Question"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      )}

                      {/* Author / Admin Delete button */}
                      {canDeleteQuestion(currentUser, activeQuestion) && (
                        <button
                          type="button"
                          onClick={() => setQuestionToDelete(activeQuestion)}
                          className="p-1.5 text-zinc-400 hover:text-rose-600 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                          title="Delete Thread"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white leading-tight">
                    {activeQuestion.title}
                  </h2>

                  <div className="flex items-center gap-3 text-xs text-zinc-400 mt-2">
                    <span>Asked by {users.find((u) => u.id === activeQuestion.askerId)?.name}</span>
                    <span>•</span>
                    <span>{new Date(activeQuestion.createdAt).toLocaleString()}</span>
                  </div>

                  {/* Body text */}
                  <div className="mt-3 p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-850 border border-zinc-100 dark:border-zinc-800 text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed whitespace-pre-wrap">
                    {activeQuestion.details}
                  </div>

                  {/* Context Links if any (Clickable cross-page links) */}
                  <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
                    {activeQuestion.workingAreaId && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                        <Tag className="w-3 h-3 text-zinc-400" />
                        <span>Area: {workingAreas.find((w) => w.id === activeQuestion.workingAreaId)?.name}</span>
                      </span>
                    )}

                    {activeQuestion.actionId && (
                      <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-2.5 py-1 rounded-md border border-blue-200 dark:border-blue-900/40 hover:bg-blue-100 transition-colors"
                      >
                        <LinkIcon className="w-3 h-3" />
                        <span>Linked Action: {actions.find((a) => a.id === activeQuestion.actionId)?.title || activeQuestion.actionId}</span>
                        <ExternalLink className="w-2.5 h-2.5 ml-0.5 opacity-70" />
                      </Link>
                    )}

                    {activeQuestion.milestoneId && (
                      <Link
                        href="/kpis"
                        className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40 px-2.5 py-1 rounded-md border border-purple-200 dark:border-purple-900/40 hover:bg-purple-100 transition-colors"
                      >
                        <LinkIcon className="w-3 h-3" />
                        <span>Linked Milestone: {milestones.find((m) => m.id === activeQuestion.milestoneId)?.name || activeQuestion.milestoneId}</span>
                        <ExternalLink className="w-2.5 h-2.5 ml-0.5 opacity-70" />
                      </Link>
                    )}
                  </div>
                </div>

                {/* Answers List */}
                <div className="space-y-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <h3 className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Responses ({activeAnswers.length})</span>
                  </h3>

                  {activeAnswers.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-center text-xs text-zinc-400">
                      No responses yet. Share your technical guidance below.
                    </div>
                  ) : (
                    activeAnswers.map((ans) => {
                      const author = users.find((u) => u.id === ans.authorId);
                      const isAccepted = ans.isAccepted || activeQuestion.acceptedAnswerId === ans.id;
                      const canAccept = canResolveQuestion(currentUser, activeQuestion);

                      return (
                        <div
                          key={ans.id}
                          className={`p-3.5 rounded-xl border transition-all ${
                            isAccepted
                              ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800'
                              : 'bg-zinc-50/60 dark:bg-zinc-850/60 border-zinc-200 dark:border-zinc-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold overflow-hidden">
                                {author?.avatarUrl ? (
                                  <img src={author.avatarUrl} alt={author.name} className="w-full h-full object-cover" />
                                ) : (
                                  author?.name.charAt(0) || 'U'
                                )}
                              </div>
                              <span className="text-xs font-bold text-zinc-900 dark:text-white">
                                {author?.name}
                              </span>
                              <span className="text-[10px] text-zinc-400 font-medium">
                                ({ROLE_LABELS[author?.role || 'research_assistant']})
                              </span>
                            </div>

                            {/* Accepted Answer Badge / Button */}
                            {isAccepted ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 border border-emerald-300">
                                <Check className="w-3 h-3" />
                                Accepted Answer
                              </span>
                            ) : canAccept ? (
                              <button
                                onClick={() => acceptQuestionAnswer(activeQuestion.id, ans.id)}
                                className="text-[11px] text-emerald-600 hover:text-emerald-700 font-semibold underline"
                              >
                                Accept as Solution
                              </button>
                            ) : null}
                          </div>

                          <p className="text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed whitespace-pre-wrap">
                            {ans.body}
                          </p>

                          <div className="text-[10px] text-zinc-400 mt-2 text-right">
                            {new Date(ans.createdAt).toLocaleString()}
                          </div>
                        </div>
                      );
                    })
                  )}

                  {/* Reply Composer */}
                  {activeQuestion.status !== 'resolved' && (
                    <form onSubmit={handlePostAnswer} className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Post an Answer or Guidance
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write a clear solution, suggest a fix, or provide technical reference..."
                        className="w-full text-xs px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      />
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Submit Answer</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-10 text-center text-xs text-zinc-400">
                Select a thread from the left to view details and replies.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Create Question Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-1">
              Ask Question / Report Blocker
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              Get assistance from colleagues or PIs on technical blockers and decisions.
            </p>

            <form onSubmit={handleCreateQuestion} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Title / Short Summary <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={qTitle}
                  onChange={(e) => setQTitle(e.target.value)}
                  placeholder="e.g. Ascon S-box Masking Failure on CVA6 FPGA Emulation"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Details & Context <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={qDetails}
                  onChange={(e) => setQDetails(e.target.value)}
                  placeholder="Explain what is failing, what you tried, and what help is needed..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Priority <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={qPriority}
                    onChange={(e) => setQPriority(e.target.value as QuestionPriority)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="urgent">Urgent (Critical Blocker)</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Working Area
                  </label>
                  <select
                    value={qWorkingAreaId}
                    onChange={(e) => setQWorkingAreaId(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">None / General</option>
                    {workingAreas.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Link to Action (Optional)
                  </label>
                  <select
                    value={qActionId}
                    onChange={(e) => setQActionId(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden"
                  >
                    <option value="">No linked action</option>
                    {actions.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Link to Milestone (Optional)
                  </label>
                  <select
                    value={qMilestoneId}
                    onChange={(e) => setQMilestoneId(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden"
                  >
                    <option value="">No linked milestone</option>
                    {milestones.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
                >
                  Post Question
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Question Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-1">
              Edit Question / Blocker
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              Update the details, priority, or linked milestones and actions.
            </p>

            <form onSubmit={handleUpdateQuestion} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Title / Short Summary <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editQTitle}
                  onChange={(e) => setEditQTitle(e.target.value)}
                  placeholder="Question title"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Details & Context <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={editQDetails}
                  onChange={(e) => setEditQDetails(e.target.value)}
                  placeholder="Explain what is failing, what you tried, and what help is needed..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Priority <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={editQPriority}
                    onChange={(e) => setEditQPriority(e.target.value as QuestionPriority)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="urgent">Urgent (Critical Blocker)</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Working Area
                  </label>
                  <select
                    value={editQWorkingAreaId}
                    onChange={(e) => setEditQWorkingAreaId(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">None / General</option>
                    {workingAreas.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Link to Action (Optional)
                  </label>
                  <select
                    value={editQActionId}
                    onChange={(e) => setEditQActionId(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden"
                  >
                    <option value="">No linked action</option>
                    {actions.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Link to Milestone (Optional)
                  </label>
                  <select
                    value={editQMilestoneId}
                    onChange={(e) => setEditQMilestoneId(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden"
                  >
                    <option value="">No linked milestone</option>
                    {milestones.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Delete Question Confirmation Modal */}
      {questionToDelete && (
        <div
          className="fixed inset-0 z-70 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setQuestionToDelete(null)}
        >
          <div
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 duration-150 relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 shadow-inner">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  Delete Question?
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                  Are you sure you want to delete this question thread? All responses and discussion will be permanently removed.
                </p>

                {/* Question Details Card */}
                <div className="mt-3.5 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/80">
                  <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                    {renderPriorityBadge(questionToDelete.priority)}
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${QUESTION_STATUS_CONFIG[questionToDelete.status].badgeClass}`}>
                      {QUESTION_STATUS_CONFIG[questionToDelete.status].label}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-zinc-900 dark:text-white leading-snug break-words">
                    {questionToDelete.title}
                  </h4>
                  {questionToDelete.details && (
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2">
                      {questionToDelete.details}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {(() => {
                      const asker = users.find((u) => u.id === questionToDelete.askerId);
                      return asker ? (
                        <div className="flex items-center gap-1 text-zinc-600 dark:text-zinc-300 font-medium">
                          <UserIcon className="w-3 h-3 text-zinc-400 shrink-0" />
                          <span>Asked by {asker.name}</span>
                        </div>
                      ) : null;
                    })()}
                    {(() => {
                      const area = workingAreas.find((w) => w.id === questionToDelete.workingAreaId);
                      return area ? (
                        <div className="flex items-center gap-1 text-purple-600 dark:text-purple-400 font-medium">
                          <Tag className="w-3 h-3 shrink-0" />
                          <span>{area.name}</span>
                        </div>
                      ) : null;
                    })()}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setQuestionToDelete(null)}
                className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteQuestion(questionToDelete.id);
                  if (selectedQuestionId === questionToDelete.id) {
                    const remaining = questions.filter((q) => q.id !== questionToDelete.id);
                    setSelectedQuestionId(remaining[0]?.id || '');
                  }
                  setQuestionToDelete(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm cursor-pointer transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Thread</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function QuestionsPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-xs text-zinc-400">Loading questions hub...</div>}>
      <QuestionsContent />
    </Suspense>
  );
}
