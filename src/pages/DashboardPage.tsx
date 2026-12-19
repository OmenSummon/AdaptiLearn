import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Info,
  Megaphone,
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
  mastered: '#1e5f43',
  developing: '#a56d1c',
  gap: '#9c2f2f',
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
    <div className="space-y-8">
      {/* Editorial Opening Header */}
      <header className="flex flex-col gap-4 border-b border-rule pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[32px]">
            {activeProfile.studentName.split(' ')[0]}’s Study Desk
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-secondary">
            {activeSemMeta.label} ({activeSemMeta.yearLabel}) · {semSubjects.length} subjects, {semUnits.length} parsed units · {activeProfile.targetExamLabel} · {activeProfile.shortLabel} profile
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/tutor" className="ts-button-secondary">
            Open AI Tutor
          </Link>
          <Link
            to={weakestUnit ? `/quiz?subject=${encodeURIComponent(weakestUnit.subjectId)}&unit=${encodeURIComponent(weakestUnit.unitId)}` : '/quiz'}
            className="ts-button"
          >
            Start Remediation Quiz
          </Link>
        </div>
      </header>

      {/* Editorial Metric Ledger (1px hairline divided, zero card clutter) */}
      <section
        aria-label="Key mastery metrics"
        className="grid grid-cols-1 divide-y divide-rule rounded-xl border border-rule bg-sheet sm:grid-cols-2 sm:divide-y-0 sm:divide-x xl:grid-cols-4"
      >
        <div className="p-5 sm:border-b sm:border-rule xl:border-b-0">
          <p className="text-[12px] font-medium text-ink-muted">Overall Mastery</p>
          <p className="mt-2 flex items-baseline gap-2 tabular-nums">
            <span className="text-[32px] font-semibold leading-none tracking-[-0.03em] text-ink">
              {overallMastery}%
            </span>
            <span className="text-[12px] text-ink-muted">{overallProgramMastery}% all-sem</span>
          </p>
          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-tray">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${overallMastery}%`,
                backgroundColor: BAND_COLORS[getMasteryBand(overallMastery)],
              }}
            />
          </div>
        </div>

        <div className="p-5 sm:border-b sm:border-rule xl:border-b-0">
          <p className="text-[12px] font-medium text-ink-muted">Active Syllabus Subjects</p>
          <p className="mt-2 flex items-baseline gap-2 tabular-nums">
            <span className="text-[32px] font-semibold leading-none tracking-[-0.03em] text-ink">
              {semSubjects.length}
            </span>
            <span className="text-[12px] text-ink-muted">of {state.subjects.length} parsed</span>
          </p>
          <p className="mt-3 text-[12px] text-ink-secondary">
            {activeSemMeta.totalCredits} credits · {state.uploadedMaterials.length} indexed packs
          </p>
        </div>

        <div className="p-5">
          <p className="text-[12px] font-medium text-brick">Weakest Topic</p>
          {weakestUnit ? (
            <>
              <p className="mt-2 flex items-baseline justify-between gap-2 tabular-nums">
                <span className="truncate text-[15px] font-semibold text-ink" title={weakestUnit.unitTitle}>
                  {weakestUnit.subjectCode}
                </span>
                <span className="text-[24px] font-semibold leading-none text-brick">
                  {weakestUnit.mastery}%
                </span>
              </p>
              <button
                type="button"
                onClick={() => navigate(`/tutor?subject=${encodeURIComponent(weakestUnit.subjectId)}&page=${weakestUnit.pdfPage}`)}
                className="mt-2 inline-flex max-w-full items-center gap-1 truncate text-[12px] font-medium text-brick hover:underline underline-offset-2"
              >
                <span className="truncate">{weakestUnit.unitTitle} (p. {weakestUnit.pdfPage})</span>
                <ArrowRight className="h-3 w-3 shrink-0" />
              </button>
            </>
          ) : (
            <p className="mt-2 text-[13px] text-ink-muted">No units in this semester.</p>
          )}
        </div>

        <div className="p-5">
          <p className="text-[12px] font-medium text-ink-muted">Study Streak</p>
          <p className="mt-2 flex items-baseline gap-2 tabular-nums">
            <span className="text-[32px] font-semibold leading-none tracking-[-0.03em] text-ink">
              {activeProfile.streakDays}
            </span>
            <span className="text-[12px] text-ink-muted">days</span>
          </p>
          <p className="mt-3 text-[12px] text-pine tabular-nums">
            {activeProfile.weeklyStudyHours} hrs logged this week
          </p>
        </div>
      </section>

      {/* Due Today Recall Bar — flat archival callout with left rule */}
      <section className="flex flex-col gap-3 rounded-xl border border-rule border-l-4 border-l-pine bg-sheet px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[15px] font-semibold text-ink">
            {dueFlashcardCount > 0
              ? `${dueFlashcardCount} spaced-recall flashcard${dueFlashcardCount === 1 ? '' : 's'} due today`
              : 'Spaced-recall queue is caught up'}
          </p>
          <p className="mt-0.5 text-[13px] text-ink-secondary">
            {dueFlashcardCount > 0
              ? 'Active recall cards drawn from your R23 syllabus excerpts (BCNF, Thrashing, AVL Rotations).'
              : 'Next SM-2 intervals will appear here automatically as they come due.'}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link to="/planner" className="ts-button-secondary">
            Weekly Plan
          </Link>
          <Link to="/review" className="ts-button">
            Start Review
          </Link>
        </div>
      </section>

      {/* Faculty Notices */}
      {state.announcements.length > 0 && (
        <section className="rounded-xl border border-ochre-line bg-ochre-soft/55 px-5 py-4">
          <p className="flex items-center gap-2 text-[12px] font-semibold text-ochre">
            <Megaphone className="h-3.5 w-3.5" />
            Faculty Notices &amp; Exam Reminders
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {[...state.announcements]
              .sort((a, b) => Number(b.pinned) - Number(a.pinned))
              .slice(0, 2)
              .map((ann) => (
                <div key={ann.id} className="rounded-lg border border-ochre-line/80 bg-sheet p-3.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-ochre">
                      {ann.pinned ? 'Pinned · ' : ''}{ann.category}
                    </span>
                    <span className="text-ink-muted">{ann.createdAt}</span>
                  </div>
                  <p className="mt-1 text-[13px] font-semibold text-ink">{ann.title}</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-ink-secondary">{ann.body}</p>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* Mastery Chart / Heatmap + Subject Index */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="rounded-xl border border-rule bg-sheet p-6 xl:col-span-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-[17px] font-semibold text-ink">Topic-wise Mastery</h2>
              <p className="mt-0.5 text-[13px] text-ink-muted">
                Mastered (≥75%) · Developing (45–74%) · Gap (&lt;45%)
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-rule bg-tray p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('chart')}
                className={`rounded-md px-3 py-1 text-[12px] font-medium transition ${
                  viewMode === 'chart' ? 'bg-sheet text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Bar Chart
              </button>
              <button
                type="button"
                onClick={() => setViewMode('heatmap')}
                className={`rounded-md px-3 py-1 text-[12px] font-medium transition ${
                  viewMode === 'heatmap' ? 'bg-sheet text-ink shadow-xs' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Unit Heatmap
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-5 border-b border-rule pb-3 text-[12px] tabular-nums">
            <span className="inline-flex items-center gap-2 text-ink-secondary">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" />
              Mastered <strong className="text-ink">{bandCounts.mastered}</strong>
            </span>
            <span className="inline-flex items-center gap-2 text-ink-secondary">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
              Developing <strong className="text-ink">{bandCounts.developing}</strong>
            </span>
            <span className="inline-flex items-center gap-2 text-ink-secondary">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-600" />
              Gap <strong className="text-ink">{bandCounts.gap}</strong>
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
                    <CartesianGrid strokeDasharray="3 3" stroke="#dedcd3" vertical={false} />
                    <XAxis
                      dataKey="shortLabel"
                      tick={{ fontSize: 11, fill: '#4e4d47' }}
                      angle={-25}
                      textAnchor="end"
                      height={52}
                      interval={0}
                      axisLine={{ stroke: '#dedcd3' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: '#6d6b62' }}
                      unit="%"
                      axisLine={false}
                      tickLine={false}
                    />
                    <ReferenceLine
                      y={75}
                      stroke="#1e5f43"
                      strokeDasharray="4 4"
                      label={{ value: 'Mastery 75%', position: 'insideTopRight', fill: '#1e5f43', fontSize: 10 }}
                    />
                    <ReferenceLine y={45} stroke="#9c2f2f" strokeDasharray="4 4" />
                    <Tooltip
                      cursor={{ fill: '#eceae2' }}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #dedcd3',
                        backgroundColor: '#ffffff',
                        fontSize: '12px',
                        color: '#161614',
                        boxShadow: '0 4px 12px rgba(22, 22, 20, 0.08)',
                      }}
                      formatter={(val: number) => [`${val}%`, 'Mastery']}
                      labelFormatter={(label, payload) => {
                        const row = payload?.[0]?.payload as { unitTitle?: string } | undefined;
                        return row?.unitTitle ? `${label}: ${row.unitTitle}` : String(label);
                      }}
                    />
                    <Bar dataKey="mastery" radius={[4, 4, 0, 0]} maxBarSize={38}>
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
                    className={`group rounded-lg border p-3.5 text-left transition ${
                      u.band === 'mastered'
                        ? 'border-emerald-200 bg-emerald-50/75 hover:bg-emerald-50'
                        : u.band === 'developing'
                        ? 'border-amber-200 bg-amber-50/75 hover:bg-amber-50'
                        : 'border-rose-200 bg-rose-50/75 hover:bg-rose-50'
                    }`}
                  >
                    <div className="flex items-center justify-between tabular-nums">
                      <span className="font-mono text-[11px] font-medium text-ink-secondary">
                        {u.subjectCode} · U{u.unitNumber}
                      </span>
                      <span
                        className={`font-mono text-[13px] font-semibold ${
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
                    <p className="mt-1.5 line-clamp-2 text-[13px] font-medium text-ink">{u.unitTitle}</p>
                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-ink-muted">
                      <span>p. {u.pdfPage} · {u.attempts} tries</span>
                      <span className="font-semibold text-pine opacity-0 transition group-hover:opacity-100">
                        Drill
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Subject Index */}
        <section className="rounded-xl border border-rule bg-sheet p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[17px] font-semibold text-ink">Semester Index</h2>
            <Link to="/syllabus" className="text-[12px] font-medium text-pine hover:underline underline-offset-2">
              All subjects
            </Link>
          </div>
          <div className="mt-5 space-y-4">
            {subjectBars.map((s) => (
              <div key={s.id} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-[13px]">
                  <button
                    type="button"
                    onClick={() => navigate(`/syllabus?subject=${encodeURIComponent(s.id)}`)}
                    className="min-w-0 truncate text-left font-medium text-ink hover:text-pine"
                    title={s.title}
                  >
                    <span className="mr-1.5 font-mono text-[11px] text-ink-muted">{s.code}</span>
                    {s.title}
                  </button>
                  <span className="shrink-0 font-mono text-[12px] font-medium text-ink-secondary tabular-nums">
                    {s.mastery}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-tray">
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

      {/* Recommended Next Actions — clean ruled rows */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-[17px] font-semibold text-ink">Recommended Next Actions</h2>
            <p className="mt-0.5 text-[13px] text-ink-muted">
              Ranked by mastery gap, credit weight, exam urgency, and prerequisite readiness.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowFormula((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-secondary underline decoration-rule-strong underline-offset-4 hover:text-pine"
          >
            <Info className="h-3.5 w-3.5" />
            {showFormula ? 'Hide scoring formula' : 'Scoring formula'}
          </button>
        </div>

        {showFormula && (
          <div className="rounded-lg border border-rule bg-tray px-4 py-3 font-mono text-[12px] text-ink">
            Priority = ((100 − mastery) / 100) × creditWeight × examUrgency × 100 + prereqBonus (14 pts if any prerequisite averages &lt; 55%)
          </div>
        )}

        <div className="divide-y divide-rule overflow-hidden rounded-xl border border-rule bg-sheet">
          {recommendations.map((action) => {
            const label =
              action.actionType === 'prereq'
                ? 'Prerequisite refresher'
                : action.actionType === 'tutor'
                ? 'Cited notes review'
                : action.actionType === 'review'
                ? 'Retention check'
                : 'Remediation quiz';
            const dotColor =
              action.actionType === 'prereq'
                ? 'bg-amber-600'
                : action.actionType === 'tutor'
                ? 'bg-pine'
                : action.actionType === 'review'
                ? 'bg-emerald-600'
                : 'bg-brick';

            return (
              <div
                key={action.id}
                className="flex flex-col gap-3 px-5 py-4 transition hover:bg-paper/60 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-ink-muted">
                    <span className={`h-2 w-2 rounded-full ${dotColor}`} aria-hidden="true" />
                    <span className="font-medium text-ink-secondary">{label}</span>
                    <span>·</span>
                    <span className="font-mono">{action.subjectCode}</span>
                    <span>·</span>
                    <span className="tabular-nums">{action.durationLabel}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">score {action.priorityScore}</span>
                  </div>
                  <h3 className="mt-1 text-[15px] font-semibold text-ink">{action.title}</h3>
                  <p className="mt-0.5 text-[13px] text-ink-secondary">{action.description}</p>
                </div>

                <Link
                  to={action.route}
                  className="ts-button-secondary shrink-0 self-start sm:self-center"
                >
                  Open
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
