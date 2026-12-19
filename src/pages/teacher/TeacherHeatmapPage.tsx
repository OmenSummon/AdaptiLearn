import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CLASS_HEATMAP_TOPICS, TEACHER_STUDENTS } from '../../data/teacher/students';
import { TEACHER_SECTIONS } from '../../data/teacher/sections';
import { useApp } from '../../context/AppContext';

function cellColor(score: number): string {
  if (score >= 75) return 'bg-emerald-100 text-emerald-900';
  if (score >= 55) return 'bg-amber-50 text-amber-900';
  if (score >= 40) return 'bg-amber-200/85 text-amber-950';
  return 'bg-rose-200/90 text-rose-950 font-bold';
}

export const TeacherHeatmapPage: React.FC = () => {
  const { state } = useApp();
  const [showAll, setShowAll] = useState(false);

  const activeSection =
    TEACHER_SECTIONS.find((s) => s.id === state.activeTeacherSection) ?? TEACHER_SECTIONS[0];

  const topicAverages = useMemo(() => {
    return CLASS_HEATMAP_TOPICS.map((t) => {
      const avg = Math.round(
        TEACHER_STUDENTS.reduce((sum, s) => sum + (s.topicMastery[t.id] ?? 0), 0) /
          TEACHER_STUDENTS.length
      );
      const below50 = TEACHER_STUDENTS.filter((s) => (s.topicMastery[t.id] ?? 0) < 50).length;
      return { ...t, avg, below50 };
    }).sort((a, b) => a.avg - b.avg);
  }, []);

  const displayedStudents = showAll ? TEACHER_STUDENTS : TEACHER_STUDENTS.slice(0, 14);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Weak Topic Heatmap</h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Subjects × units mastery distribution across {TEACHER_STUDENTS.length} mock students ({activeSection.label}).
        </p>
      </div>

      {/* Struggling topics bar chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900">Top Struggling Topics (Class Average)</h2>
        <p className="text-xs text-slate-500">Lowest-scoring units across the cohort requiring targeted revision lectures.</p>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topicAverages} margin={{ top: 10, right: 12, left: -16, bottom: 28 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#dedcd3" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: '#4e4d47' }}
                angle={-20}
                textAnchor="end"
                height={56}
                interval={0}
              />
              <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#6d6b62' }} />
              <Tooltip
                formatter={(v: number, _name, item) => [
                  `${v}% (${(item?.payload as { below50?: number })?.below50 ?? 0} students <50%)`,
                  'Class Avg',
                ]}
                contentStyle={{ borderRadius: '8px', border: '1px solid #dedcd3', fontSize: '12px' }}
              />
              <Bar dataKey="avg" radius={[4, 4, 0, 0]} maxBarSize={42}>
                {topicAverages.map((entry, idx) => (
                  <Cell
                    key={idx}
                    fill={entry.avg < 48 ? '#9c2f2f' : entry.avg < 65 ? '#a56d1c' : '#1e5f43'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Matrix Heatmap */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <h2 className="text-base font-semibold text-slate-900">Students × Units Matrix</h2>
            <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
              <span className="h-2.5 w-2.5 rounded bg-emerald-200" /> ≥75%
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
              <span className="h-2.5 w-2.5 rounded bg-amber-200" /> 40–74%
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
              <span className="h-2.5 w-2.5 rounded bg-rose-200" /> &lt;40%
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {showAll ? 'Show Top 14' : `Show All ${TEACHER_STUDENTS.length}`}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="sticky left-0 z-10 bg-slate-50 px-3 py-2.5">Student</th>
                <th className="px-2 py-2.5 text-center">Avg</th>
                {CLASS_HEATMAP_TOPICS.map((t) => (
                  <th key={t.id} className="min-w-24 px-2 py-2.5 text-center">
                    <span className="block font-mono text-indigo-700">{t.code}</span>
                    <span className="font-normal normal-case text-slate-600">{t.label}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedStudents.map((stu) => (
                <tr key={stu.id} className="hover:bg-slate-50/50">
                  <td className="sticky left-0 z-10 bg-white px-3 py-2 whitespace-nowrap font-medium text-slate-900">
                    {stu.name}
                    <span className="ml-1.5 font-mono text-[10px] text-slate-400">{stu.rollNo.slice(-3)}</span>
                  </td>
                  <td className="px-2 py-2 text-center font-mono font-bold text-slate-800">{stu.overallMastery}%</td>
                  {CLASS_HEATMAP_TOPICS.map((t) => {
                    const score = stu.topicMastery[t.id] ?? 0;
                    return (
                      <td key={t.id} className="px-1 py-1 text-center">
                        <span className={`inline-block w-full rounded-md py-1 font-mono text-[11px] ${cellColor(score)}`}>
                          {score}%
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
