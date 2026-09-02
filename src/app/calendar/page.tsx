'use client';

import React, { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import {
  CalendarCategory,
  CalendarEvent,
  ROLE_LABELS
} from '@/types';
import {
  Calendar as CalendarIcon,
  Plus,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Video,
  Users,
  Tag,
  Settings,
  List,
  Grid,
  Edit2,
  Trash2,
  Bell,
  Check
} from 'lucide-react';

export default function CalendarPage() {
  const {
    calendarEvents,
    calendarCategories,
    users,
    currentUser,
    createCalendarEvent,
    updateCalendarEvent,
    deleteCalendarEvent,
    createCalendarCategory,
    updateCalendarCategory,
  } = useStore();

  const isPIOrAdmin = currentUser.role === 'pi' || currentUser.isAdministrator;

  // View mode
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'agenda'>('agenda');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [selectedParticipantFilter, setSelectedParticipantFilter] = useState<string>('all');

  // Month navigation (current active anchor)
  const [currentDate, setCurrentDate] = useState<Date>(new Date(2026, 8, 1)); // Sept 2026

  // Modals
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#3B82F6');

  // Event Form State
  const [eventTitle, setEventTitle] = useState('');
  const [eventCategoryId, setEventCategoryId] = useState(calendarCategories[0]?.id || 'cat_meeting');
  const [eventStartDate, setEventStartDate] = useState('2026-09-02T10:00');
  const [eventEndDate, setEventEndDate] = useState('2026-09-02T11:30');
  const [eventAllDay, setEventAllDay] = useState(false);
  const [eventLocation, setEventLocation] = useState('');
  const [eventMeetingUrl, setEventMeetingUrl] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [eventParticipantIds, setEventParticipantIds] = useState<string[]>([currentUser.id]);

  // Filtered Events
  const filteredEvents = useMemo(() => {
    return calendarEvents.filter((evt) => {
      if (selectedCategoryFilter !== 'all' && evt.categoryId !== selectedCategoryFilter) return false;
      if (selectedParticipantFilter !== 'all' && !evt.participantIds.includes(selectedParticipantFilter)) return false;
      return true;
    }).sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
  }, [calendarEvents, selectedCategoryFilter, selectedParticipantFilter]);

  // Handle Event Modal Open
  const handleOpenEventModal = (evt?: CalendarEvent) => {
    if (evt) {
      setEventTitle(evt.title);
      setEventCategoryId(evt.categoryId);
      setEventStartDate(evt.startAt.slice(0, 16));
      setEventEndDate(evt.endAt.slice(0, 16));
      setEventAllDay(evt.allDay);
      setEventLocation(evt.location || '');
      setEventMeetingUrl(evt.meetingUrl || '');
      setEventDescription(evt.description || '');
      setEventParticipantIds(evt.participantIds);
      setEditingEvent(evt);
    } else {
      setEventTitle('');
      setEventCategoryId(calendarCategories[0]?.id || 'cat_meeting');
      setEventStartDate('2026-09-03T10:00');
      setEventEndDate('2026-09-03T11:00');
      setEventAllDay(false);
      setEventLocation('');
      setEventMeetingUrl('');
      setEventDescription('');
      setEventParticipantIds([currentUser.id]);
      setEditingEvent(null);
    }
    setIsEventModalOpen(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim()) return;

    if (editingEvent) {
      updateCalendarEvent(editingEvent.id, {
        title: eventTitle.trim(),
        categoryId: eventCategoryId,
        startAt: new Date(eventStartDate).toISOString(),
        endAt: new Date(eventEndDate).toISOString(),
        allDay: eventAllDay,
        location: eventLocation.trim() || undefined,
        meetingUrl: eventMeetingUrl.trim() || undefined,
        description: eventDescription.trim() || undefined,
        participantIds: eventParticipantIds,
      });
    } else {
      createCalendarEvent({
        title: eventTitle.trim(),
        categoryId: eventCategoryId,
        startAt: new Date(eventStartDate).toISOString(),
        endAt: new Date(eventEndDate).toISOString(),
        allDay: eventAllDay,
        location: eventLocation.trim() || undefined,
        meetingUrl: eventMeetingUrl.trim() || undefined,
        description: eventDescription.trim() || undefined,
        participantIds: eventParticipantIds,
      });
    }
    setIsEventModalOpen(false);
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    createCalendarCategory(newCatName.trim(), newCatColor);
    setNewCatName('');
  };

  const toggleParticipant = (userId: string) => {
    setEventParticipantIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-6">
      <div className="w-full max-w-[1280px] 2xl:max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6">
        
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
                Project Calendar & Events
              </h1>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                {filteredEvents.length} Events
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Shared calendar for synchronized team meetings, track trials, demonstration deadlines, and stakeholder reviews.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isPIOrAdmin && (
              <button
                onClick={() => setIsCategoryModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 text-xs font-semibold hover:bg-zinc-50 shadow-xs"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Categories</span>
              </button>
            )}

            <button
              onClick={() => handleOpenEventModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs hover:shadow transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Event</span>
            </button>
          </div>
        </div>

        {/* View Switcher & Filters */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 mb-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* View Toggle */}
          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-lg text-xs w-full sm:w-auto">
            <button
              onClick={() => setViewMode('agenda')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-md font-semibold flex items-center justify-center gap-1.5 transition-all ${
                viewMode === 'agenda'
                  ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Agenda List</span>
            </button>
            <button
              onClick={() => setViewMode('month')}
              className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-md font-semibold flex items-center justify-center gap-1.5 transition-all ${
                viewMode === 'month'
                  ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Month Grid</span>
            </button>
          </div>

          {/* Filter Dropdowns */}
          <div className="flex items-center gap-2 w-full sm:w-auto text-xs">
            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="w-full sm:w-auto px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
            >
              <option value="all">All Categories</option>
              {calendarCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={selectedParticipantFilter}
              onChange={(e) => setSelectedParticipantFilter(e.target.value)}
              className="w-full sm:w-auto px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
            >
              <option value="all">All Participants</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* View Mode: Agenda View */}
        {viewMode === 'agenda' ? (
          <div className="space-y-3">
            {filteredEvents.length === 0 ? (
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-10 text-center">
                <CalendarIcon className="w-10 h-10 text-zinc-300 dark:text-zinc-600 mx-auto mb-2" />
                <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">No scheduled events found</h3>
                <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                  There are no events matching your category or participant filters.
                </p>
                <button
                  onClick={() => handleOpenEventModal()}
                  className="mt-4 px-3.5 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700"
                >
                  Schedule New Event
                </button>
              </div>
            ) : (
              filteredEvents.map((evt) => {
                const category = calendarCategories.find((c) => c.id === evt.categoryId) || {
                  name: 'General',
                  colour: '#3B82F6',
                };
                const participants = users.filter((u) => evt.participantIds.includes(u.id));
                const startDate = new Date(evt.startAt);
                const endDate = new Date(evt.endAt);

                return (
                  <div
                    key={evt.id}
                    className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    {/* Left Date Ribbon + Title */}
                    <div className="flex items-start gap-3.5 flex-1 min-w-0">
                      {/* Date Badge */}
                      <div className="flex flex-col items-center justify-center w-14 h-14 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shrink-0 text-center">
                        <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase">
                          {startDate.toLocaleString('en-US', { month: 'short' })}
                        </span>
                        <span className="text-lg font-extrabold text-zinc-900 dark:text-white leading-none">
                          {startDate.getDate()}
                        </span>
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          {/* Category Badge with Color and Label */}
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white shadow-2xs"
                            style={{ backgroundColor: category.colour }}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-white" />
                            {category.name}
                          </span>

                          <span className="text-xs text-zinc-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {evt.allDay
                              ? 'All Day'
                              : `${startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-zinc-900 dark:text-white leading-snug">
                          {evt.title}
                        </h3>

                        {evt.description && (
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                            {evt.description}
                          </p>
                        )}

                        {/* Location / Link */}
                        <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                          {evt.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                              <span>{evt.location}</span>
                            </span>
                          )}

                          {evt.meetingUrl && (
                            <a
                              href={evt.meetingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium"
                            >
                              <Video className="w-3 h-3 text-blue-500 shrink-0" />
                              <span>Join Meeting Call</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Participants Avatars & Actions */}
                    <div className="flex items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-zinc-100 dark:border-zinc-800 shrink-0">
                      {/* Participant Avatars */}
                      <div className="flex items-center -space-x-1.5">
                        {participants.map((p) => (
                          <div
                            key={p.id}
                            title={`${p.name} (${ROLE_LABELS[p.role]})`}
                            className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px] ring-2 ring-white dark:ring-zinc-900 overflow-hidden"
                          >
                            {p.avatarUrl ? (
                              <img src={p.avatarUrl} alt={p.name} className="w-full h-full object-cover" />
                            ) : (
                              p.name.charAt(0)
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Action Menu */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenEventModal(evt)}
                          title="Edit event"
                          className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Delete event "${evt.title}"?`)) {
                              deleteCalendarEvent(evt.id);
                            }
                          }}
                          title="Delete event"
                          className="p-1.5 text-zinc-400 hover:text-rose-600 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          /* View Mode: Month Grid (Compact High-Density) */
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-zinc-900 dark:text-white">
                September 2026
              </h2>
              <div className="text-xs text-zinc-400">
                {filteredEvents.length} events scheduled in September
              </div>
            </div>

            <div className="grid grid-cols-7 gap-px bg-zinc-200 dark:bg-zinc-800 rounded-xl overflow-hidden text-xs">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="bg-zinc-100 dark:bg-zinc-850 p-2 text-center font-bold text-zinc-600 dark:text-zinc-400">
                  {d}
                </div>
              ))}

              {/* 30 Days Simulation */}
              {Array.from({ length: 35 }).map((_, idx) => {
                const dayNum = idx - 1; // Sept starts on Tuesday (idx 2)
                const isValidDay = dayNum >= 1 && dayNum <= 30;
                const dateStr = `2026-09-${String(dayNum).padStart(2, '0')}`;
                const dayEvents = filteredEvents.filter((e) => e.startAt.startsWith(dateStr));

                return (
                  <div
                    key={idx}
                    className={`bg-white dark:bg-zinc-900 min-h-[90px] p-1.5 flex flex-col justify-between ${
                      !isValidDay ? 'bg-zinc-50/50 dark:bg-zinc-950/40 text-zinc-300 dark:text-zinc-700' : ''
                    }`}
                  >
                    <div className="font-semibold text-[11px] text-zinc-700 dark:text-zinc-300">
                      {isValidDay ? dayNum : ''}
                    </div>

                    <div className="space-y-1 mt-1">
                      {dayEvents.map((e) => {
                        const cat = calendarCategories.find((c) => c.id === e.categoryId);
                        return (
                          <div
                            key={e.id}
                            onClick={() => handleOpenEventModal(e)}
                            className="p-1 rounded text-[10px] font-medium text-white truncate cursor-pointer hover:opacity-90 shadow-2xs"
                            style={{ backgroundColor: cat?.colour || '#3B82F6' }}
                            title={e.title}
                          >
                            {e.title}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>

      {/* Schedule / Edit Event Modal */}
      {isEventModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-1">
              {editingEvent ? 'Edit Event' : 'Schedule New Event'}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              Create a shared project event, team synchronization, or deadline checkpoint.
            </p>

            <form onSubmit={handleSaveEvent} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Event Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="e.g. CETRAN Track Safety Inspection Walkthrough"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Category <span className="text-red-500">*</span>
                </label>
                <select
                  value={eventCategoryId}
                  onChange={(e) => setEventCategoryId(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                >
                  {calendarCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Start Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={eventStartDate}
                    onChange={(e) => setEventStartDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    End Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={eventEndDate}
                    onChange={(e) => setEventEndDate(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Location (Physical)
                  </label>
                  <input
                    type="text"
                    value={eventLocation}
                    onChange={(e) => setEventLocation(e.target.value)}
                    placeholder="e.g. CREATE Tower Room 10-A"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Meeting URL (Online)
                  </label>
                  <input
                    type="url"
                    value={eventMeetingUrl}
                    onChange={(e) => setEventMeetingUrl(e.target.value)}
                    placeholder="https://tum-create.zoom.us/j/..."
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Participants Picker */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Participants
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {users.map((u) => {
                    const isSelected = eventParticipantIds.includes(u.id);
                    return (
                      <button
                        type="button"
                        key={u.id}
                        onClick={() => toggleParticipant(u.id)}
                        className={`flex items-center gap-2 p-2 rounded-lg border text-xs text-left transition-all ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                            : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        <div className="w-5 h-5 rounded-full bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center text-[9px] overflow-hidden shrink-0">
                          {u.avatarUrl ? <img src={u.avatarUrl} alt={u.name} className="w-full h-full object-cover" /> : u.name.charAt(0)}
                        </div>
                        <span className="truncate flex-1">{u.name}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-blue-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Description / Agenda
                </label>
                <textarea
                  rows={2}
                  value={eventDescription}
                  onChange={(e) => setEventDescription(e.target.value)}
                  placeholder="Meeting agenda items, preparation instructions, etc..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsEventModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
                >
                  {editingEvent ? 'Save Changes' : 'Schedule Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Manager Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-5 shadow-2xl animate-in fade-in zoom-in-95">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white mb-1">
              Manage Calendar Categories
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              Configure categories and assigned visual accent colours.
            </p>

            <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
              {calendarCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-850 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: cat.colour }} />
                    <span className="font-semibold text-zinc-900 dark:text-white">{cat.name}</span>
                  </div>
                  <span className="text-[10px] text-zinc-400 font-mono">{cat.colour}</span>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddCategory} className="space-y-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
              <h4 className="text-xs font-bold text-zinc-900 dark:text-white">Add New Category</h4>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Category name (e.g. Demonstration)"
                  className="flex-1 text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="color"
                  value={newCatColor}
                  onChange={(e) => setNewCatColor(e.target.value)}
                  className="w-9 h-9 p-0.5 rounded-lg border border-zinc-300 dark:border-zinc-700 cursor-pointer"
                />
                <button
                  type="submit"
                  className="px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
                >
                  Add
                </button>
              </div>
            </form>

            <div className="flex justify-end mt-4">
              <button
                onClick={() => setIsCategoryModalOpen(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
