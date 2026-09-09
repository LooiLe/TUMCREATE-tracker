'use client';

import React, { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import {
  CalendarCategory,
  CalendarEvent,
  ROLE_LABELS,
  RecurrenceRule,
  RecurrenceFrequency,
  RecurrenceEndType,
} from '@/types';
import {
  expandCalendarEvents,
  formatRecurrenceRule,
  getPresetOptions,
  toLocalDateStr,
} from '@/lib/recurrence';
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
  Columns,
  Edit2,
  Trash2,
  Bell,
  Check,
  RotateCcw,
  Copy,
  X,
  ExternalLink,
  AlignLeft,
  FileText,
  CopyCheck,
  AlertCircle,
  AlertTriangle
} from 'lucide-react';

// Helper: converts ISO string or Date to local 'YYYY-MM-DDTHH:mm' for datetime-local input
function toLocalDatetimeInput(val: string | Date): string {
  const d = typeof val === 'string' ? new Date(val) : val;
  if (isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${mins}`;
}

// Helper: extracts local 'YYYY-MM-DD' string from an event's startAt ISO timestamp
function getEventLocalDateStr(isoStr: string): string {
  const d = new Date(isoStr);
  return toLocalDateStr(d);
}

export default function CalendarPage() {
  const {
    calendarEvents,
    calendarCategories,
    users,
    currentUser,
    createCalendarEvent,
    updateCalendarEvent,
    deleteCalendarEvent,
    deleteRecurringOccurrence,
    deleteRecurringFromDate,
    createCalendarCategory,
    updateCalendarCategory,
  } = useStore();

  // View mode: Agenda, Month, or Week
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'agenda'>('agenda');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [selectedParticipantFilter, setSelectedParticipantFilter] = useState<string>('all');
  // Agenda view timeframe filter: 'upcoming' | 'month' | 'past' | 'all'
  const [agendaFilter, setAgendaFilter] = useState<'upcoming' | 'month' | 'past' | 'all'>('upcoming');

  // Active anchor date (defaults to current date)
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());

  // Modals & Popups
  const [selectedDetailEvent, setSelectedDetailEvent] = useState<CalendarEvent | null>(null);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#3B82F6');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatColor, setEditCatColor] = useState('#3B82F6');

  // Custom Delete Confirmation state
  const [eventToDelete, setEventToDelete] = useState<CalendarEvent | null>(null);

  // Recurrence Edit & Delete confirmation state
  const [recurringEditTarget, setRecurringEditTarget] = useState<CalendarEvent | null>(null);
  const [recurringDeleteTarget, setRecurringDeleteTarget] = useState<CalendarEvent | null>(null);
  const [editRecurringScope, setEditRecurringScope] = useState<'all_events' | 'this_event'>('all_events');

  // Toast Notification state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  // Copied link toast state
  const [copiedLink, setCopiedLink] = useState(false);

  // Form Validation State
  const [dateError, setDateError] = useState<string | null>(null);

  // Event Form State
  const [eventTitle, setEventTitle] = useState('');
  const [eventCategoryId, setEventCategoryId] = useState(calendarCategories[0]?.id || 'cat_meeting');
  const [eventStartDate, setEventStartDate] = useState(() => `${toLocalDateStr(new Date())}T10:00`);
  const [eventEndDate, setEventEndDate] = useState(() => `${toLocalDateStr(new Date())}T11:30`);
  const [eventAllDay, setEventAllDay] = useState(false);
  const [eventLocation, setEventLocation] = useState('');
  const [eventMeetingUrl, setEventMeetingUrl] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [eventParticipantIds, setEventParticipantIds] = useState<string[]>([currentUser.id]);

  // Recurrence Form State
  const [recurrenceFreq, setRecurrenceFreq] = useState<RecurrenceFrequency>('none');
  const [customInterval, setCustomInterval] = useState(1);
  const [customUnit, setCustomUnit] = useState<'day' | 'week' | 'month'>('week');
  const [customDaysOfWeek, setCustomDaysOfWeek] = useState<number[]>([new Date().getDay()]);
  const [customEndType, setCustomEndType] = useState<RecurrenceEndType>('never');
  const [customEndDate, setCustomEndDate] = useState('');
  const [customCount, setCustomCount] = useState(10);
  const [showCustomRecurrence, setShowCustomRecurrence] = useState(false);

  // Navigation handlers
  const handlePrev = () => {
    const d = new Date(currentDate);
    if (viewMode === 'month' || (viewMode === 'agenda' && agendaFilter === 'month')) {
      d.setMonth(d.getMonth() - 1);
    } else if (viewMode === 'week') {
      d.setDate(d.getDate() - 7);
    } else {
      d.setMonth(d.getMonth() - 1);
      if (viewMode === 'agenda' && agendaFilter !== 'month') {
        setAgendaFilter('month');
      }
    }
    setCurrentDate(d);
  };

  const handleNext = () => {
    const d = new Date(currentDate);
    if (viewMode === 'month' || (viewMode === 'agenda' && agendaFilter === 'month')) {
      d.setMonth(d.getMonth() + 1);
    } else if (viewMode === 'week') {
      d.setDate(d.getDate() + 7);
    } else {
      d.setMonth(d.getMonth() + 1);
      if (viewMode === 'agenda' && agendaFilter !== 'month') {
        setAgendaFilter('month');
      }
    }
    setCurrentDate(d);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Filtered Events (by Category and Participant) with Recurrence Expansion
  const filteredEvents = useMemo(() => {
    // Horizon: from 6 months before current date to 13 months after current date
    const windowStart = new Date(currentDate.getFullYear(), currentDate.getMonth() - 6, 1);
    const windowEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 13, 0, 23, 59, 59);

    const expanded = expandCalendarEvents(calendarEvents, windowStart, windowEnd);

    return expanded.filter((evt) => {
      if (selectedCategoryFilter !== 'all' && evt.categoryId !== selectedCategoryFilter) return false;
      if (selectedParticipantFilter !== 'all' && !evt.participantIds.includes(selectedParticipantFilter)) return false;
      return true;
    }).sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
  }, [calendarEvents, selectedCategoryFilter, selectedParticipantFilter, currentDate]);

  // Agenda Timeframe Filtered Events (specifically separating upcoming from past)
  const agendaEvents = useMemo(() => {
    const nowMs = Date.now();

    return filteredEvents.filter((evt) => {
      const eventEndDate = new Date(evt.endAt || evt.startAt);
      const effectiveEndMs = evt.allDay
        ? new Date(new Date(evt.endAt || evt.startAt).getFullYear(), new Date(evt.endAt || evt.startAt).getMonth(), new Date(evt.endAt || evt.startAt).getDate(), 23, 59, 59, 999).getTime()
        : eventEndDate.getTime();

      const isUpcoming = effectiveEndMs >= nowMs;

      if (agendaFilter === 'upcoming') {
        return isUpcoming;
      }
      if (agendaFilter === 'past') {
        return !isUpcoming;
      }
      if (agendaFilter === 'month') {
        const evtStart = new Date(evt.startAt);
        return (
          evtStart.getFullYear() === currentDate.getFullYear() &&
          evtStart.getMonth() === currentDate.getMonth()
        );
      }
      return true;
    }).sort((a, b) => {
      if (agendaFilter === 'past') {
        return new Date(b.startAt).getTime() - new Date(a.startAt).getTime();
      }
      return new Date(a.startAt).getTime() - new Date(b.startAt).getTime();
    });
  }, [filteredEvents, agendaFilter, currentDate]);

  // Agenda Counts for Tabs
  const agendaCounts = useMemo(() => {
    const nowMs = Date.now();

    let upcoming = 0;
    let past = 0;
    let month = 0;

    filteredEvents.forEach((evt) => {
      const eventEndDate = new Date(evt.endAt || evt.startAt);
      const effectiveEndMs = evt.allDay
        ? new Date(new Date(evt.endAt || evt.startAt).getFullYear(), new Date(evt.endAt || evt.startAt).getMonth(), new Date(evt.endAt || evt.startAt).getDate(), 23, 59, 59, 999).getTime()
        : eventEndDate.getTime();

      const evtStart = new Date(evt.startAt);
      if (effectiveEndMs >= nowMs) {
        upcoming++;
      } else {
        past++;
      }
      if (
        evtStart.getFullYear() === currentDate.getFullYear() &&
        evtStart.getMonth() === currentDate.getMonth()
      ) {
        month++;
      }
    });

    return {
      upcoming,
      past,
      month,
      all: filteredEvents.length,
    };
  }, [filteredEvents, currentDate]);

  // Week calculation
  const weekDays = useMemo(() => {
    const startOfWeek = new Date(currentDate);
    const day = startOfWeek.getDay(); // 0 is Sunday
    // Get Monday as start of week
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
    startOfWeek.setDate(diff);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const nextDay = new Date(startOfWeek);
      nextDay.setDate(startOfWeek.getDate() + i);
      days.push(nextDay);
    }
    return days;
  }, [currentDate]);

  // Month grid calculation using local dates (preventing timezone shifting)
  const monthGridDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const startingDayOfWeek = firstDay.getDay(); // 0 is Sun
    const totalDaysInMonth = lastDay.getDate();

    const days: { date: Date; isCurrentMonth: boolean; dateStr: string }[] = [];

    // Previous month filler days
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, prevMonthLastDay - i);
      days.push({
        date: d,
        isCurrentMonth: false,
        dateStr: toLocalDateStr(d),
      });
    }

    // Current month days
    for (let i = 1; i <= totalDaysInMonth; i++) {
      const d = new Date(year, month, i);
      days.push({
        date: d,
        isCurrentMonth: true,
        dateStr: toLocalDateStr(d),
      });
    }

    // Next month filler days to complete rows of 7
    const remaining = 35 - days.length > 0 ? 35 - days.length : 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(year, month + 1, i);
      days.push({
        date: d,
        isCurrentMonth: false,
        dateStr: toLocalDateStr(d),
      });
    }

    return days;
  }, [currentDate]);

  // Header Title
  const formattedHeaderTitle = useMemo(() => {
    if (viewMode === 'month') {
      return currentDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
    }
    if (viewMode === 'week') {
      const start = weekDays[0];
      const end = weekDays[6];
      if (start.getMonth() === end.getMonth()) {
        return `${start.toLocaleString('en-US', { month: 'short' })} ${start.getDate()} – ${end.getDate()}, ${start.getFullYear()}`;
      }
      return `${start.toLocaleString('en-US', { month: 'short' })} ${start.getDate()} – ${end.toLocaleString('en-US', { month: 'short' })} ${end.getDate()}, ${end.getFullYear()}`;
    }
    if (agendaFilter === 'upcoming') {
      return 'Upcoming Agenda';
    }
    if (agendaFilter === 'past') {
      return 'Past Agenda Records';
    }
    if (agendaFilter === 'month') {
      return `Agenda (${currentDate.toLocaleString('en-US', { month: 'short', year: 'numeric' })})`;
    }
    return 'All Scheduled Events';
  }, [viewMode, currentDate, weekDays, agendaFilter]);

  // Handle Start Date change with automatic end date validation/adjustment (maintains duration like Google Calendar)
  const handleStartDateChange = (newStart: string) => {
    setEventStartDate(newStart);
    const startMs = new Date(newStart).getTime();
    const prevStartMs = new Date(eventStartDate).getTime();
    const prevEndMs = new Date(eventEndDate).getTime();

    if (isNaN(startMs)) return;

    // Calculate existing duration (defaults to 1 hour if invalid or zero)
    const existingDurationMs = (!isNaN(prevStartMs) && !isNaN(prevEndMs) && prevEndMs > prevStartMs)
      ? prevEndMs - prevStartMs
      : 60 * 60 * 1000;

    // Automatically shift the End Date by the same duration
    const autoEnd = new Date(startMs + existingDurationMs);
    setEventEndDate(toLocalDatetimeInput(autoEnd));
    setDateError(null);
  };

  // Handle End Date change with validation
  const handleEndDateChange = (newEnd: string) => {
    setEventEndDate(newEnd);
    const startMs = new Date(eventStartDate).getTime();
    const endMs = new Date(newEnd).getTime();

    if (!isNaN(startMs) && !isNaN(endMs) && endMs <= startMs) {
      setDateError('End date & time must be after the start date & time.');
    } else {
      setDateError(null);
    }
  };

  // Toggle a day of week for custom recurrence
  const toggleCustomDayOfWeek = (dayIdx: number) => {
    setCustomDaysOfWeek((prev) =>
      prev.includes(dayIdx)
        ? (prev.length > 1 ? prev.filter((d) => d !== dayIdx) : prev)
        : [...prev, dayIdx].sort()
    );
  };

  // Handle recurrence frequency change from dropdown
  const handleRecurrenceFreqChange = (freq: RecurrenceFrequency) => {
    setRecurrenceFreq(freq);
    if (freq === 'custom') {
      setShowCustomRecurrence(true);
    } else if (freq === 'weekly') {
      const d = new Date(eventStartDate);
      const day = !isNaN(d.getTime()) ? d.getDay() : 1;
      setCustomDaysOfWeek([day]);
      setShowCustomRecurrence(false);
    } else {
      setShowCustomRecurrence(false);
    }
  };

  // Handle Event Modal Open (Create or Edit)
  const handleOpenEventModal = (
    evt?: CalendarEvent,
    defaultDateStr?: string,
    scope: 'all_events' | 'this_event' = 'all_events'
  ) => {
    setDateError(null);
    setEditRecurringScope(scope);
    setShowCustomRecurrence(false);

    if (evt) {
      setEventTitle(evt.title);
      setEventCategoryId(evt.categoryId);
      setEventStartDate(toLocalDatetimeInput(evt.startAt));
      setEventEndDate(toLocalDatetimeInput(evt.endAt));
      setEventAllDay(evt.allDay);
      setEventLocation(evt.location || '');
      setEventMeetingUrl(evt.meetingUrl || '');
      setEventDescription(evt.description || '');
      setEventParticipantIds(evt.participantIds);
      setEditingEvent(evt);

      if (scope === 'this_event') {
        // A single overridden instance is a one-off event detached from repeating rules
        setRecurrenceFreq('none');
      } else if (evt.recurrence && evt.recurrence.frequency !== 'none') {
        setRecurrenceFreq(evt.recurrence.frequency);
        setCustomInterval(evt.recurrence.interval || 1);
        setCustomDaysOfWeek(evt.recurrence.daysOfWeek || [new Date(evt.startAt).getDay()]);
        setCustomEndType(evt.recurrence.endType || 'never');
        setCustomEndDate(evt.recurrence.endDate || '');
        setCustomCount(evt.recurrence.count || 10);
      } else {
        setRecurrenceFreq('none');
      }
    } else {
      const baseDate = defaultDateStr || toLocalDateStr(new Date());
      const start = `${baseDate}T10:00`;
      const end = `${baseDate}T11:00`;
      setEventTitle('');
      setEventCategoryId(calendarCategories[0]?.id || 'cat_meeting');
      setEventStartDate(start);
      setEventEndDate(end);
      setEventAllDay(false);
      setEventLocation('');
      setEventMeetingUrl('');
      setEventDescription('');
      setEventParticipantIds([currentUser.id]);
      setEditingEvent(null);
      setRecurrenceFreq('none');
      setCustomInterval(1);
      setCustomUnit('week');
      setCustomDaysOfWeek([new Date().getDay()]);
      setCustomEndType('never');
      setCustomEndDate('');
      setCustomCount(10);
    }
    setIsEventModalOpen(true);
  };

  // Duplicate Event Handler (Google Calendar style)
  const handleDuplicateEvent = (evt: CalendarEvent) => {
    setSelectedDetailEvent(null);
    setDateError(null);
    setEventTitle(`Copy of ${evt.title}`);
    setEventCategoryId(evt.categoryId);
    setEventStartDate(toLocalDatetimeInput(evt.startAt));
    setEventEndDate(toLocalDatetimeInput(evt.endAt));
    setEventAllDay(evt.allDay);
    setEventLocation(evt.location || '');
    setEventMeetingUrl(evt.meetingUrl || '');
    setEventDescription(evt.description || '');
    setEventParticipantIds([...evt.participantIds]);
    setRecurrenceFreq(evt.recurrence?.frequency || 'none');
    if (evt.recurrence) {
      setCustomInterval(evt.recurrence.interval || 1);
      setCustomDaysOfWeek(evt.recurrence.daysOfWeek || [new Date(evt.startAt).getDay()]);
      setCustomEndType(evt.recurrence.endType || 'never');
      setCustomEndDate(evt.recurrence.endDate || '');
      setCustomCount(evt.recurrence.count || 10);
    }
    setEditingEvent(null); // Fresh create mode with prefilled values
    setIsEventModalOpen(true);
  };

  // Check if an event is recurring (master or virtual occurrence or override)
  const isEventRecurring = (evt: CalendarEvent) => {
    return Boolean(
      (evt.recurrence && evt.recurrence.frequency !== 'none') ||
      evt.recurringEventId ||
      evt.id.includes('__occ_')
    );
  };

  // Initiate Edit: if recurring, prompt user for scope (this event vs all events)
  const handleInitiateEdit = (evt: CalendarEvent) => {
    if (isEventRecurring(evt)) {
      setRecurringEditTarget(evt);
    } else {
      handleOpenEventModal(evt, undefined, 'all_events');
    }
  };

  const handleProceedEditRecurring = (scope: 'this_event' | 'all_events') => {
    if (!recurringEditTarget) return;
    const target = recurringEditTarget;
    setRecurringEditTarget(null);
    setSelectedDetailEvent(null);

    if (scope === 'all_events') {
      const masterId = target.recurringEventId || target.id.split('__occ_')[0];
      const masterEvent = calendarEvents.find((e) => e.id === masterId) || target;
      handleOpenEventModal(masterEvent, undefined, 'all_events');
    } else {
      handleOpenEventModal(target, undefined, 'this_event');
    }
  };

  // Initiate Delete: if recurring, prompt user for scope (this event vs all events)
  const handleInitiateDelete = (evt: CalendarEvent) => {
    if (isEventRecurring(evt)) {
      setRecurringDeleteTarget(evt);
    } else {
      setEventToDelete(evt);
    }
  };

  const handleProceedDeleteRecurring = (scope: 'this_event' | 'all_events' | 'this_and_following') => {
    if (!recurringDeleteTarget) return;
    const target = recurringDeleteTarget;
    const masterId = target.recurringEventId || target.id.split('__occ_')[0];
    const occDateStr = toLocalDateStr(new Date(target.startAt));

    setRecurringDeleteTarget(null);
    if (selectedDetailEvent?.id === target.id) {
      setSelectedDetailEvent(null);
    }

    if (scope === 'this_event') {
      deleteRecurringOccurrence(masterId, occDateStr);
      showToast(`Removed occurrence on ${occDateStr}`);
    } else if (scope === 'this_and_following') {
      deleteRecurringFromDate(masterId, occDateStr);
      showToast(`Deleted "${target.title}" from ${occDateStr} onwards`);
    } else {
      deleteCalendarEvent(masterId);
      showToast(`Deleted recurring series "${target.title}"`);
    }
  };

  // Confirm delete handler for standard non-recurring events
  const handleConfirmDelete = () => {
    if (!eventToDelete) return;
    const title = eventToDelete.title;
    deleteCalendarEvent(eventToDelete.id);
    if (selectedDetailEvent?.id === eventToDelete.id) {
      setSelectedDetailEvent(null);
    }
    setEventToDelete(null);
    showToast(`Event "${title}" deleted`);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim()) return;

    // Strict validation: End datetime must be greater than Start datetime
    const startMs = new Date(eventStartDate).getTime();
    const endMs = new Date(eventEndDate).getTime();

    if (isNaN(startMs) || isNaN(endMs)) {
      setDateError('Please enter valid start and end dates.');
      return;
    }

    if (endMs <= startMs) {
      setDateError('End date & time must be strictly after the start date & time.');
      return;
    }

    setDateError(null);

    // Build recurrence rule if active
    let ruleToSave: RecurrenceRule | undefined = undefined;
    if (recurrenceFreq !== 'none') {
      ruleToSave = {
        frequency: recurrenceFreq,
        interval: recurrenceFreq === 'custom' ? customInterval : 1,
        daysOfWeek: (recurrenceFreq === 'weekly' || recurrenceFreq === 'custom')
          ? customDaysOfWeek
          : undefined,
        endType: customEndType,
        endDate: customEndType === 'until_date' ? customEndDate : undefined,
        count: customEndType === 'count' ? customCount : undefined,
      };
    }

    if (editingEvent) {
      if (editRecurringScope === 'this_event') {
        // Single occurrence override
        const masterId = editingEvent.recurringEventId || editingEvent.id.split('__occ_')[0];
        const occDateStr = toLocalDateStr(new Date(editingEvent.startAt));

        // 1. Mark this specific occurrence date as an exception on the master series
        const masterEvent = calendarEvents.find((e) => e.id === masterId);
        if (masterEvent) {
          const currentExceptions = masterEvent.exceptionDates || [];
          if (!currentExceptions.includes(occDateStr)) {
            updateCalendarEvent(masterId, {
              exceptionDates: [...currentExceptions, occDateStr],
            });
          }
        }

        // 2. Create decoupled single-occurrence override event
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
          recurringEventId: masterId,
          originalStartTime: editingEvent.originalStartTime || editingEvent.startAt,
        });

        showToast(`Updated this occurrence of "${eventTitle.trim()}"`);
      } else {
        // All events in series or master event update
        const masterId = editingEvent.recurringEventId || editingEvent.id.split('__occ_')[0];
        updateCalendarEvent(masterId, {
          title: eventTitle.trim(),
          categoryId: eventCategoryId,
          startAt: new Date(eventStartDate).toISOString(),
          endAt: new Date(eventEndDate).toISOString(),
          allDay: eventAllDay,
          location: eventLocation.trim() || undefined,
          meetingUrl: eventMeetingUrl.trim() || undefined,
          description: eventDescription.trim() || undefined,
          participantIds: eventParticipantIds,
          recurrence: ruleToSave,
        });
        showToast(`Event "${eventTitle.trim()}" updated`);
      }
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
        recurrence: ruleToSave,
      });
      showToast(
        ruleToSave
          ? `Recurring event "${eventTitle.trim()}" scheduled`
          : `Event "${eventTitle.trim()}" scheduled`
      );
    }
    setIsEventModalOpen(false);
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    createCalendarCategory(newCatName.trim(), newCatColor);
    showToast(`Category "${newCatName.trim()}" added`);
    setNewCatName('');
  };

  const handleStartEditCategory = (cat: CalendarCategory) => {
    setEditingCategoryId(cat.id);
    setEditCatName(cat.name);
    setEditCatColor(cat.colour);
  };

  const handleSaveEditCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategoryId || !editCatName.trim()) return;
    updateCalendarCategory(editingCategoryId, {
      name: editCatName.trim(),
      colour: editCatColor,
    });
    showToast(`Category updated`);
    setEditingCategoryId(null);
  };

  const toggleParticipant = (userId: string) => {
    setEventParticipantIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  // Format date time helper for Google Calendar style display
  const formatEventDateTime = (startIso: string, endIso: string, allDay: boolean) => {
    const s = new Date(startIso);
    const e = new Date(endIso);

    const weekdayStr = s.toLocaleDateString('en-US', { weekday: 'long' });
    const monthDayYear = s.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

    if (allDay) {
      return {
        dateStr: `${weekdayStr}, ${monthDayYear}`,
        timeStr: 'All day',
        durationStr: null,
      };
    }

    const startTimeStr = s.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    const endTimeStr = e.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

    // Duration in minutes
    const diffMin = Math.round((e.getTime() - s.getTime()) / (1000 * 60));
    let durationStr: string | null = null;
    if (diffMin > 0) {
      const hours = Math.floor(diffMin / 60);
      const mins = diffMin % 60;
      if (hours > 0 && mins > 0) durationStr = `${hours} hr ${mins} min`;
      else if (hours > 0) durationStr = `${hours} hr${hours > 1 ? 's' : ''}`;
      else durationStr = `${mins} min`;
    }

    const sameDay = s.toDateString() === e.toDateString();

    if (sameDay) {
      return {
        dateStr: `${weekdayStr}, ${monthDayYear}`,
        timeStr: `${startTimeStr} – ${endTimeStr}`,
        durationStr,
      };
    } else {
      const endMonthDay = e.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return {
        dateStr: `${s.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${startTimeStr} – ${endMonthDay}, ${endTimeStr}`,
        timeStr: `${startTimeStr} – ${endTimeStr}`,
        durationStr,
      };
    }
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
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Shared calendar for synchronized team meetings, track trials, demonstration deadlines, and reviews.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Category manager accessible to everyone */}
            <button
              onClick={() => setIsCategoryModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 shadow-xs transition-all cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Categories</span>
            </button>

            <button
              onClick={() => handleOpenEventModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs hover:shadow transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Event</span>
            </button>
          </div>
        </div>

        {/* View Switcher, Date Navigation & Filters */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 mb-6 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
          
          {/* Left: View Mode Toggle */}
          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-lg text-xs w-full md:w-auto">
            <button
              onClick={() => setViewMode('agenda')}
              className={`flex-1 md:flex-initial px-3 py-1.5 rounded-md font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'agenda'
                  ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Agenda</span>
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`flex-1 md:flex-initial px-3 py-1.5 rounded-md font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'week'
                  ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              <span>Week</span>
            </button>
            <button
              onClick={() => setViewMode('month')}
              className={`flex-1 md:flex-initial px-3 py-1.5 rounded-md font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                viewMode === 'month'
                  ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Month</span>
            </button>
          </div>

          {/* Center: Dynamic Date Navigator */}
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              title="Previous"
              className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="text-xs font-bold text-zinc-900 dark:text-white px-2 min-w-[150px] text-center">
              {formattedHeaderTitle}
            </span>

            <button
              onClick={handleNext}
              title="Next"
              className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              onClick={handleToday}
              className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
            >
              Today
            </button>
          </div>

          {/* Right: Filter Dropdowns */}
          <div className="flex items-center gap-2 w-full md:w-auto text-xs">
            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="w-full md:w-auto px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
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
              className="w-full md:w-auto px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-hidden"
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

        {/* 1. View Mode: AGENDA LIST VIEW */}
        {viewMode === 'agenda' && (
          <div className="space-y-3">
            {/* Agenda View Timeframe Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-zinc-200/80 dark:border-zinc-800/80">
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 text-xs">
                <button
                  onClick={() => setAgendaFilter('upcoming')}
                  className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    agendaFilter === 'upcoming'
                      ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <span>Upcoming</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    agendaFilter === 'upcoming'
                      ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300'
                      : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300'
                  }`}>
                    {agendaCounts.upcoming}
                  </span>
                </button>

                <button
                  onClick={() => setAgendaFilter('month')}
                  className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    agendaFilter === 'month'
                      ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <span>This Month ({currentDate.toLocaleString('en-US', { month: 'short' })})</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    agendaFilter === 'month'
                      ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300'
                      : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300'
                  }`}>
                    {agendaCounts.month}
                  </span>
                </button>

                <button
                  onClick={() => setAgendaFilter('past')}
                  className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    agendaFilter === 'past'
                      ? 'bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <span>Past Records</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    agendaFilter === 'past'
                      ? 'bg-zinc-200 dark:bg-zinc-600 text-zinc-800 dark:text-zinc-200'
                      : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300'
                  }`}>
                    {agendaCounts.past}
                  </span>
                </button>

                <button
                  onClick={() => setAgendaFilter('all')}
                  className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    agendaFilter === 'all'
                      ? 'bg-white dark:bg-zinc-700 text-blue-600 dark:text-blue-300 shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <span>All</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    agendaFilter === 'all'
                      ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300'
                      : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300'
                  }`}>
                    {agendaCounts.all}
                  </span>
                </button>
              </div>

              <div className="text-xs text-zinc-500 dark:text-zinc-400 hidden sm:block">
                Showing {agendaEvents.length} event{agendaEvents.length !== 1 ? 's' : ''}
              </div>
            </div>

            {agendaEvents.length === 0 ? (
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-10 text-center">
                <CalendarIcon className="w-10 h-10 text-zinc-300 dark:text-zinc-600 mx-auto mb-2" />
                <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                  {agendaFilter === 'upcoming'
                    ? 'No upcoming events scheduled'
                    : agendaFilter === 'past'
                    ? 'No past events found'
                    : agendaFilter === 'month'
                    ? `No events scheduled in ${currentDate.toLocaleString('en-US', { month: 'long', year: 'numeric' })}`
                    : 'No scheduled events found'}
                </h3>
                <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                  {agendaFilter === 'upcoming'
                    ? "You're all caught up! Check the 'Past Records' or 'All' tab to review previous events, or schedule a new one."
                    : 'There are no events matching your active filters.'}
                </p>
                <div className="flex items-center justify-center gap-2 mt-4">
                  {agendaFilter === 'upcoming' && agendaCounts.past > 0 && (
                    <button
                      onClick={() => setAgendaFilter('past')}
                      className="px-3.5 py-1.5 border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-lg text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-700 cursor-pointer"
                    >
                      View Past Records ({agendaCounts.past})
                    </button>
                  )}
                  <button
                    onClick={() => handleOpenEventModal()}
                    className="px-3.5 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 cursor-pointer"
                  >
                    Schedule New Event
                  </button>
                </div>
              </div>
            ) : (
              agendaEvents.map((evt) => {
                const category = calendarCategories.find((c) => c.id === evt.categoryId) || {
                  name: 'General',
                  colour: '#3B82F6',
                };
                const participants = users.filter((u) => evt.participantIds.includes(u.id));
                const startDate = new Date(evt.startAt);
                const endDate = new Date(evt.endAt);

                // Timing calculation relative to current time and today
                const anchorToday = new Date();
                const startOfAnchor = new Date(anchorToday.getFullYear(), anchorToday.getMonth(), anchorToday.getDate()).getTime();
                const endOfAnchor = startOfAnchor + 24 * 60 * 60 * 1000 - 1;
                const startOfTomorrow = endOfAnchor + 1;
                const endOfTomorrow = startOfTomorrow + 24 * 60 * 60 * 1000 - 1;

                const startMs = startDate.getTime();
                const endMs = endDate.getTime();
                const nowMs = Date.now();
                const effectiveEndMs = evt.allDay
                  ? new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 23, 59, 59, 999).getTime()
                  : (endMs || startMs);

                const isPast = effectiveEndMs < nowMs;
                const isNow = !isPast && startMs <= nowMs && effectiveEndMs >= nowMs;
                const isToday = !isPast && !isNow && startMs >= startOfAnchor && startMs <= endOfAnchor;
                const isTomorrow = !isPast && startMs >= startOfTomorrow && startMs <= endOfTomorrow;

                return (
                  <div
                    key={evt.id}
                    onClick={() => setSelectedDetailEvent(evt)}
                    className={`group bg-white dark:bg-zinc-900 border rounded-2xl p-4 shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer ${
                      isPast
                        ? 'border-zinc-200/70 dark:border-zinc-800/70 opacity-85 hover:opacity-100 hover:border-zinc-400 dark:hover:border-zinc-600'
                        : (isNow || isToday)
                        ? 'border-blue-300 dark:border-blue-700/80 ring-1 ring-blue-500/20 bg-blue-50/10 hover:border-blue-400 dark:hover:border-blue-500'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-blue-300 dark:hover:border-blue-600'
                    }`}
                  >
                    {/* Left Date Ribbon + Title */}
                    <div className="flex items-start gap-3.5 flex-1 min-w-0">
                      {/* Date Badge (Uses local date values) */}
                      <div className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl border shrink-0 text-center transition-colors ${
                        isNow || isToday
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : isPast
                          ? 'bg-zinc-100 dark:bg-zinc-800/60 border-zinc-200 dark:border-zinc-700 text-zinc-500'
                          : 'bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 group-hover:border-blue-400 dark:group-hover:border-blue-500'
                      }`}>
                        <span className={`text-[10px] font-bold uppercase ${isNow || isToday ? 'text-blue-100' : 'text-blue-600 dark:text-blue-400'}`}>
                          {startDate.toLocaleString('en-US', { month: 'short' })}
                        </span>
                        <span className={`text-lg font-extrabold leading-none ${isNow || isToday ? 'text-white' : 'text-zinc-900 dark:text-white'}`}>
                          {startDate.getDate()}
                        </span>
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          {/* Relative Timing Pill */}
                          {isNow && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white shadow-2xs">
                              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                              NOW
                            </span>
                          )}
                          {isToday && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-600 text-white shadow-2xs">
                              TODAY
                            </span>
                          )}
                          {isTomorrow && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300">
                              TOMORROW
                            </span>
                          )}
                          {isPast && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                              CONCLUDED
                            </span>
                          )}

                          {/* Recurrence Pill Badge */}
                          {isEventRecurring(evt) && (
                            <span
                              title={formatRecurrenceRule(evt.recurrence, evt.startAt)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                            >
                              <RotateCcw className="w-2.5 h-2.5 text-blue-500" />
                              <span>Repeats</span>
                            </span>
                          )}

                          {/* Category Badge with visible text and color badge */}
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white shadow-2xs"
                            style={{ backgroundColor: category.colour }}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-white" />
                            {category.name}
                          </span>

                          <span className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {evt.allDay
                              ? 'All Day'
                              : `${startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                          </span>
                        </div>

                        <h3 className={`text-sm font-bold leading-snug transition-colors ${
                          isPast
                            ? 'text-zinc-700 dark:text-zinc-300 group-hover:text-zinc-900 dark:group-hover:text-white'
                            : 'text-zinc-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400'
                        }`}>
                          {evt.title}
                        </h3>

                        {evt.description && (
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed line-clamp-2">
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
                            <span
                              onClick={(e) => {
                                e.stopPropagation();
                                window.open(evt.meetingUrl, '_blank');
                              }}
                              className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium cursor-pointer"
                            >
                              <Video className="w-3 h-3 text-blue-500 shrink-0" />
                              <span>Join Meeting Call</span>
                            </span>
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

                      {/* Action Menu (Quick icons) */}
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => handleDuplicateEvent(evt)}
                          title="Duplicate event"
                          className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleInitiateEdit(evt)}
                          title="Edit event"
                          className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleInitiateDelete(evt)}
                          title="Delete event"
                          className="p-1.5 text-zinc-400 hover:text-rose-600 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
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
        )}

        {/* 2. View Mode: WEEK VIEW */}
        {viewMode === 'week' && (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-xs overflow-x-auto">
            <div className="min-w-[760px]">
              <div className="grid grid-cols-7 gap-2">
                {weekDays.map((d, index) => {
                  const dateStr = toLocalDateStr(d);
                  const dayEvents = filteredEvents.filter((e) => getEventLocalDateStr(e.startAt) === dateStr);
                  const isToday = toLocalDateStr(d) === toLocalDateStr(new Date());

                  return (
                    <div
                      key={index}
                      className={`flex flex-col min-h-[420px] rounded-xl border p-2.5 transition-all ${
                        isToday
                          ? 'border-blue-500 bg-blue-50/20 dark:bg-blue-950/20'
                          : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50'
                      }`}
                    >
                      {/* Column Header */}
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-200 dark:border-zinc-800">
                        <div>
                          <div className="text-[11px] font-bold uppercase text-zinc-500 dark:text-zinc-400">
                            {d.toLocaleString('en-US', { weekday: 'short' })}
                          </div>
                          <div className={`text-base font-extrabold ${isToday ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-900 dark:text-white'}`}>
                            {d.getDate()}
                          </div>
                        </div>

                        <button
                          onClick={() => handleOpenEventModal(undefined, dateStr)}
                          title={`Schedule event for ${dateStr}`}
                          className="p-1 rounded-md text-zinc-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Day's Event Cards */}
                      <div className="space-y-2 flex-1">
                        {dayEvents.length === 0 ? (
                          <div className="h-full flex items-center justify-center text-[10px] text-zinc-400 italic">
                            No events
                          </div>
                        ) : (
                          dayEvents.map((evt) => {
                            const cat = calendarCategories.find((c) => c.id === evt.categoryId);
                            const startTime = new Date(evt.startAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                            return (
                              <div
                                key={evt.id}
                                onClick={() => setSelectedDetailEvent(evt)}
                                className="group p-2.5 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shadow-2xs hover:shadow-md hover:border-blue-400 dark:hover:border-blue-500 cursor-pointer transition-all"
                              >
                                <div className="flex items-center justify-between gap-1 mb-1.5">
                                  <span
                                    className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold text-white truncate max-w-[80px]"
                                    style={{ backgroundColor: cat?.colour || '#3B82F6' }}
                                  >
                                    {cat?.name || 'General'}
                                  </span>
                                  <span className="text-[9px] text-zinc-400 font-mono flex items-center gap-1">
                                    {isEventRecurring(evt) && (
                                      <span title={formatRecurrenceRule(evt.recurrence, evt.startAt)} className="inline-flex">
                                        <RotateCcw className="w-2.5 h-2.5 text-blue-500 shrink-0" />
                                      </span>
                                    )}
                                    <span>{evt.allDay ? 'All Day' : startTime}</span>
                                  </span>
                                </div>

                                <h4 className="text-xs font-bold text-zinc-900 dark:text-white leading-tight line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                                  {evt.title}
                                </h4>

                                {evt.location && (
                                  <div className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1 truncate flex items-center gap-1">
                                    <MapPin className="w-2.5 h-2.5 text-rose-500 shrink-0" />
                                    <span>{evt.location}</span>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 3. View Mode: MONTH GRID VIEW */}
        {viewMode === 'month' && (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-xs">
            <div className="grid grid-cols-7 gap-px bg-zinc-200 dark:bg-zinc-800 rounded-xl overflow-hidden text-xs">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="bg-zinc-100 dark:bg-zinc-850 p-2 text-center font-bold text-zinc-600 dark:text-zinc-400">
                  {d}
                </div>
              ))}

              {monthGridDays.map((cell, idx) => {
                const dayEvents = filteredEvents.filter((e) => getEventLocalDateStr(e.startAt) === cell.dateStr);
                const isToday = cell.dateStr === toLocalDateStr(new Date());

                return (
                  <div
                    key={idx}
                    className={`bg-white dark:bg-zinc-900 min-h-[95px] p-1.5 flex flex-col justify-between transition-colors ${
                      !cell.isCurrentMonth ? 'bg-zinc-50/50 dark:bg-zinc-950/40 text-zinc-300 dark:text-zinc-600' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[11px] font-bold ${isToday ? 'w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center' : cell.isCurrentMonth ? 'text-zinc-800 dark:text-zinc-200' : 'text-zinc-400'}`}>
                        {cell.date.getDate()}
                      </span>
                      {cell.isCurrentMonth && (
                        <button
                          onClick={() => handleOpenEventModal(undefined, cell.dateStr)}
                          title={`Schedule event for ${cell.dateStr}`}
                          className="opacity-0 hover:opacity-100 text-zinc-400 hover:text-blue-600 p-0.5 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    <div className="space-y-1 mt-1">
                      {dayEvents.map((e) => {
                        const cat = calendarCategories.find((c) => c.id === e.categoryId);
                        return (
                          <div
                            key={e.id}
                            onClick={() => setSelectedDetailEvent(e)}
                            className="p-1 rounded-md text-[10px] font-medium text-white truncate cursor-pointer hover:opacity-90 shadow-2xs transition-all hover:scale-[1.02] flex items-center gap-1"
                            style={{ backgroundColor: cat?.colour || '#3B82F6' }}
                            title={`${e.title} (${cat?.name || 'General'})${isEventRecurring(e) ? ' • ' + formatRecurrenceRule(e.recurrence, e.startAt) : ''}`}
                          >
                            {isEventRecurring(e) && (
                              <RotateCcw className="w-2.5 h-2.5 shrink-0 opacity-80" />
                            )}
                            <span className="truncate">{e.title}</span>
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

      {/* 4. GOOGLE CALENDAR STYLE EVENT DETAILS MODAL */}
      {selectedDetailEvent && (() => {
        const cat = calendarCategories.find((c) => c.id === selectedDetailEvent.categoryId) || {
          name: 'General',
          colour: '#3B82F6',
        };
        const dt = formatEventDateTime(selectedDetailEvent.startAt, selectedDetailEvent.endAt, selectedDetailEvent.allDay);
        const participants = users.filter((u) => selectedDetailEvent.participantIds.includes(u.id));

        return (
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
            onClick={() => setSelectedDetailEvent(null)}
          >
            <div
              className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Google Calendar Top Action Bar */}
              <div className="flex items-center justify-between px-5 pt-4 pb-2 bg-zinc-50/70 dark:bg-zinc-850/70 border-b border-zinc-100 dark:border-zinc-800">
                {/* Category Pill Tag on Left */}
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full shrink-0 shadow-xs"
                    style={{ backgroundColor: cat.colour }}
                  />
                  <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                    {cat.name}
                  </span>
                </div>

                {/* Google Calendar Action Icons on Top Right: Edit, Duplicate, Delete, Close */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setSelectedDetailEvent(null);
                      handleInitiateEdit(selectedDetailEvent);
                    }}
                    title="Edit event"
                    className="p-2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white rounded-full hover:bg-zinc-200/70 dark:hover:bg-zinc-700/70 transition-all cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDuplicateEvent(selectedDetailEvent)}
                    title="Duplicate event"
                    className="p-2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white rounded-full hover:bg-zinc-200/70 dark:hover:bg-zinc-700/70 transition-all cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => {
                      setSelectedDetailEvent(null);
                      handleInitiateDelete(selectedDetailEvent);
                    }}
                    title="Delete event"
                    className="p-2 text-zinc-500 hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400 rounded-full hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <div className="w-px h-4 bg-zinc-200 dark:bg-zinc-700 mx-1" />

                  <button
                    onClick={() => setSelectedDetailEvent(null)}
                    title="Close"
                    className="p-2 text-zinc-400 hover:text-zinc-700 dark:text-zinc-200 rounded-full hover:bg-zinc-200/70 dark:hover:bg-zinc-700/70 transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
                {/* Title & Accent Color */}
                <div className="flex items-start gap-3.5">
                  <div
                    className="w-4 h-4 rounded-md mt-1.5 shrink-0 shadow-sm"
                    style={{ backgroundColor: cat.colour }}
                  />
                  <div className="flex-1 min-w-0">
                    <h2 className="text-xl font-bold text-zinc-900 dark:text-white leading-tight">
                      {selectedDetailEvent.title}
                    </h2>
                    <div className="flex items-center gap-2 mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 flex-wrap">
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">{dt.dateStr}</span>
                      <span>•</span>
                      <span>{dt.timeStr}</span>
                      {dt.durationStr && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                          {dt.durationStr}
                        </span>
                      )}
                    </div>

                    {/* Google Calendar Style Recurrence Description Row */}
                    {isEventRecurring(selectedDetailEvent) && (
                      <div className="flex items-center gap-1.5 mt-2.5 px-2.5 py-1 rounded-lg bg-blue-50/80 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800/60 text-xs font-semibold w-fit">
                        <RotateCcw className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span>Repeats: {formatRecurrenceRule(selectedDetailEvent.recurrence, selectedDetailEvent.startAt)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Google Meet / Video Call Button (If URL present) */}
                {selectedDetailEvent.meetingUrl && (
                  <div className="ml-7 flex items-center gap-2">
                    <a
                      href={selectedDetailEvent.meetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs hover:shadow transition-all"
                    >
                      <Video className="w-4 h-4" />
                      <span>Join with Video Call</span>
                      <ExternalLink className="w-3 h-3 opacity-70" />
                    </a>

                    <button
                      type="button"
                      onClick={() => {
                        if (selectedDetailEvent.meetingUrl) {
                          navigator.clipboard.writeText(selectedDetailEvent.meetingUrl);
                          setCopiedLink(true);
                          setTimeout(() => setCopiedLink(false), 2000);
                        }
                      }}
                      className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      title="Copy meeting link"
                    >
                      {copiedLink ? <CopyCheck className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span className="text-[11px]">{copiedLink ? 'Copied!' : 'Copy link'}</span>
                    </button>
                  </div>
                )}

                {/* Location */}
                {selectedDetailEvent.location && (
                  <div className="flex items-start gap-3.5">
                    <MapPin className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                    <div className="text-xs text-zinc-800 dark:text-zinc-200 font-medium leading-relaxed">
                      {selectedDetailEvent.location}
                    </div>
                  </div>
                )}

                {/* Description / Agenda */}
                {selectedDetailEvent.description && (
                  <div className="flex items-start gap-3.5">
                    <AlignLeft className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
                    <div className="flex-1 bg-zinc-50 dark:bg-zinc-800/60 rounded-xl p-3 border border-zinc-100 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed">
                      {selectedDetailEvent.description}
                    </div>
                  </div>
                )}

                {/* Participants List */}
                <div className="flex items-start gap-3.5">
                  <Users className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-zinc-900 dark:text-white">
                        {participants.length} Guest{participants.length !== 1 ? 's' : ''} / Participants
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {participants.map((p) => {
                        const isSelf = p.id === currentUser.id;
                        return (
                          <div
                            key={p.id}
                            className="flex items-center justify-between p-2 rounded-xl bg-zinc-50 dark:bg-zinc-850/70 border border-zinc-100 dark:border-zinc-800 text-xs"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-6 h-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px] overflow-hidden shrink-0">
                                {p.avatarUrl ? (
                                  <img src={p.avatarUrl} alt={p.name} className="w-full h-full object-cover" />
                                ) : (
                                  p.name.charAt(0)
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-zinc-900 dark:text-white truncate">
                                  {p.name} {isSelf && <span className="text-[10px] font-normal text-blue-600 dark:text-blue-400">(You)</span>}
                                </p>
                                <p className="text-[10px] text-zinc-400 truncate">{p.email || `${p.name.toLowerCase().replace(/\s+/g, '.')}@tum-create.edu.sg`}</p>
                              </div>
                            </div>

                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-200/70 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 font-medium shrink-0">
                              {ROLE_LABELS[p.role]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        );
      })()}

      {/* 5A. GOOGLE CALENDAR STYLE EDIT RECURRING EVENT DIALOG */}
      {recurringEditTarget && (
        <div
          className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setRecurringEditTarget(null)}
        >
          <div
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl animate-in zoom-in-95 duration-150 relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-inner">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  Edit recurring event
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                  {recurringEditTarget.title}
                </p>
              </div>
            </div>

            <p className="text-xs text-zinc-600 dark:text-zinc-400 mb-4 leading-relaxed">
              Would you like to edit only this occurrence or the entire recurring series?
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleProceedEditRecurring('this_event')}
                className="w-full text-left p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 transition-all cursor-pointer group"
              >
                <div className="text-xs font-bold text-zinc-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                  This event
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Only modify this specific occurrence ({new Date(recurringEditTarget.startAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleProceedEditRecurring('all_events')}
                className="w-full text-left p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 transition-all cursor-pointer group"
              >
                <div className="text-xs font-bold text-zinc-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                  All events
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Update all future and past occurrences in this series
                </div>
              </button>
            </div>

            <div className="flex justify-end mt-5 pt-3 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setRecurringEditTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5B. GOOGLE CALENDAR STYLE DELETE RECURRING EVENT DIALOG */}
      {recurringDeleteTarget && (
        <div
          className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setRecurringDeleteTarget(null)}
        >
          <div
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl animate-in zoom-in-95 duration-150 relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 shadow-inner">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  Delete recurring event
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                  {recurringDeleteTarget.title}
                </p>
              </div>
            </div>

            <p className="text-xs text-zinc-600 dark:text-zinc-400 mb-4 leading-relaxed">
              Would you like to delete only this occurrence or the entire recurring series?
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleProceedDeleteRecurring('this_event')}
                className="w-full text-left p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 hover:border-rose-500 hover:bg-rose-50/40 dark:hover:bg-rose-950/30 transition-all cursor-pointer group"
              >
                <div className="text-xs font-bold text-zinc-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400">
                  This event
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Only remove this specific date ({new Date(recurringDeleteTarget.startAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleProceedDeleteRecurring('this_and_following')}
                className="w-full text-left p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 hover:border-rose-500 hover:bg-rose-50/40 dark:hover:bg-rose-950/30 transition-all cursor-pointer group"
              >
                <div className="text-xs font-bold text-zinc-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400">
                  This and following events
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Remove from {new Date(recurringDeleteTarget.startAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} onwards
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleProceedDeleteRecurring('all_events')}
                className="w-full text-left p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 hover:border-rose-500 hover:bg-rose-50/40 dark:hover:bg-rose-950/30 transition-all cursor-pointer group"
              >
                <div className="text-xs font-bold text-rose-600 dark:text-rose-400">
                  All events
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Permanently delete the entire recurring series
                </div>
              </button>
            </div>

            <div className="flex justify-end mt-5 pt-3 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setRecurringDeleteTarget(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. CUSTOM DELETE CONFIRMATION DIALOG */}
      {eventToDelete && (
        <div
          className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setEventToDelete(null)}
        >
          <div
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 duration-150 relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 shadow-inner">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                  Delete Event?
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                  Are you sure you want to delete this event? This action will remove it from all participants' schedules.
                </p>

                {/* Event Preview Card */}
                <div className="mt-3.5 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/80">
                  <h4 className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                    {eventToDelete.title}
                  </h4>
                  <div className="flex items-center gap-2 mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                    <Clock className="w-3 h-3 text-zinc-400 shrink-0" />
                    <span>
                      {new Date(eventToDelete.startAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      {' · '}
                      {eventToDelete.allDay
                        ? 'All Day'
                        : new Date(eventToDelete.startAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setEventToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs hover:shadow transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Event</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. TOASTBOX NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-70 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-2xl text-xs font-semibold animate-in slide-in-from-bottom-3 duration-200 border border-zinc-800 dark:border-zinc-200">
          <Check className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="ml-2 p-0.5 text-zinc-400 hover:text-white dark:hover:text-zinc-900 rounded cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 7. SCHEDULE / EDIT EVENT MODAL */}
      {isEventModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                {editingEvent ? 'Edit Event' : 'Schedule New Event'}
              </h3>
              <button
                onClick={() => setIsEventModalOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              All workspace members can schedule, update, or reorganize project calendar events.
            </p>

            <form onSubmit={handleSaveEvent} className="space-y-3.5">
              {/* Form Validation Alert */}
              {dateError && (
                <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-center gap-2 animate-in fade-in duration-150">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
                  <span className="font-medium">{dateError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Event Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="e.g. Ascon SCA Masking Security Review"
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
                    Start Date & Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={eventStartDate}
                    onChange={(e) => handleStartDateChange(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    End Date & Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={eventEndDate}
                    min={eventStartDate}
                    onChange={(e) => handleEndDateChange(e.target.value)}
                    className={`w-full text-xs px-3 py-2 rounded-lg border bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 ${
                      dateError
                        ? 'border-red-500 focus:ring-red-500'
                        : 'border-zinc-300 dark:border-zinc-700 focus:ring-blue-500'
                    }`}
                  />
                </div>
              </div>

              {/* Single Occurrence Scope Alert */}
              {editingEvent && editRecurringScope === 'this_event' && (
                <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs flex items-center gap-2">
                  <RotateCcw className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                  <span>
                    Editing <strong>only this occurrence</strong> ({new Date(eventStartDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}). Future and past events in the series will remain unchanged.
                  </span>
                </div>
              )}

              {/* All Day Checkbox & Repeat Selector Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <label className="flex items-center gap-2 cursor-pointer select-none pt-1">
                  <input
                    type="checkbox"
                    checked={eventAllDay}
                    onChange={(e) => setEventAllDay(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded border-zinc-300 dark:border-zinc-700 focus:ring-blue-500 cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    All-day event
                  </span>
                </label>

                {editRecurringScope !== 'this_event' && (
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1 flex items-center gap-1">
                      <RotateCcw className="w-3 h-3 text-blue-500" />
                      <span>Repeat</span>
                    </label>
                    <select
                      value={recurrenceFreq}
                      onChange={(e) => handleRecurrenceFreqChange(e.target.value as RecurrenceFrequency)}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    >
                      {getPresetOptions(eventStartDate).map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.value === 'custom' && recurrenceFreq === 'custom'
                            ? `Custom: ${formatRecurrenceRule({
                                frequency: 'custom',
                                interval: customInterval,
                                daysOfWeek: customDaysOfWeek,
                                endType: customEndType,
                                endDate: customEndDate,
                                count: customCount,
                              }, eventStartDate)}`
                            : opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Custom Recurrence Panel */}
              {editRecurringScope !== 'this_event' && (recurrenceFreq === 'custom' || showCustomRecurrence) && (
                <div className="p-3.5 rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 space-y-3 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      Custom Recurrence
                    </span>
                    {recurrenceFreq !== 'custom' && (
                      <button
                        type="button"
                        onClick={() => setShowCustomRecurrence(false)}
                        className="text-[11px] font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                      >
                        Close
                      </button>
                    )}
                  </div>

                  {/* Repeat every N [days / weeks / months] */}
                  <div className="flex items-center gap-2 text-xs flex-wrap">
                    <span className="text-zinc-700 dark:text-zinc-300 font-medium">Repeat every</span>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={customInterval}
                      onChange={(e) => setCustomInterval(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-14 px-2 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-center font-bold text-xs text-zinc-900 dark:text-white"
                    />
                    <select
                      value={customUnit}
                      onChange={(e) => {
                        const unit = e.target.value as 'day' | 'week' | 'month';
                        setCustomUnit(unit);
                        if (unit === 'day') setRecurrenceFreq('daily');
                        else if (unit === 'week') setRecurrenceFreq('custom');
                        else if (unit === 'month') setRecurrenceFreq('monthly');
                      }}
                      className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold text-zinc-900 dark:text-white"
                    >
                      <option value="day">{customInterval === 1 ? 'day' : 'days'}</option>
                      <option value="week">{customInterval === 1 ? 'week' : 'weeks'}</option>
                      <option value="month">{customInterval === 1 ? 'month' : 'months'}</option>
                    </select>
                  </div>

                  {/* Day of week toggles (when week is active) */}
                  {customUnit === 'week' && (
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
                        Repeat on
                      </label>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((dayChar, dayIdx) => {
                          const isSelected = customDaysOfWeek.includes(dayIdx);
                          return (
                            <button
                              type="button"
                              key={dayIdx}
                              onClick={() => toggleCustomDayOfWeek(dayIdx)}
                              className={`w-7 h-7 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                                isSelected
                                  ? 'bg-blue-600 text-white shadow-xs'
                                  : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 hover:border-blue-400'
                              }`}
                            >
                              {dayChar}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Ends Condition */}
                  <div className="space-y-1.5 pt-2 border-t border-zinc-200/60 dark:border-zinc-800">
                    <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                      Ends
                    </label>
                    <div className="space-y-2 text-xs">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="radio"
                          name="recurrenceEnd"
                          checked={customEndType === 'never'}
                          onChange={() => setCustomEndType('never')}
                          className="text-blue-600 cursor-pointer"
                        />
                        <span className="text-zinc-700 dark:text-zinc-300">Never</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="radio"
                          name="recurrenceEnd"
                          checked={customEndType === 'until_date'}
                          onChange={() => setCustomEndType('until_date')}
                          className="text-blue-600 cursor-pointer"
                        />
                        <span className="text-zinc-700 dark:text-zinc-300">On date</span>
                        <input
                          type="date"
                          disabled={customEndType !== 'until_date'}
                          value={customEndDate}
                          onChange={(e) => setCustomEndDate(e.target.value)}
                          className="px-2 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs bg-white dark:bg-zinc-800 disabled:opacity-50 text-zinc-900 dark:text-white"
                        />
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="radio"
                          name="recurrenceEnd"
                          checked={customEndType === 'count'}
                          onChange={() => setCustomEndType('count')}
                          className="text-blue-600 cursor-pointer"
                        />
                        <span className="text-zinc-700 dark:text-zinc-300">After</span>
                        <input
                          type="number"
                          min={1}
                          max={999}
                          disabled={customEndType !== 'count'}
                          value={customCount}
                          onChange={(e) => setCustomCount(Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-16 px-2 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs text-center bg-white dark:bg-zinc-800 disabled:opacity-50 font-bold text-zinc-900 dark:text-white"
                        />
                        <span className="text-zinc-700 dark:text-zinc-300">occurrences</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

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
                        className={`flex items-center gap-2 p-2 rounded-lg border text-xs text-left transition-all cursor-pointer ${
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
                  className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={Boolean(dateError)}
                  className={`px-4 py-2 text-xs font-semibold text-white rounded-lg shadow-xs transition-all ${
                    dateError
                      ? 'bg-zinc-400 cursor-not-allowed opacity-60'
                      : 'bg-blue-600 hover:bg-blue-700 cursor-pointer'
                  }`}
                >
                  {editingEvent ? 'Save Changes' : 'Schedule Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. CATEGORY MANAGER MODAL */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-5 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-base font-bold text-zinc-900 dark:text-white">
                Manage Calendar Categories
              </h3>
              <button
                onClick={() => {
                  setIsCategoryModalOpen(false);
                  setEditingCategoryId(null);
                }}
                className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              Configure event categories and visual accent colours for the shared workspace.
            </p>

            {/* Category List with In-place Editing */}
            <div className="space-y-2 mb-4 max-h-56 overflow-y-auto">
              {calendarCategories.map((cat) => {
                const isEditingThis = editingCategoryId === cat.id;

                if (isEditingThis) {
                  return (
                    <form
                      key={cat.id}
                      onSubmit={handleSaveEditCategory}
                      className="p-2.5 rounded-xl border border-blue-500 bg-blue-50/40 dark:bg-blue-950/40 space-y-2 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          required
                          value={editCatName}
                          onChange={(e) => setEditCatName(e.target.value)}
                          className="flex-1 text-xs px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white"
                        />
                        <input
                          type="color"
                          value={editCatColor}
                          onChange={(e) => setEditCatColor(e.target.value)}
                          className="w-8 h-8 p-0.5 rounded-lg border cursor-pointer shrink-0"
                        />
                      </div>
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingCategoryId(null)}
                          className="px-2.5 py-1 rounded text-[11px] text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-2.5 py-1 rounded text-[11px] font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </form>
                  );
                }

                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-850 text-xs hover:border-zinc-300 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-3.5 h-3.5 rounded-full shadow-2xs shrink-0" style={{ backgroundColor: cat.colour }} />
                      <span className="font-semibold text-zinc-900 dark:text-white">{cat.name}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-zinc-400 font-mono">{cat.colour}</span>
                      <button
                        onClick={() => handleStartEditCategory(cat)}
                        className="p-1 text-zinc-400 hover:text-blue-600 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 cursor-pointer"
                        title="Edit category"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add New Category Form */}
            <form onSubmit={handleAddCategory} className="space-y-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
              <h4 className="text-xs font-bold text-zinc-900 dark:text-white">Add New Category</h4>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="e.g. Demonstration / Tape-out"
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
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs cursor-pointer"
                >
                  Add
                </button>
              </div>
            </form>

            <div className="flex justify-end mt-4">
              <button
                onClick={() => {
                  setIsCategoryModalOpen(false);
                  setEditingCategoryId(null);
                }}
                className="px-3.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 rounded-lg cursor-pointer"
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
