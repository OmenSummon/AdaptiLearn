import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  ClipboardCheck,
  Flame,
  Info,
  Layers,
  Megaphone,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getMasteryBand, SEMESTER_META } from '../data/bcaSyllabus';
import { useApp } from '../context/AppContext';
import { computeRecommendedActions, getSubjectMasteryAvg } from '../utils/adaptive';

const BAND_COLORS = {
  mastered: '#059669',
  developing: '#d97706',
  gap: '#e11d48',
};

export const DashboardPage: React.FC = () => {
  const { state, activeProfile, dueFlashcardCount } = useApp();
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'chart' | 'heatmap'>('chart');
  const [showFormula, setShowFormula] = useState(false);

  const activeSemMeta = SEMESTER_META.find((m) => m.semester === state.activeSemester) ?? SEMESTER_META[3];

  const semSubjects = useMemo(
    () => state.subjects.filter((s) => s.semester === state.activeSemester),
    [state.subjects, state.activeSemester]
  );

  const semUnits = useMemo(() => {
    return semSubjects.flatMap((subject) =>
      subject.units.map((unit) => {
        const rec = state.masteryRecords.find((r) => r.unitId === unit.id);
        const mastery = rec?.mastery ?? 50;
        return {
          subjectId: subject.id,
          subjectCode: subject.code,
          subjectTitle: subject.title,
          unitId: unit.id,
          unitNumber: unit.unitNumber,
          unitTitle: unit.title,
          shortLabel: `${subject.code} U${unit.unitNumber}`,
          mastery,
          band: getMasteryBand(mastery),
          pdfPage: unit.pdfPage,
          attempts: rec?.attempts ?? 0,
        };
      })
    );
  }, [semSubjects, state.masteryRecords]);

  const overallMastery = useMemo(() => {
    if (semUnits.length === 0) return 0;
    return Math.round(semUnits.reduce((sum, u) => sum + u.mastery, 0) / semUnits.length);
  }, [semUnits]);

  const overallProgramMastery = useMemo(() => {
    if (state.masteryRecords.length === 0) return 0;
    return Math.round(
      state.masteryRecords.reduce((sum, r) => sum + r.mastery, 0) / state.masteryRecords.length
    );
  }, [state.masteryRecords]);

  const weakestUnit = useMemo(() => {
    if (semUnits.length === 0) return null;
    return [...semUnits].sort((a, b) => a.mastery - b.mastery)[0];
  }, [semUnits]);

  const recommendations = useMemo(
    () => computeRecommendedActions(state.subjects, state.masteryRecords, state.activeSemester),
    [state.subjects, state.masteryRecords, state.activeSemester]
  );

  const bandCounts = useMemo(() => {
    return semUnits.reduce(
      (acc, u) => {
        acc[u.band] += 1;
        return acc;
      },
      { mastered: 0, developing: 0, gap: 0 }
    );
  }, [semUnits]);

  const subjectBars = useMemo(
    () =>
      semSubjects.map((s) => {
        const avg = getSubjectMasteryAvg(s.id, state.masteryRecords);
        return {
          id: s.id,
          code: s.code,
          title: s.title,
          mastery: avg,
          band: getMasteryBand(avg),
          credits: s.credits,
        };
      }),
    [semSubjects, state.masteryRecords]
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-100">
              <Sparkles className="h-3 w-3" />
              Adaptive Engine Active · {activeProfile.shortLabel} Mode
            </span>
            <span className="text-xs text-slate-500">{activeProfile.targetExamLabel}</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {activeProfile.studentName.split(' ')[0]}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            {activeSemMeta.label} ({activeSemMeta.yearLabel}) · Showing mastery across {semSubjects.length} subjects &amp; {semUnits.length} parsed units.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/tutor"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <BrainCircuit className="h-3.5 w-3.5" />
            Ask AI Tutor
          </Link>
          <Link
            to={weakestUnit ? `/quiz?subject=${encodeURIComponent(weakestUnit.subjectId)}&unit=${encodeURIComponent(weakestUnit.unitId)}` : '/quiz'}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            Start Remediation Quiz
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Overall Mastery ({activeSemMeta.label})</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Target className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-slate-900">{overallMastery}%</span>
            <span className="text-xs font-medium text-slate-500">
              ({overallProgramMastery}% all-sem)
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${overallMastery}%`,
                backgroundColor: BAND_COLORS[getMasteryBand(overallMastery)],
              }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Active Syllabus Subjects</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-slate-900">{semSubjects.length}</span>
            <span className="text-xs text-slate-500">of {state.subjects.length} total parsed</span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {activeSemMeta.totalCredits} credits · {state.uploadedMaterials.length} indexed material packs
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200/80 bg-rose-50/40 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-700">Weakest Topic Alert</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          {weakestUnit ? (
            <>
              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <span className="truncate text-sm font-bold text-slate-900" title={weakestUnit.unitTitle}>
                  {weakestUnit.subjectCode} · {weakestUnit.unitTitle}
                </span>
                <span className="shrink-0 font-mono text-sm font-bold text-rose-600">
                  {weakestUnit.mastery}%
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/tutor?subject=${encodeURIComponent(weakestUnit.subjectId)}&page=${weakestUnit.pdfPage}`)}
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:text-rose-900"
              >
                Open cited notes (p. {weakestUnit.pdfPage})
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <p className="mt-3 text-xs text-slate-500">No units in this semester yet.</p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Study Streak</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Flame className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-slate-900">
              {activeProfile.streakDays}
            </span>
            <span className="text-xs font-medium text-slate-500">days active</span>
          </div>
          <p className="mt-3 flex items-center gap-1 text-xs text-emerald-700">
            <TrendingUp className="h-3.5 w-3.5" />
            {activeProfile.weeklyStudyHours} hrs logged this week
          </p>
        </div>
      </div>

      {/* Due Today Spaced Repetition Card */}
      <div className="flex flex-col gap-3 rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/90 via-white to-sky-50/70 p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {dueFlashcardCount > 0
                ? `${dueFlashcardCount} flashcard${dueFlashcardCount === 1 ? '' : 's'} due today`
                : 'All SM-2 spaced reviews caught up!'}
            </p>
            <p className="text-xs text-slate-600">
              {dueFlashcardCount > 0
                ? 'Active recall queue seeded from syllabus excerpts (BCNF, Thrashing, AVL Rotations).'
                : 'Great consistency — next scheduled reviews appear automatically in your queue.'}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            to="/planner"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Weekly Plan
          </Link>
          <Link
            to="/review"
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Start Review
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Faculty Announcements (Posted from Teacher Console) */}
      {state.announcements.length > 0 && (
        <section className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-800">
            <Megaphone className="h-3.5 w-3.5 text-amber-600" />
            Faculty Notices &amp; Exam Reminders
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {[...state.announcements]
              .sort((a, b) => Number(b.pinned) - Number(a.pinned))
              .slice(0, 2)
              .map((ann) => (
                <div key={ann.id} className="rounded-xl border border-amber-200/70 bg-white p-3">
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                      {ann.pinned ? 'Pinned · ' : ''}{ann.category}
                    </span>
                    <span className="text-slate-400">{ann.createdAt}</span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-slate-900">{ann.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">{ann.body}</p>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* Main grid: Chart / Heatmap + Legend */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Topic-wise Mastery Breakdown</h2>
              <p className="text-xs text-slate-500">
                Mastered (≥75%) · Developing (45–74%) · Gap (&lt;45%)
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('chart')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    viewMode === 'chart' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Bar Chart
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('heatmap')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    viewMode === 'heatmap' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Unit Heatmap
                </button>
              </div>
            </div>
          </div>

          {/* Band pills */}
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              Mastered: {bandCounts.mastered} units
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Developing: {bandCounts.developing} units
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 font-medium text-rose-700">
              <span className="h-2 w-2 rounded-full bg-rose-600" />
              Gap: {bandCounts.gap} units
            </span>
          </div>

          <div className="mt-5">
            {viewMode === 'chart' ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={semUnits.length <= 16 ? semUnits : subjectBars.map((s) => ({ ...s, shortLabel: s.code, unitTitle: s.title }))}
                    margin={{ top: 10, right: 12, left: -16, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="shortLabel"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      angle={-25}
                      textAnchor="end"
                      height={52}
                      interval={0}
                    />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} unit="%" />
                    <ReferenceLine
                      y={75}
                      stroke="#059669"
                      strokeDasharray="4 4"
                      label={{ value: 'Mastery 75%', position: 'insideTopRight', fill: '#059669', fontSize: 10 }}
                    />
                    <ReferenceLine y={45} stroke="#e11d48" strokeDasharray="4 4" />
                    <Tooltip
                      cursor={{ fill: '#f1f5f9' }}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                      }}
                      formatter={(val: number) => [`${val}%`, 'Mastery']}
                      labelFormatter={(label, payload) => {
                        const row = payload?.[0]?.payload as { unitTitle?: string; subjectCode?: string } | undefined;
                        return row?.unitTitle ? `${label}: ${row.unitTitle}` : String(label);
                      }}
                    />
                    <Bar dataKey="mastery" radius={[6, 6, 0, 0]} maxBarSize={42}>
                      {(semUnits.length <= 16 ? semUnits : subjectBars).map((entry, idx) => (
                        <Cell key={`cell-${idx}`} fill={BAND_COLORS[entry.band]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {semUnits.map((u) => (
                  <button
                    key={u.unitId}
                    type="button"
                    onClick={() => navigate(`/quiz?subject=${encodeURIComponent(u.subjectId)}&unit=${encodeURIComponent(u.unitId)}`)}
                    className={`group rounded-xl border p-3 text-left transition hover:shadow-sm ${
                      u.band === 'mastered'
                        ? 'border-emerald-200 bg-emerald-50/70 hover:bg-emerald-50'
                        : u.band === 'developing'
                        ? 'border-amber-200 bg-amber-50/70 hover:bg-amber-50'
                        : 'border-rose-200 bg-rose-50/70 hover:bg-rose-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-semibold text-slate-700">
                        {u.subjectCode} · U{u.unitNumber}
                      </span>
                      <span
                        className={`font-mono text-xs font-bold ${
                          u.band === 'mastered'
                            ? 'text-emerald-700'
                            : u.band === 'developing'
                            ? 'text-amber-800'
                            : 'text-rose-700'
                        }`}
                      >
                        {u.mastery}%
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs font-medium text-slate-800">{u.unitTitle}</p>
                    <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                      <span>p. {u.pdfPage} · {u.attempts} tries</span>
                      <span className="font-semibold text-indigo-600 opacity-0 transition group-hover:opacity-100">
                        Drill →
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Subject Overview Mini-Table */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Semester Subjects</h2>
            <Link to="/syllabus" className="text-xs font-medium text-indigo-600 hover:text-indigo-800">
              View all →
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {subjectBars.map((s) => (
              <div key={s.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => navigate(`/syllabus?subject=${encodeURIComponent(s.id)}`)}
                    className="min-w-0 truncate text-left font-medium text-slate-800 hover:text-indigo-700"
                    title={s.title}
                  >
                    <span className="font-mono text-[11px] text-slate-500">{s.code}</span> {s.title}
                  </button>
                  <span className="ml-2 shrink-0 font-mono text-[11px] font-semibold text-slate-700">
                    {s.mastery}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${s.mastery}%`, backgroundColor: BAND_COLORS[s.band] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Recommended Next Actions */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recommended Next Actions</h2>
            <p className="text-xs text-slate-500">
              Dynamically ranked by mastery gap, course credit weight, exam urgency, and prerequisite readiness.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowFormula((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
          >
            <Info className="h-3.5 w-3.5" />
            {showFormula ? 'Hide priority formula' : 'How priority is scored'}
          </button>
        </div>

        {showFormula && (
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 font-mono text-[11px] text-indigo-900">
            Priority = ((100 − mastery) / 100) × creditWeight × examUrgency × 100 + prereqBonus (14 pts if any prerequisite subject averages &lt; 55%)
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {recommendations.map((action) => {
            const badgeStyle =
              action.actionType === 'prereq'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : action.actionType === 'tutor'
                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                : action.actionType === 'review'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200';

            return (
              <div
                key={action.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-200 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${badgeStyle}`}>
                      {action.actionType === 'prereq' ? 'Prerequisite Refresher' : action.actionType === 'tutor' ? 'Cited Notes' : action.actionType === 'review' ? 'Retention Check' : 'Remediation Quiz'}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-slate-500">
                      Priority {action.priorityScore} · {action.durationLabel}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">{action.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{action.description}</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <span className="font-mono text-[10px] text-slate-400">
                    gap {action.breakdown.gapFactor} × cr {action.breakdown.creditWeight} × urg {action.breakdown.urgency}
                    {action.breakdown.prereqBonus > 0 ? ` + ${action.breakdown.prereqBonus}` : ''}
                  </span>
                  <Link
                    to={action.route}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    Launch
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
