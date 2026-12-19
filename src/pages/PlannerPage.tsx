import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { SEMESTER_META } from '../data/bcaSyllabus';
import { useApp } from '../context/AppContext';
import { getSubjectMasteryAvg } from '../utils/adaptive';

const FOCUS_STYLES = {
  Remediation: 'border-rose-200 bg-rose-50 text-rose-700',
  'Exam Revision': 'border-amber-200 bg-amber-50 text-amber-800',
  'Core Practice': 'border-indigo-200 bg-indigo-50 text-indigo-700',
  'Spaced Recall': 'border-emerald-200 bg-emerald-50 text-emerald-700',
};

export const PlannerPage: React.FC = () => {
  const {
    state,
    activeProfile,
    updateExamDate,
    regenerateStudyPlan,
    toggleStudySessionDone,
    showToast,
  } = useApp();

  const semSubjects = useMemo(
    () => state.subjects.filter((s) => s.semester === state.activeSemester && s.type === 'Theory'),
    [state.subjects, state.activeSemester]
  );

  const activeSemMeta = SEMESTER_META.find((m) => m.semester === state.activeSemester) ?? SEMESTER_META[3];

  const groupedByDay = useMemo(() => {
    const groups = new Map<number, typeof state.studyPlan>();
    for (const session of state.studyPlan) {
      const list = groups.get(session.dayIndex) ?? [];
      list.push(session);
      groups.set(session.dayIndex, list);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0] - b[0]);
  }, [state.studyPlan]);

  const todaySessions = useMemo(
    () => state.studyPlan.filter((s) => s.dayIndex === 0),
    [state.studyPlan]
  );

  const completedCount = state.studyPlan.filter((s) => s.completed).length;
  const totalMinutes = state.studyPlan.reduce((acc, s) => acc + s.durationMinutes, 0);

  const sendReminderTest = async () => {
    const pendingToday = todaySessions.filter((s) => !s.completed).length;
    const msg =
      pendingToday > 0
        ? `Reminder: ${pendingToday} study session(s) scheduled for Today.`
        : 'All Today study sessions are completed!';

    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        if (Notification.permission === 'granted') {
          new Notification('AdaptiLearn Study Reminder', { body: msg });
          showToast('Browser notification sent!');
          return;
        }
        if (Notification.permission !== 'denied') {
          const perm = await Notification.requestPermission();
          if (perm === 'granted') {
            new Notification('AdaptiLearn Study Reminder', { body: msg });
            showToast('Browser reminders enabled & test sent!');
            return;
          }
        }
      } catch {
        // Fallback to in-app toast cleanly
      }
    }
    showToast(msg);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-100">
              <Sparkles className="h-3 w-3" />
              Weighted by Mastery Gap &amp; Exam Date
            </span>
            <span className="text-xs text-slate-500">{activeProfile.label} · {activeSemMeta.label}</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Adaptive Study Planner</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Weekly schedule prioritizes low-mastery topics and upcoming exams automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={sendReminderTest}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Bell className="h-3.5 w-3.5 text-amber-600" />
            Test Reminder
          </button>
          <button
            type="button"
            onClick={regenerateStudyPlan}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Regenerate Weekly Plan
          </button>
        </div>
      </div>

      {/* Top row: Exam Dates Input + Today's Reminders */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Exam Dates ({activeSemMeta.label})</h2>
            <span className="text-xs text-slate-500">Edit dates, then click Regenerate</span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {semSubjects.map((subject) => {
              const entry = state.examSchedule.find((e) => e.subjectId === subject.id);
              const avg = getSubjectMasteryAvg(subject.id, state.masteryRecords);
              return (
                <div
                  key={subject.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[11px] font-semibold text-indigo-700">{subject.code}</span>
                    <p className="truncate text-xs font-medium text-slate-800" title={subject.title}>
                      {subject.title}
                    </p>
                    <span className={`text-[10px] font-semibold ${avg < 45 ? 'text-rose-600' : avg < 75 ? 'text-amber-700' : 'text-emerald-700'}`}>
                      Mastery: {avg}%
                    </span>
                  </div>
                  <input
                    type="date"
                    aria-label={`Exam date for ${subject.code}`}
                    value={entry?.examDate ?? ''}
                    onChange={(e) => updateExamDate(subject.id, e.target.value)}
                    className="shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-mono text-[11px] text-slate-800"
                  />
                </div>
              );
            })}
          </div>
        </section>

        {/* Reminders / Today Panel */}
        <section className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Bell className="h-4 w-4 text-amber-600" />
              Today’s Reminders
            </h2>
            <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200">
              {completedCount}/{state.studyPlan.length} week
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Total weekly allocation: <strong>{(totalMinutes / 60).toFixed(1)} hrs</strong>
          </p>

          <div className="mt-3 space-y-2">
            {todaySessions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => toggleStudySessionDone(s.id)}
                className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                  s.completed
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : 'border-amber-200 bg-white hover:border-indigo-300'
                }`}
              >
                {s.completed ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                )}
                <div className="min-w-0">
                  <p className={`truncate text-xs font-semibold ${s.completed ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                    {s.subjectCode} · {s.topic}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {s.durationMinutes} min · {s.focusType} · {s.masterySnapshot}% mastery
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* 7-Day Weekly Calendar Grid */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <CalendarDays className="h-4 w-4 text-indigo-600" />
          7-Day Adaptive Calendar
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {groupedByDay.map(([dayIdx, sessions]) => {
            const first = sessions[0];
            const isToday = dayIdx === 0;
            return (
              <div
                key={dayIdx}
                className={`flex flex-col rounded-2xl border p-3 ${
                  isToday ? 'border-indigo-300 bg-indigo-50/40' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-baseline justify-between border-b border-slate-100 pb-2">
                  <span className={`text-xs font-bold ${isToday ? 'text-indigo-700' : 'text-slate-800'}`}>
                    {first?.dayLabel}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">{first?.dateLabel}</span>
                </div>

                <div className="mt-2.5 flex-1 space-y-2">
                  {sessions.map((s) => (
                    <div
                      key={s.id}
                      className={`rounded-xl border p-2.5 transition ${
                        s.completed
                          ? 'border-emerald-200 bg-emerald-50/60 opacity-80'
                          : 'border-slate-200 bg-white hover:border-indigo-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="font-mono text-[10px] font-bold text-slate-700">
                          {s.subjectCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleStudySessionDone(s.id)}
                          aria-label={s.completed ? 'Mark incomplete' : 'Mark complete'}
                          className="text-slate-400 hover:text-emerald-600"
                        >
                          {s.completed ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Circle className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                      <p className={`mt-1 line-clamp-2 text-[11px] font-medium leading-snug ${s.completed ? 'line-through text-slate-500' : 'text-slate-800'}`}>
                        {s.topic}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
                        <span className={`rounded border px-1.5 py-0.5 text-[9px] font-semibold ${FOCUS_STYLES[s.focusType]}`}>
                          {s.focusType}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-slate-500">
                          <Clock className="h-2.5 w-2.5" />
                          {s.durationMinutes}m
                        </span>
                      </div>
                      <Link
                        to={`/tutor?subject=${encodeURIComponent(s.subjectId)}&prompt=${encodeURIComponent(`Help me review ${s.topic} in ${s.subjectCode}`)}`}
                        className="mt-1.5 inline-block text-[10px] font-semibold text-indigo-600 hover:text-indigo-800"
                      >
                        Open Tutor →
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
