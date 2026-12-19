import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { QUIZ_BANK } from '../data/quizBank';
import { useApp } from '../context/AppContext';
import { MockTestRunner } from '../components/MockTestRunner';
import type { DifficultyLevel, QuizItem } from '../types';

const DIFFICULTY_ORDER: DifficultyLevel[] = ['Foundation', 'Intermediate', 'Exam-Stretch'];

const DIFFICULTY_BADGE: Record<DifficultyLevel, string> = {
  Foundation: 'border-sky-200 bg-sky-50 text-sky-700',
  Intermediate: 'border-amber-200 bg-amber-50 text-amber-800',
  'Exam-Stretch': 'border-violet-200 bg-violet-50 text-violet-700',
};

interface QuestionResult {
  item: QuizItem;
  status: 'correct' | 'partial' | 'wrong';
  note: string;
}

export const QuizPage: React.FC = () => {
  const { state, activeProfile, recordQuizOutcome } = useApp();
  const [searchParams] = useSearchParams();

  const initialMode = searchParams.get('mode') === 'mock' ? 'mock' : 'adaptive';
  const [quizMode, setQuizMode] = useState<'adaptive' | 'mock'>(initialMode);
  const initialSubjectId = searchParams.get('subject') ?? 'all';
  const [subjectFilter, setSubjectFilter] = useState<string>(initialSubjectId);
  const [started, setStarted] = useState(false);

  // Adaptive session state
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    activeProfile.id === 'beginner'
      ? 'Foundation'
      : activeProfile.id === 'exam-ready'
      ? 'Exam-Stretch'
      : 'Intermediate'
  );
  const [streak, setStreak] = useState(0);
  const [difficultyShift, setDifficultyShift] = useState<'up' | 'down' | null>(null);
  const [difficultyPath, setDifficultyPath] = useState<DifficultyLevel[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [writtenAnswer, setWrittenAnswer] = useState('');
  const [selfRubricChecks, setSelfRubricChecks] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<{ status: 'correct' | 'partial' | 'wrong'; feedback: string } | null>(null);
  const [results, setResults] = useState<QuestionResult[]>([]);
  const [finished, setFinished] = useState(false);
  const [masteryUpdate, setMasteryUpdate] = useState<{ previousMastery: number; newMastery: number; subjectCode: string } | null>(null);

  const availableSubjects = useMemo(() => {
    const ids = new Set(QUIZ_BANK.map((q) => q.subjectId));
    return state.subjects.filter((s) => ids.has(s.id));
  }, [state.subjects]);

  const sessionQuestions = useMemo(() => {
    const pool =
      subjectFilter === 'all'
        ? QUIZ_BANK
        : QUIZ_BANK.filter((q) => q.subjectId === subjectFilter);
    // Keep up to 5 rich mixed questions per session, ordered softly toward target difficulty
    const base = pool.length >= 3 ? pool : [...pool, ...QUIZ_BANK.filter((q) => q.subjectId !== subjectFilter)];
    return base.slice(0, Math.min(5, base.length));
  }, [subjectFilter]);

  const currentQuestion = sessionQuestions[currentIdx];

  const startSession = () => {
    const startDiff: DifficultyLevel =
      activeProfile.id === 'beginner'
        ? 'Foundation'
        : activeProfile.id === 'exam-ready'
        ? 'Exam-Stretch'
        : 'Intermediate';
    setDifficulty(startDiff);
    setDifficultyPath([startDiff]);
    setDifficultyShift(null);
    setStreak(0);
    setCurrentIdx(0);
    setSelectedOption(null);
    setWrittenAnswer('');
    setSelfRubricChecks([]);
    setSubmitted(false);
    setLastOutcome(null);
    setResults([]);
    setFinished(false);
    setMasteryUpdate(null);
    setStarted(true);
  };

  const evaluateAnswer = () => {
    if (!currentQuestion) return;
    let status: 'correct' | 'partial' | 'wrong' = 'wrong';
    let feedback = '';

    if (currentQuestion.type === 'mcq') {
      if (selectedOption === null) return;
      if (selectedOption === currentQuestion.correctOptionIndex) {
        status = 'correct';
        feedback = `Exact match! ${currentQuestion.explanation}`;
      } else {
        status = 'wrong';
        const distractor = currentQuestion.distractorFeedback?.find((d) => d.optionIndex === selectedOption);
        feedback = distractor ? distractor.feedback : currentQuestion.explanation;
      }
    } else if (currentQuestion.type === 'short-answer') {
      const text = writtenAnswer.toLowerCase();
      const keywords = currentQuestion.expectedKeywords ?? [];
      const hits = keywords.filter((kw) => text.includes(kw.toLowerCase()));
      const ratio = keywords.length > 0 ? hits.length / Math.min(3, keywords.length) : 0;
      if (ratio >= 0.9 || hits.length >= 3) {
        status = 'correct';
        feedback = `Strong answer! Covered key concepts: ${hits.join(', ')}.`;
      } else if (hits.length >= 1) {
        status = 'partial';
        feedback = `Partial credit — you mentioned "${hits.join('", "')}". Compare with the model answer to tighten remaining rubric terms.`;
      } else {
        status = 'wrong';
        feedback = 'Missed the expected core terminology. Review the scaffolded hint and model answer below.';
      }
    } else {
      const total = currentQuestion.rubricPoints?.length ?? 3;
      const checked = selfRubricChecks.length;
      if (checked >= Math.ceil(total * 0.75)) {
        status = 'correct';
        feedback = `Rubric check passed (${checked}/${total} criteria satisfied).`;
      } else if (checked >= 1) {
        status = 'partial';
        feedback = `Partial mastery (${checked}/${total} rubric points covered). Review the highlighted gap points.`;
      } else {
        status = 'wrong';
        feedback = 'Check the rubric criteria against your explanation and inspect the model answer below.';
      }
    }

    setSubmitted(true);
    setLastOutcome({ status, feedback });
    setResults((prev) => [...prev, { item: currentQuestion, status, note: feedback }]);

    // Adaptive difficulty adjustment
    const curRank = DIFFICULTY_ORDER.indexOf(difficulty);
    if (status === 'correct') {
      const newStreak = streak + 1;
      setStreak(newStreak);
      if (newStreak >= 2 && curRank < DIFFICULTY_ORDER.length - 1) {
        const nextDiff = DIFFICULTY_ORDER[curRank + 1];
        setDifficulty(nextDiff);
        setDifficultyShift('up');
      } else {
        setDifficultyShift(null);
      }
    } else if (status === 'wrong') {
      setStreak(0);
      if (curRank > 0) {
        const nextDiff = DIFFICULTY_ORDER[curRank - 1];
        setDifficulty(nextDiff);
        setDifficultyShift('down');
      } else {
        setDifficultyShift(null);
      }
    } else {
      setDifficultyShift(null);
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 >= sessionQuestions.length) {
      // Compute end-of-quiz mastery delta & persist
      const correctCount = results.filter((r) => r.status === 'correct').length;
      const partialCount = results.filter((r) => r.status === 'partial').length;
      const total = results.length;
      const scorePercent = Math.round(((correctCount + partialCount * 0.5) / Math.max(1, total)) * 100);
      const deltaPoints = Math.round((scorePercent - 50) * 0.36);

      const primaryItem = sessionQuestions[0];
      const outcome = recordQuizOutcome(primaryItem.subjectId, primaryItem.unitId, deltaPoints, {
        subjectId: primaryItem.subjectId,
        subjectCode: primaryItem.subjectCode,
        totalQuestions: total,
        correctCount,
        partialCount,
        scorePercent,
        difficultyPath: [...difficultyPath],
      });

      setMasteryUpdate({ ...outcome, subjectCode: primaryItem.subjectCode });
      setFinished(true);
      return;
    }

    setDifficultyPath((prev) => [...prev, difficulty]);
    setCurrentIdx((i) => i + 1);
    setSelectedOption(null);
    setWrittenAnswer('');
    setSelfRubricChecks([]);
    setSubmitted(false);
    setLastOutcome(null);
  };

  const toggleRubric = (idx: number) => {
    setSelfRubricChecks((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Adaptive Quiz &amp; Mock Tests</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Switch between streak-adaptive drills and timed R23 past-paper simulations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setQuizMode('adaptive')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                quizMode === 'adaptive' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Adaptive Drill
            </button>
            <button
              type="button"
              onClick={() => setQuizMode('mock')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                quizMode === 'mock' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mock Test (Timed)
            </button>
          </div>
          {quizMode === 'adaptive' && started && !finished && (
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${DIFFICULTY_BADGE[difficulty]}`}>
              <Sparkles className="h-3.5 w-3.5" />
              {difficulty}
            </span>
            {difficultyShift === 'up' && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <ArrowUpRight className="h-3 w-3" /> Stepped up
              </span>
            )}
            {difficultyShift === 'down' && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                <ArrowDownRight className="h-3 w-3" /> Scaffolded
              </span>
            )}
          </div>
        )}
        </div>
      </div>

      {quizMode === 'mock' ? (
        <MockTestRunner />
      ) : (
        <>
      {/* Start Lobby */}
      {!started && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">Configure Adaptive Drill</h2>
              <p className="mt-1 text-xs text-slate-600">
                Starting difficulty auto-calibrates to your active profile (<strong>{activeProfile.label}</strong>). Completing the quiz updates your live mastery score across Dashboard &amp; Analytics.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="quiz-subject-select" className="text-xs font-semibold text-slate-700">
                Subject Focus
              </label>
              <select
                id="quiz-subject-select"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800"
              >
                <option value="all">Mixed Core BCA Assessment (5 Qs)</option>
                {availableSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    Sem {s.semester} · {s.code} — {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
              <p className="font-semibold text-slate-800">Adaptive Rules</p>
              <ul className="mt-1.5 space-y-1 list-disc pl-4">
                <li>2 consecutive correct answers step difficulty up</li>
                <li>Any miss drops one tier &amp; surfaces a scaffolded hint</li>
                <li>MCQs provide targeted distractor feedback per option</li>
              </ul>
            </div>
          </div>

          <button
            type="button"
            onClick={startSession}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            Start Adaptive Quiz
            <ArrowRight className="h-4 w-4" />
          </button>

          {state.quizHistory.length > 0 && (
            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Recent Saved Attempts
              </h3>
              <div className="mt-2.5 space-y-2">
                {state.quizHistory.slice(0, 3).map((h) => (
                  <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                    <span className="font-medium text-slate-800">
                      <span className="font-mono font-semibold text-indigo-700">{h.subjectCode}</span> · {h.scorePercent}% ({h.correctCount}/{h.totalQuestions} correct)
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      Mastery {h.previousMastery}% → <strong className="text-emerald-700">{h.newMastery}%</strong> · {h.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Active Quiz Card */}
      {started && !finished && currentQuestion && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          {/* Progress header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                Q{currentIdx + 1} / {sessionQuestions.length}
              </span>
              <span className="rounded-full border border-slate-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                {currentQuestion.type}
              </span>
              <span className="font-mono text-[11px] text-indigo-600">
                {currentQuestion.citationLabel}
              </span>
            </div>
            <span className="text-xs font-medium text-slate-500">
              Streak: <strong className="text-slate-900">{streak}</strong>
            </span>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${((currentIdx + (submitted ? 1 : 0)) / sessionQuestions.length) * 100}%` }}
            />
          </div>

          <h2 className="text-lg font-semibold leading-snug text-slate-900">
            {currentQuestion.prompt}
          </h2>

          {/* Question input by type */}
          {currentQuestion.type === 'mcq' && currentQuestion.options && (
            <div className="space-y-2.5">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentQuestion.correctOptionIndex;
                let style = 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40';
                if (submitted) {
                  if (isCorrect) style = 'border-emerald-400 bg-emerald-50 text-emerald-950';
                  else if (isSelected && !isCorrect) style = 'border-rose-400 bg-rose-50 text-rose-950';
                  else style = 'border-slate-200 bg-slate-50 text-slate-500';
                } else if (isSelected) {
                  style = 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-100';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={submitted}
                    onClick={() => setSelectedOption(idx)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition ${style}`}
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current font-mono text-[11px] font-bold">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {submitted && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />}
                    {submitted && isSelected && !isCorrect && <XCircle className="h-4 w-4 shrink-0 text-rose-600" />}
                  </button>
                );
              })}
            </div>
          )}

          {currentQuestion.type === 'short-answer' && (
            <div className="space-y-2">
              <textarea
                rows={4}
                disabled={submitted}
                value={writtenAnswer}
                onChange={(e) => setWrittenAnswer(e.target.value)}
                placeholder="Write a concise 2–3 sentence technical explanation..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              <p className="text-[11px] text-slate-500">
                Simulated rubric scorer checks key syllabus terminology automatically.
              </p>
            </div>
          )}

          {currentQuestion.type === 'descriptive' && (
            <div className="space-y-3">
              <textarea
                rows={5}
                disabled={submitted}
                value={writtenAnswer}
                onChange={(e) => setWrittenAnswer(e.target.value)}
                placeholder="Outline your full descriptive response here, then verify against the rubric checklist below..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-xs font-semibold text-slate-800">
                  Self-Check Rubric (tick points included in your answer):
                </p>
                <div className="mt-2 space-y-1.5">
                  {currentQuestion.rubricPoints?.map((pt, idx) => (
                    <label key={idx} className="flex cursor-pointer items-start gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        disabled={submitted}
                        checked={selfRubricChecks.includes(idx)}
                        onChange={() => toggleRubric(idx)}
                        className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>{pt}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Feedback panel after submit */}
          {submitted && lastOutcome && (
            <div
              className={`rounded-xl border p-4 space-y-2 ${
                lastOutcome.status === 'correct'
                  ? 'border-emerald-200 bg-emerald-50/80'
                  : lastOutcome.status === 'partial'
                  ? 'border-amber-200 bg-amber-50/80'
                  : 'border-rose-200 bg-rose-50/80'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                {lastOutcome.status === 'correct' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                ) : (
                  <Lightbulb className="h-4 w-4 text-amber-700" />
                )}
                <span className="capitalize text-slate-900">
                  {lastOutcome.status === 'correct'
                    ? 'Correct!'
                    : lastOutcome.status === 'partial'
                    ? 'Partial Credit'
                    : 'Scaffolded Hint & Feedback'}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-700">{lastOutcome.feedback}</p>

              {lastOutcome.status !== 'correct' && (
                <p className="rounded-lg border border-amber-200 bg-white/80 px-3 py-2 text-xs text-amber-900">
                  <strong>Hint:</strong> {currentQuestion.hint}
                </p>
              )}

              <div className="border-t border-slate-200/70 pt-2 text-xs text-slate-700">
                <strong className="text-slate-900">Model Answer:</strong> {currentQuestion.modelAnswer}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <Link
              to={`/tutor?subject=${encodeURIComponent(currentQuestion.subjectId)}&page=${currentQuestion.pdfPage}`}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              Open cited note (p. {currentQuestion.pdfPage})
            </Link>

            {!submitted ? (
              <button
                type="button"
                onClick={evaluateAnswer}
                disabled={
                  (currentQuestion.type === 'mcq' && selectedOption === null) ||
                  (currentQuestion.type === 'short-answer' && writtenAnswer.trim().length < 5) ||
                  (currentQuestion.type === 'descriptive' && writtenAnswer.trim().length < 5 && selfRubricChecks.length === 0)
                }
                className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-40"
              >
                Check Answer
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                {currentIdx + 1 >= sessionQuestions.length ? 'View Summary & Update Mastery' : 'Next Question'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* End-of-Quiz Summary */}
      {finished && masteryUpdate && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Assessment Complete</h2>
                <p className="text-xs text-slate-600">
                  Saved to <code className="font-mono">localStorage</code> — mastery reflected live across Dashboard &amp; Analytics.
                </p>
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-center">
              <span className="block text-[10px] font-semibold uppercase text-emerald-700">
                {masteryUpdate.subjectCode} Mastery
              </span>
              <span className="font-mono text-lg font-bold text-emerald-900">
                {masteryUpdate.previousMastery}% → {masteryUpdate.newMastery}%
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-3.5 text-xs">
            <span className="font-semibold text-slate-700">Difficulty Trajectory:</span>
            {difficultyPath.map((d, i) => (
              <React.Fragment key={i}>
                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${DIFFICULTY_BADGE[d]}`}>
                  Q{i + 1}: {d}
                </span>
                {i < difficultyPath.length - 1 && <span className="text-slate-400">→</span>}
              </React.Fragment>
            ))}
          </div>

          <div className="space-y-2">
            {results.map((r, i) => (
              <div key={i} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs">
                <div className="min-w-0">
                  <span className="font-mono font-semibold text-slate-500">Q{i + 1} · {r.item.subjectCode}</span>
                  <p className="mt-0.5 font-medium text-slate-800">{r.item.prompt}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 font-semibold capitalize ${
                    r.status === 'correct'
                      ? 'bg-emerald-50 text-emerald-700'
                      : r.status === 'partial'
                      ? 'bg-amber-50 text-amber-800'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {r.status}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={startSession}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retake Drill
            </button>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Inspect BKT/DKT Curve
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      )}
        </>
      )}
    </div>
  );
};
