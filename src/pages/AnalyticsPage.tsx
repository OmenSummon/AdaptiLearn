import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  GitBranch,
  MessageSquareHeart,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { buildTrajectoryForSubject } from '../data/profiles';
import { useApp } from '../context/AppContext';
import { computePrerequisiteGaps, getSubjectMasteryAvg } from '../utils/adaptive';

export const AnalyticsPage: React.FC = () => {
  const { state, activeProfile, markSpacedRepetitionReviewed } = useApp();

  const semSubjects = useMemo(
    () => state.subjects.filter((s) => s.semester === state.activeSemester),
    [state.subjects, state.activeSemester]
  );

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    semSubjects.find((s) => s.type === 'Theory')?.id ?? semSubjects[0]?.id ?? 'yca4001'
  );

  useEffect(() => {
    const firstTheory = semSubjects.find((s) => s.type === 'Theory') ?? semSubjects[0];
    if (firstTheory && !semSubjects.some((s) => s.id === selectedSubjectId)) {
      setSelectedSubjectId(firstTheory.id);
    }
  }, [semSubjects, selectedSubjectId]);

  const effectiveSubject = useMemo(
    () =>
      state.subjects.find((s) => s.id === selectedSubjectId) ??
      semSubjects[0] ??
      state.subjects[0],
    [state.subjects, selectedSubjectId, semSubjects]
  );

  const effectiveMastery = effectiveSubject
    ? getSubjectMasteryAvg(effectiveSubject.id, state.masteryRecords)
    : 55;

  const trajectory = useMemo(
    () =>
      effectiveSubject
        ? buildTrajectoryForSubject(effectiveMastery, effectiveSubject.id)
        : [],
    [effectiveSubject, effectiveMastery]
  );

  const prereqGaps = useMemo(
    () => computePrerequisiteGaps(state.subjects, state.masteryRecords),
    [state.subjects, state.masteryRecords]
  );

  const dueTodayCount = useMemo(
    () => state.spacedRepetitionQueue.filter((q) => !q.completedToday && q.dueInDays <= 0).length,
    [state.spacedRepetitionQueue]
  );

  const finalPoint = trajectory[trajectory.length - 1];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Knowledge Tracing &amp; Analytics</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Simulated BKT (Bayesian) vs. DKT (Deep Sequential) mastery trajectories for {activeProfile.studentName}.
          </p>
        </div>

        <select
          aria-label="Select subject for BKT vs DKT trajectory"
          value={effectiveSubject?.id ?? ''}
          onChange={(e) => setSelectedSubjectId(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
        >
          {state.subjects
            .filter((s) => s.type === 'Theory')
            .map((s) => (
              <option key={s.id} value={s.id}>
                Sem {s.semester} · {s.code} — {s.title}
              </option>
            ))}
        </select>
      </div>

      {/* Trajectory Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Activity className="h-4 w-4 text-indigo-600" />
              Mastery Trajectory: {effectiveSubject?.code} — {effectiveSubject?.title}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Comparing probabilistic Bayesian Knowledge Tracing (BKT) against sequential Deep Knowledge Tracing (DKT) vs. 0.75 Mastery Threshold.
            </p>
          </div>
          {finalPoint && (
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 font-mono font-semibold text-sky-700">
                BKT: {finalPoint.bkt.toFixed(2)}
              </span>
              <span className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-mono font-semibold text-indigo-700">
                DKT: {finalPoint.dkt.toFixed(2)}
              </span>
            </div>
          )}
        </div>

        <div className="mt-5 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trajectory} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="session" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis domain={[0, 1]} tick={{ fontSize: 11, fill: '#64748b' }} ticks={[0, 0.25, 0.5, 0.75, 1]} />
              <Tooltip
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                }}
                formatter={(val: number, name: string) => [val.toFixed(2), name]}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              <ReferenceLine
                y={0.75}
                stroke="#059669"
                strokeDasharray="6 4"
                label={{
                  value: 'Mastery Threshold (0.75)',
                  position: 'insideTopRight',
                  fill: '#059669',
                  fontSize: 11,
                }}
              />
              <Line
                type="monotone"
                dataKey="bkt"
                name="BKT (Bayesian KT)"
                stroke="#0284c7"
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="dkt"
                name="DKT (Deep KT)"
                stroke="#4f46e5"
                strokeWidth={2.5}
                dot={{ r: 3.5 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <p className="mt-3 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
          <strong>Model note:</strong> Curves are deterministically synthesized client-side for prototype demonstration. DKT typically adapts faster than standard BKT because it shares latent signal across prerequisite subjects.
        </p>
      </section>

      {/* Tutor Feedback Summary (Logged from /tutor) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquareHeart className="h-4 w-4 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900">Tutor Feedback Loop Summary</h2>
          </div>
          <Link to="/tutor" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
            Open Tutor →
          </Link>
        </div>

        {(() => {
          const fb = state.tutorFeedback;
          const up = fb.filter((f) => f.helpful === 'up').length;
          const down = fb.filter((f) => f.helpful === 'down').length;
          const easy = fb.filter((f) => f.pace === 'too_easy').length;
          const hard = fb.filter((f) => f.pace === 'too_hard').length;
          const shifts = fb.filter((f) => f.autoAdjustedTo).length;
          const helpfulPct = up + down > 0 ? Math.round((up / (up + down)) * 100) : null;

          return (
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div className="rounded-xl bg-slate-50 p-3 text-center">
                  <span className="block font-mono text-xl font-bold text-slate-900">{fb.length}</span>
                  <span className="text-[10px] text-slate-500">Total Ratings</span>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3 text-center">
                  <span className="block font-mono text-xl font-bold text-emerald-700">
                    {helpfulPct !== null ? `${helpfulPct}%` : '—'}
                  </span>
                  <span className="text-[10px] text-emerald-700">Helpful Rate</span>
                </div>
                <div className="rounded-xl bg-sky-50 p-3 text-center">
                  <span className="block font-mono text-xl font-bold text-sky-700">{easy}</span>
                  <span className="text-[10px] text-sky-700">Too Easy</span>
                </div>
                <div className="rounded-xl bg-amber-50 p-3 text-center">
                  <span className="block font-mono text-xl font-bold text-amber-800">{hard}</span>
                  <span className="text-[10px] text-amber-800">Too Hard</span>
                </div>
                <div className="rounded-xl bg-indigo-50 p-3 text-center">
                  <span className="block font-mono text-xl font-bold text-indigo-700">{shifts}</span>
                  <span className="text-[10px] text-indigo-700">Auto Depth Shifts</span>
                </div>
              </div>
              {fb.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No tutor feedback logged yet. Use 👍/👎 or Too easy / Too hard buttons inside the Grounded AI Tutor to populate this log.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2 text-[11px]">
                  {fb.slice(0, 6).map((item) => (
                    <span
                      key={item.id}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700"
                    >
                      <strong className="capitalize">{item.depth}</strong> ·{' '}
                      {item.helpful ? (item.helpful === 'up' ? '👍' : '👎') : ''}{' '}
                      {item.pace ? item.pace.replace('_', ' ') : ''}
                      {item.autoAdjustedTo ? ` → ${item.autoAdjustedTo}` : ''} ({item.timestamp})
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </section>

      {/* Bottom 2-col grid: Prerequisite Gaps + Spaced Repetition Queue */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Prerequisite Gaps */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-amber-600" />
              <h2 className="text-base font-semibold text-slate-900">Prerequisite Gap Graph</h2>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
              {prereqGaps.length} detected
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Downstream R23 BCA courses whose declared prerequisites fall below 72% mastery.
          </p>

          <div className="mt-4 space-y-2.5 max-h-96 overflow-y-auto pr-1 thin-scrollbar">
            {prereqGaps.length === 0 ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center text-xs text-emerald-800">
                <CheckCircle2 className="mx-auto mb-1.5 h-6 w-6 text-emerald-600" />
                No prerequisite bottlenecks detected for {activeProfile.label}!
              </div>
            ) : (
              prereqGaps.slice(0, 8).map((gap, idx) => (
                <div
                  key={`${gap.prereqSubject.id}-${gap.subject.id}-${idx}`}
                  className={`rounded-xl border p-3.5 ${
                    gap.severity === 'critical'
                      ? 'border-rose-200 bg-rose-50/40'
                      : 'border-amber-200 bg-amber-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                      <AlertTriangle
                        className={`h-3.5 w-3.5 ${
                          gap.severity === 'critical' ? 'text-rose-600' : 'text-amber-600'
                        }`}
                      />
                      {gap.prereqSubject.code} → {gap.subject.code}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-rose-700">
                      {gap.prereqMastery}% prereq
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600">
                    Weak foundation in <strong>{gap.prereqSubject.title}</strong> (Sem {gap.prereqSubject.semester}) may hold back <strong>{gap.subject.title}</strong> (Sem {gap.subject.semester}).
                  </p>
                  <div className="mt-2.5 flex items-center gap-3 text-[11px] font-semibold">
                    <Link
                      to={`/tutor?subject=${encodeURIComponent(gap.prereqSubject.id)}`}
                      className="text-indigo-600 hover:text-indigo-800"
                    >
                      Refresh in Tutor
                    </Link>
                    <Link
                      to={`/quiz?subject=${encodeURIComponent(gap.prereqSubject.id)}`}
                      className="inline-flex items-center gap-0.5 text-slate-700 hover:text-slate-900"
                    >
                      Quick Quiz <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Spaced Repetition Review Queue */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">Spaced-Repetition Queue</h2>
            </div>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
              {dueTodayCount} due now
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            SM-2 style intervals adjust automatically when you mark a topic reviewed.
          </p>

          <div className="mt-4 space-y-2.5 max-h-96 overflow-y-auto pr-1 thin-scrollbar">
            {state.spacedRepetitionQueue.map((item) => (
              <div
                key={item.id}
                className={`flex flex-col gap-2.5 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                  item.completedToday
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : item.dueInDays <= 0
                    ? 'border-amber-200 bg-amber-50/40'
                    : 'border-slate-200 bg-slate-50/40'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="font-mono font-semibold text-slate-700">{item.subjectCode}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        item.completedToday
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.dueInDays <= 0
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-white text-slate-600 ring-1 ring-slate-200'
                      }`}
                    >
                      {item.dueLabel}
                    </span>
                    <span className="font-mono text-slate-500">EF {item.easeFactor.toFixed(2)}</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-slate-900">{item.topic}</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    Retention est. <strong>{item.retentionEstimate}%</strong> · Last: {item.lastReviewedLabel}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {item.completedToday ? (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Reviewed
                    </span>
                  ) : (
                    <>
                      <Link
                        to={`/quiz?subject=${encodeURIComponent(item.subjectId)}`}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Drill
                      </Link>
                      <button
                        type="button"
                        onClick={() => markSpacedRepetitionReviewed(item.id)}
                        className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700"
                      >
                        Mark Done
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
