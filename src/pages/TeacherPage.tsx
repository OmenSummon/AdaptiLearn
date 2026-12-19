import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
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
import { CLASS_HEATMAP_TOPICS, MOCK_CLASS_STUDENTS } from '../data/teacherAndEval';
import { useApp } from '../context/AppContext';
import type { UploadedMaterial } from '../types';

function cellColor(score: number): string {
  if (score >= 75) return 'bg-emerald-100 text-emerald-900';
  if (score >= 55) return 'bg-amber-50 text-amber-900';
  if (score >= 40) return 'bg-amber-200/80 text-amber-950';
  return 'bg-rose-200/90 text-rose-950 font-bold';
}

export const TeacherPage: React.FC = () => {
  const { state, simulateTeacherMetadataUpload } = useApp();

  const [fileName, setFileName] = useState('');
  const [subjectId, setSubjectId] = useState('yca4001');
  const [fileType, setFileType] = useState<UploadedMaterial['fileType']>('Slides');
  const [pageCount, setPageCount] = useState(28);
  const [showAllStudents, setShowAllStudents] = useState(false);

  const topicAverages = useMemo(() => {
    return CLASS_HEATMAP_TOPICS.map((t) => {
      const avg = Math.round(
        MOCK_CLASS_STUDENTS.reduce((sum, s) => sum + (s.topicMastery[t.id] ?? 0), 0) /
          MOCK_CLASS_STUDENTS.length
      );
      const below50 = MOCK_CLASS_STUDENTS.filter((s) => (s.topicMastery[t.id] ?? 0) < 50).length;
      return { ...t, avg, below50 };
    }).sort((a, b) => a.avg - b.avg);
  }, []);

  const classOverallAvg = Math.round(
    MOCK_CLASS_STUDENTS.reduce((s, stu) => s + stu.overallMastery, 0) / MOCK_CLASS_STUDENTS.length
  );
  const atRiskCount = MOCK_CLASS_STUDENTS.filter((s) => s.atRisk).length;
  const displayedStudents = showAllStudents
    ? MOCK_CLASS_STUDENTS
    : MOCK_CLASS_STUDENTS.slice(0, 12);

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileName.trim()) return;
    simulateTeacherMetadataUpload({
      fileName: fileName.trim(),
      subjectId,
      fileType,
      pageCount,
    });
    setFileName('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
            <ShieldCheck className="h-3 w-3" />
            Faculty / Admin View (Mock Cohort)
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Class Mastery &amp; Material Management</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Simulated 30-student Semester 4 BCA cohort heatmap and faculty material ingestion queue.
          </p>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Enrolled Mock Cohort</span>
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{MOCK_CLASS_STUDENTS.length}</p>
          <p className="mt-1 text-xs text-slate-500">BCA Sem 4 · JIS University R23</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <span className="text-xs text-slate-500">Class Average Mastery</span>
          <p className="mt-2 text-3xl font-bold text-indigo-700">{classOverallAvg}%</p>
          <p className="mt-1 text-xs text-slate-500">Weakest: {topicAverages[0]?.label} ({topicAverages[0]?.avg}%)</p>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-rose-700">
            <span>Students Needing Intervention</span>
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-rose-700">{atRiskCount}</p>
          <p className="mt-1 text-xs text-rose-700/80">Below 52% overall cohort mastery</p>
        </div>
      </div>

      {/* Top Struggling Topics + Faculty Upload Form */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">Top Struggling Topics (Class Average)</h2>
          <p className="text-xs text-slate-500">Sorted lowest-to-highest so faculty can prioritize revision lectures.</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicAverages} margin={{ top: 8, right: 12, left: -16, bottom: 28 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  angle={-22}
                  textAnchor="end"
                  height={56}
                  interval={0}
                />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  formatter={(v: number) => [`${v}%`, 'Class Avg']}
                  contentStyle={{ borderRadius: '10px', fontSize: '12px' }}
                />
                <Bar dataKey="avg" radius={[6, 6, 0, 0]} maxBarSize={40}>
                  {topicAverages.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={entry.avg < 48 ? '#e11d48' : entry.avg < 65 ? '#d97706' : '#059669'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Upload Material Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Upload Course Material</h2>
            <p className="text-xs text-slate-500">Adds metadata locally with simulated “Indexing…” progress.</p>
          </div>

          <form onSubmit={handleUpload} className="space-y-3">
            <div>
              <label htmlFor="t-file-name" className="text-xs font-medium text-slate-700">
                File Name / Lecture Title
              </label>
              <input
                id="t-file-name"
                type="text"
                required
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="e.g., BCNF_Revision_Deck_Sem4.pdf"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="t-subj" className="text-xs font-medium text-slate-700">
                  Subject
                </label>
                <select
                  id="t-subj"
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
                >
                  {state.subjects.filter((s) => s.semester <= 6).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} (S{s.semester})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="t-type" className="text-xs font-medium text-slate-700">
                  Type
                </label>
                <select
                  id="t-type"
                  value={fileType}
                  onChange={(e) => setFileType(e.target.value as UploadedMaterial['fileType'])}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
                >
                  <option value="Slides">Slides</option>
                  <option value="PDF">PDF</option>
                  <option value="Notes">Notes</option>
                  <option value="Textbook">Textbook</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="t-pages" className="text-xs font-medium text-slate-700">
                Estimated Pages
              </label>
              <input
                id="t-pages"
                type="number"
                min={1}
                max={400}
                value={pageCount}
                onChange={(e) => setPageCount(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Upload className="h-3.5 w-3.5" />
              Add &amp; Start Indexing
            </button>
          </form>

          <div className="space-y-1.5 border-t border-slate-100 pt-3 max-h-40 overflow-y-auto thin-scrollbar">
            {state.uploadedMaterials.slice(0, 5).map((m) => {
              const busy = m.status !== 'indexed' && m.status !== 'failed';
              return (
                <div key={m.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px]">
                  <span className="truncate font-medium text-slate-800" title={m.fileName}>
                    {m.fileName}
                  </span>
                  {busy ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-indigo-600 font-semibold">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Indexing…
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 text-emerald-700 font-semibold">
                      <CheckCircle2 className="h-3 w-3" />
                      Indexed
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Class-wide Weak Topic Heatmap Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Class-Wide Mastery Heatmap (30 Students × 8 Core Topics)</h2>
            <p className="text-xs text-slate-500">Color-coded mock cohort performance across Semester 4 syllabus topics.</p>
          </div>
          <button
            type="button"
            onClick={() => setShowAllStudents((v) => !v)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {showAllStudents ? 'Show Top 12' : `Show All ${MOCK_CLASS_STUDENTS.length}`}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="sticky left-0 z-10 bg-slate-50 px-3 py-2.5">Student</th>
                <th className="px-2 py-2.5 text-center">Avg</th>
                {CLASS_HEATMAP_TOPICS.map((t) => (
                  <th key={t.id} className="min-w-20 px-2 py-2.5 text-center">
                    <span className="block font-mono text-indigo-600">{t.code}</span>
                    <span className="font-normal normal-case text-slate-600">{t.label}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedStudents.map((stu) => (
                <tr key={stu.id} className="hover:bg-slate-50/60">
                  <td className="sticky left-0 z-10 bg-white px-3 py-2 whitespace-nowrap">
                    <span className="font-medium text-slate-900">{stu.name}</span>
                    <span className="ml-1.5 font-mono text-[10px] text-slate-400">{stu.rollNo.slice(-3)}</span>
                  </td>
                  <td className="px-2 py-2 text-center font-mono font-bold text-slate-800">
                    {stu.overallMastery}%
                  </td>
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
