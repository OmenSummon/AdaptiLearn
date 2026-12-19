import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Edit3,
  MessageSquareWarning,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MOST_ASKED_QUESTIONS } from '../../data/teacher/operations';
import { useApp } from '../../context/AppContext';

export const TeacherTutorInsightsPage: React.FC = () => {
  const { state, updateFlaggedAnswerStatus } = useApp();

  // Merge baseline mock cohort feedback with live votes from Student /tutor
  const stats = useMemo(() => {
    const liveUp = state.tutorFeedback.filter((f) => f.helpful === 'up').length;
    const liveDown = state.tutorFeedback.filter((f) => f.helpful === 'down').length;
    const liveEasy = state.tutorFeedback.filter((f) => f.pace === 'too_easy').length;
    const liveHard = state.tutorFeedback.filter((f) => f.pace === 'too_hard').length;

    const up = 142 + liveUp;
    const down = 18 + liveDown;
    const easy = 21 + liveEasy;
    const hard = 34 + liveHard;
    const helpfulPct = Math.round((up / Math.max(1, up + down)) * 100);

    return {
      up,
      down,
      easy,
      hard,
      helpfulPct,
      liveCount: state.tutorFeedback.length,
      bars: [
        { label: 'Helpful (👍)', count: up },
        { label: 'Not Helpful (👎)', count: down },
        { label: 'Too Easy', count: easy },
        { label: 'Too Hard', count: hard },
      ],
    };
  }, [state.tutorFeedback]);

  const pendingFlags = state.flaggedTutorAnswers.filter((f) => f.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tutor Insights &amp; Quality Review</h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Most-asked BCA questions, aggregated feedback ratings ({stats.liveCount} live student vote(s) synced), and flagged answer reviews.
        </p>
      </div>

      {/* Feedback KPIs */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-emerald-700">
            <span>Helpful Rate</span>
            <ThumbsUp className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-800">{stats.helpfulPct}%</p>
          <p className="mt-0.5 font-mono text-[10px] text-emerald-700">{stats.up} thumbs up</p>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-rose-700">
            <span>Not Helpful</span>
            <ThumbsDown className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-800">{stats.down}</p>
          <p className="mt-0.5 text-[10px] text-rose-700">Needs clearer examples</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <span className="text-xs text-slate-500">Pace Signals</span>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {stats.easy} <span className="text-xs font-medium text-sky-700">easy</span> / {stats.hard}{' '}
            <span className="text-xs font-medium text-amber-700">hard</span>
          </p>
          <p className="mt-0.5 text-[10px] text-slate-500">Auto-depth calibration signals</p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-800">
            <span>Flagged for Review</span>
            <MessageSquareWarning className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-900">{pendingFlags}</p>
          <p className="mt-0.5 text-[10px] text-amber-800">Pending faculty check</p>
        </div>
      </div>

      {/* Charts & Most Asked */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">Feedback Rating Breakdown</h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.bars} margin={{ top: 10, right: 12, left: -16, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dedcd3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#4e4d47' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6d6b62' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #dedcd3', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#1e4d3b" radius={[4, 4, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">Most-Asked Questions</h2>
          <div className="mt-3 divide-y divide-slate-100">
            {MOST_ASKED_QUESTIONS.map((q) => (
              <div key={q.id} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">{q.question}</p>
                  <span className="font-mono text-[10px] text-indigo-600">[{q.citation}]</span>
                </div>
                <div className="shrink-0 text-right font-mono">
                  <span className="block font-bold text-slate-800">{q.askCount}×</span>
                  <span className="text-[10px] text-emerald-700">{q.avgHelpfulPct}% 👍</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Flagged Answers Queue */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Flagged Tutor Answers for Review</h2>
        <div className="space-y-3">
          {state.flaggedTutorAnswers.map((flag) => (
            <div key={flag.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-900">{flag.studentName}</span>
                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 border border-rose-200">
                    {flag.reason}
                  </span>
                  <span className="font-mono text-[10px] text-indigo-700">[{flag.citation}]</span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                    flag.status === 'pending'
                      ? 'bg-amber-100 text-amber-800'
                      : flag.status === 'approved'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-sky-100 text-sky-800'
                  }`}
                >
                  {flag.status}
                </span>
              </div>
              <p className="mt-2 text-xs font-semibold text-slate-800">Q: {flag.question}</p>
              <p className="mt-1 text-xs text-slate-600">{flag.excerpt}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5">
                <span className="text-[10px] text-slate-400">Flagged {flag.flaggedAt}</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => updateFlaggedAnswerStatus(flag.id, 'approved')}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => updateFlaggedAnswerStatus(flag.id, 'revised')}
                    className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-50"
                  >
                    <Edit3 className="h-3 w-3" />
                    Mark Revised
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
