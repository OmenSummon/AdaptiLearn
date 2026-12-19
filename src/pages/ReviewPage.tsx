import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  Layers,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import {
  getTodayISO,
  isCardDueTodayOrOverdue,
  previewSm2Interval,
} from '../data/flashcards';
import { useApp } from '../context/AppContext';
import type { Sm2Rating } from '../types';

const RATING_BUTTONS: Array<{
  id: Sm2Rating;
  label: string;
  classes: string;
}> = [
  { id: 'again', label: 'Again', classes: 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100' },
  { id: 'hard', label: 'Hard', classes: 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100' },
  { id: 'good', label: 'Good', classes: 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100' },
  { id: 'easy', label: 'Easy', classes: 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100' },
];

export const ReviewPage: React.FC = () => {
  const { state, dueFlashcardCount, reviewFlashcard } = useApp();
  const [filter, setFilter] = useState<'due' | 'all'>('due');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [flipped, setFlipped] = useState(false);

  const visibleCards = useMemo(() => {
    return state.flashcards
      .filter((c) => (filter === 'due' ? isCardDueTodayOrOverdue(c) : true))
      .filter((c) => (subjectFilter === 'all' ? true : c.subjectId === subjectFilter))
      .sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate));
  }, [state.flashcards, filter, subjectFilter]);

  const activeCard = visibleCards[0] ?? null;
  const todayISO = getTodayISO();

  const handleRate = (rating: Sm2Rating) => {
    if (!activeCard) return;
    reviewFlashcard(activeCard.id, rating);
    setFlipped(false);
  };

  const uniqueSubjects = useMemo(() => {
    const map = new Map<string, string>();
    state.flashcards.forEach((c) => map.set(c.subjectId, c.subjectCode));
    return Array.from(map.entries());
  }, [state.flashcards]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-100">
              <Sparkles className="h-3 w-3" />
              SM-2 Active Recall Scheduler
            </span>
            <span className="font-mono text-xs font-semibold text-rose-600">
              {dueFlashcardCount} due today
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Spaced Repetition Review</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Rate recall confidence to update next review date and SM-2 ease factor dynamically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => {
                setFilter('due');
                setFlipped(false);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                filter === 'due' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600'
              }`}
            >
              Due Queue ({dueFlashcardCount})
            </button>
            <button
              type="button"
              onClick={() => {
                setFilter('all');
                setFlipped(false);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                filter === 'all' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600'
              }`}
            >
              All Cards ({state.flashcards.length})
            </button>
          </div>
          <select
            aria-label="Filter flashcards by subject"
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setFlipped(false);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="all">All Subjects</option>
            {uniqueSubjects.map(([id, code]) => (
              <option key={id} value={id}>
                {code}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Active Flashcard Stage */}
      {activeCard ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-700">
                {activeCard.subjectCode}
              </span>
              <span className="font-medium text-indigo-700">{activeCard.citationLabel}</span>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px] text-slate-500">
              <span>EF: <strong className="text-slate-800">{activeCard.easeFactor.toFixed(2)}</strong></span>
              <span>Interval: <strong className="text-slate-800">{activeCard.intervalDays}d</strong></span>
              <span>Reps: <strong className="text-slate-800">{activeCard.repetitions}</strong></span>
            </div>
          </div>

          <div
            onClick={() => setFlipped((f) => !f)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setFlipped((f) => !f)}
            className={`flex min-h-56 cursor-pointer flex-col justify-center rounded-2xl border-2 p-6 text-center transition ${
              flipped
                ? 'border-indigo-300 bg-indigo-50/40'
                : 'border-dashed border-slate-300 bg-slate-50/70 hover:border-indigo-300'
            }`}
          >
            <span className="mx-auto mb-3 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 ring-1 ring-slate-200">
              <Layers className="h-3 w-3 text-indigo-600" />
              {flipped ? 'Model Answer' : activeCard.topic}
            </span>

            <p className={`mx-auto max-w-2xl leading-relaxed ${flipped ? 'text-sm font-medium text-slate-800' : 'text-lg font-semibold text-slate-900'}`}>
              {flipped ? activeCard.answer : activeCard.question}
            </p>

            <span className="mt-5 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-indigo-600">
              {flipped ? <RotateCw className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {flipped ? 'Click to flip back' : 'Click or press Space to reveal answer'}
            </span>
          </div>

          {flipped ? (
            <div className="space-y-2.5">
              <p className="text-center text-xs font-medium text-slate-500">
                How well did you recall this? (SM-2 previews next review interval)
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {RATING_BUTTONS.map((btn) => {
                  const previewDays = previewSm2Interval(activeCard, btn.id);
                  return (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => handleRate(btn.id)}
                      className={`flex flex-col items-center rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${btn.classes}`}
                    >
                      <span>{btn.label}</span>
                      <span className="mt-0.5 font-mono text-[10px] opacity-80">
                        in {previewDays}d
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between pt-1">
              <Link
                to={`/tutor?subject=${encodeURIComponent(activeCard.subjectId)}&page=${activeCard.pdfPage}`}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
              >
                Review source note (p. {activeCard.pdfPage})
              </Link>
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Reveal Answer
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-8 text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
          <h2 className="mt-3 text-base font-bold text-slate-900">All due flashcards reviewed!</h2>
          <p className="mt-1 text-xs text-slate-600">
            Switch to <strong>All Cards</strong> to browse upcoming SM-2 intervals or practice ahead.
          </p>
        </section>
      )}

      {/* Full Deck Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">Flashcard Schedule Overview</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Code</th>
                <th className="px-4 py-2.5">Topic</th>
                <th className="px-4 py-2.5">Next Review</th>
                <th className="px-4 py-2.5">Interval</th>
                <th className="px-4 py-2.5">Ease (EF)</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.flashcards.map((c) => {
                const isDue = c.nextReviewDate <= todayISO;
                const overdue = c.nextReviewDate < todayISO;
                return (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono font-semibold text-indigo-700">{c.subjectCode}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{c.topic}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">{c.nextReviewDate}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">{c.intervalDays}d</td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">{c.easeFactor.toFixed(2)}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          overdue
                            ? 'bg-rose-50 text-rose-700'
                            : isDue
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {overdue ? 'Overdue' : isDue ? 'Due Today' : 'Scheduled'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
