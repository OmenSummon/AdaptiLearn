import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Clock,
  FileText,
  Flag,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { SEM4_MOCK_TEST_BANK } from '../data/mockTestBank';
import { useApp } from '../context/AppContext';

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MockTestRunner: React.FC = () => {
  const { recordQuizOutcome } = useApp();

  const [durationMin, setDurationMin] = useState(10);
  const [subjectScope, setSubjectScope] = useState<string>('all');
  const [started, setStarted] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [timeLeft, setTimeLeft] = useState(600);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [masteryResult, setMasteryResult] = useState<{ previousMastery: number; newMastery: number; subjectCode: string } | null>(null);

  const questions = useMemo(() => {
    if (subjectScope === 'all') return SEM4_MOCK_TEST_BANK;
    return SEM4_MOCK_TEST_BANK.filter((q) => q.subjectCode === subjectScope);
  }, [subjectScope]);

  const finishTest = useCallback(
    (wasTimeout = false) => {
      if (submitted) return;
      setSubmitted(true);
      setTimedOut(wasTimeout);

      const correctCount = questions.filter((q) => answers[q.id] === q.correctOptionIndex).length;
      const total = Math.max(1, questions.length);
      const scorePercent = Math.round((correctCount / total) * 100);
      const deltaPoints = Math.round((scorePercent - 50) * 0.4);
      const primary = questions[0] ?? SEM4_MOCK_TEST_BANK[0];

      const outcome = recordQuizOutcome(primary.subjectId, primary.unitId, deltaPoints, {
        subjectId: primary.subjectId,
        subjectCode: subjectScope === 'all' ? 'SEM4-MOCK' : primary.subjectCode,
        mode: 'mock-test',
        totalQuestions: questions.length,
        correctCount,
        partialCount: 0,
        scorePercent,
        difficultyPath: questions.map((q) => q.difficulty),
      });

      setMasteryResult({
        ...outcome,
        subjectCode: subjectScope === 'all' ? 'SEM4 Core' : primary.subjectCode,
      });
    },
    [submitted, questions, answers, recordQuizOutcome, subjectScope]
  );

  // Live countdown timer with automatic submission at 00:00
  useEffect(() => {
    if (!started || submitted) return;
    if (timeLeft <= 0) {
      finishTest(true);
      return;
    }
    const id = window.setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, submitted, timeLeft, finishTest]);

  const startMockTest = () => {
    setAnswers({});
    setFlagged({});
    setCurrentIdx(0);
    setSubmitted(false);
    setTimedOut(false);
    setMasteryResult(null);
    setTimeLeft(durationMin * 60);
    setStarted(true);
  };

  const toggleFlag = (qId: string) => {
    setFlagged((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  if (!started) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Semester 4 Past-Paper Mock Test</h2>
            <p className="mt-1 text-xs text-slate-600">
              Timed simulation across JISU R23 End-Sem style questions (YCA4001 DBMS, YCA4002 Java, YCA4003 COA, YMT4001 Numerical Analysis) with question navigator, flag-for-review, and auto-submit.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="mock-subject-select" className="text-xs font-semibold text-slate-700">
              Paper Scope
            </label>
            <select
              id="mock-subject-select"
              value={subjectScope}
              onChange={(e) => setSubjectScope(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800"
            >
              <option value="all">Full Sem 4 Combined Paper ({SEM4_MOCK_TEST_BANK.length} Qs)</option>
              <option value="YCA4001">YCA4001 — Database Management System</option>
              <option value="YCA4002">YCA4002 — Programming with Java</option>
              <option value="YCA4003">YCA4003 — Computer Organization &amp; Architecture</option>
              <option value="YMT4001">YMT4001 — Numerical Analysis</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="mock-duration-select" className="text-xs font-semibold text-slate-700">
              Timer Duration
            </label>
            <select
              id="mock-duration-select"
              value={durationMin}
              onChange={(e) => setDurationMin(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800"
            >
              <option value={1}>1 min (Quick auto-submit demo)</option>
              <option value={10}>10 min (Standard sprint)</option>
              <option value={20}>20 min (Relaxed paper)</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={startMockTest}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800"
        >
          <Clock className="h-4 w-4" />
          Begin Timed Mock Test
        </button>
      </section>
    );
  }

  if (submitted) {
    const correctCount = questions.filter((q) => answers[q.id] === q.correctOptionIndex).length;
    const scorePct = Math.round((correctCount / Math.max(1, questions.length)) * 100);

    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Mock Test Results {timedOut && <span className="ml-1 rounded bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">Auto-submitted on timeout</span>}
              </h2>
              <p className="text-xs text-slate-600">
                Scored <strong>{correctCount} / {questions.length} ({scorePct}%)</strong> · Updated mastery state live.
              </p>
            </div>
          </div>

          {masteryResult && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-center">
              <span className="block text-[10px] font-semibold uppercase text-emerald-700">
                {masteryResult.subjectCode} Mastery
              </span>
              <span className="font-mono text-lg font-bold text-emerald-900">
                {masteryResult.previousMastery}% → {masteryResult.newMastery}%
              </span>
            </div>
          )}
        </div>

        <div className="space-y-3">
          {questions.map((q, idx) => {
            const picked = answers[q.id];
            const isCorrect = picked === q.correctOptionIndex;
            const tutorPrompt = `Explain why the answer to this ${q.subjectCode} past-paper question is "${q.options?.[q.correctOptionIndex ?? 0]}": ${q.prompt}`;

            return (
              <div
                key={q.id}
                className={`rounded-xl border p-4 space-y-2 ${
                  isCorrect ? 'border-emerald-200 bg-emerald-50/40' : 'border-rose-200 bg-rose-50/40'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-slate-700">
                    Q{idx + 1} · {q.subjectCode} · {q.paperYear} · {q.citationLabel}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                      isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {isCorrect ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                    {isCorrect ? 'Correct' : picked === undefined ? 'Unanswered' : 'Incorrect'}
                  </span>
                </div>

                <p className="text-sm font-medium text-slate-900">{q.prompt}</p>
                <p className="text-xs text-slate-700">
                  <strong>Correct Answer:</strong> {q.options?.[q.correctOptionIndex ?? 0]} — {q.explanation}
                </p>

                {!isCorrect && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rose-200/70 pt-2">
                    <span className="text-[11px] text-rose-800">
                      {picked !== undefined
                        ? q.distractorFeedback?.find((d) => d.optionIndex === picked)?.feedback ?? 'Review the cited syllabus excerpt.'
                        : 'Question left blank before submission.'}
                    </span>
                    <Link
                      to={`/tutor?subject=${encodeURIComponent(q.subjectId)}&page=${q.pdfPage}&prompt=${encodeURIComponent(tutorPrompt)}&autoSend=1`}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700"
                    >
                      <BrainCircuit className="h-3.5 w-3.5" />
                      Explain with Tutor
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={startMockTest}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retake Mock Test
          </button>
        </div>
      </section>
    );
  }

  const currentQ = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const flaggedCount = Object.values(flagged).filter(Boolean).length;
  const isUrgent = timeLeft <= 60;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Main Question Panel */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono font-bold text-slate-800">
              Q{currentIdx + 1} / {questions.length}
            </span>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-800 border border-amber-200">
              {currentQ.paperYear}
            </span>
            <span className="font-mono text-[11px] text-indigo-600">{currentQ.citationLabel}</span>
          </div>

          <button
            type="button"
            onClick={() => toggleFlag(currentQ.id)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              flagged[currentQ.id]
                ? 'border-amber-400 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            {flagged[currentQ.id] ? 'Flagged' : 'Flag for Review'}
          </button>
        </div>

        <h2 className="text-lg font-semibold leading-snug text-slate-900">{currentQ.prompt}</h2>

        <div className="space-y-2.5">
          {currentQ.options?.map((opt, idx) => {
            const selected = answers[currentQ.id] === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: idx }))}
                className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition ${
                  selected
                    ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-100'
                    : 'border-slate-200 bg-white hover:border-indigo-300'
                }`}
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current font-mono text-[11px] font-bold">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Previous
          </button>

          {currentIdx + 1 < questions.length ? (
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Next
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => finishTest(false)}
              className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Submit Paper
            </button>
          )}
        </div>
      </section>

      {/* Right Timer & Navigator Sidebar */}
      <aside className="space-y-4 lg:col-span-4">
        <div
          className={`rounded-2xl border p-4 text-center shadow-xs ${
            isUrgent ? 'border-rose-300 bg-rose-50' : 'border-slate-200 bg-white'
          }`}
        >
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Time Remaining
          </span>
          <div className={`mt-1 flex items-center justify-center gap-2 font-mono text-3xl font-bold ${isUrgent ? 'text-rose-600' : 'text-slate-900'}`}>
            <Clock className="h-6 w-6" />
            {formatClock(timeLeft)}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">Auto-submits at 00:00</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900">Question Navigator</span>
            <span className="font-mono text-[11px] text-slate-500">
              {answeredCount}/{questions.length} done
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isCur = idx === currentIdx;
              const isAns = answers[q.id] !== undefined;
              const isFlg = Boolean(flagged[q.id]);

              let btnCls = 'border-slate-200 bg-slate-50 text-slate-600';
              if (isFlg) btnCls = 'border-amber-400 bg-amber-100 text-amber-900';
              else if (isAns) btnCls = 'border-emerald-300 bg-emerald-100 text-emerald-800';
              if (isCur) btnCls += ' ring-2 ring-indigo-500 ring-offset-1';

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`flex h-9 items-center justify-center rounded-lg border font-mono text-xs font-bold transition ${btnCls}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-2.5 text-[10px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded bg-emerald-200" /> Answered ({answeredCount})
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded bg-amber-200" /> Flagged ({flaggedCount})
            </span>
          </div>

          <button
            type="button"
            onClick={() => finishTest(false)}
            className="w-full rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Submit Mock Test Now
          </button>
        </div>
      </aside>
    </div>
  );
};
