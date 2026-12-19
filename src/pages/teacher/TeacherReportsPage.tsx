import React, { useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { CLASS_HEATMAP_TOPICS, TEACHER_STUDENTS } from '../../data/teacher/students';
import { TEACHER_SECTIONS } from '../../data/teacher/sections';
import { useApp } from '../../context/AppContext';

export const TeacherReportsPage: React.FC = () => {
  const { state, showToast } = useApp();
  const [recentExports, setRecentExports] = useState<string[]>([
    'AdaptiLearn_Sem4A_Mastery_Snapshot.csv (Pre-generated sample)',
  ]);

  const activeSection =
    TEACHER_SECTIONS.find((s) => s.id === state.activeTeacherSection) ?? TEACHER_SECTIONS[0];

  const downloadCsv = (reportName: string, csvContent: string) => {
    try {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = reportName;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // ignore if browser blocks programmatic download
    }
    setRecentExports((prev) => [`${reportName} (Downloaded just now)`, ...prev].slice(0, 6));
    showToast(`Exported ${reportName}`);
  };

  const handleExportStudentsCsv = () => {
    const headers = ['Roll No', 'Name', 'Overall Mastery %', 'Streak Days', 'Risk Level'];
    const lines = TEACHER_STUDENTS.map((s) =>
      [s.rollNo, `"${s.name}"`, s.overallMastery, s.streakDays, s.riskLevel].join(',')
    );
    downloadCsv('AdaptiLearn_Students_Mastery.csv', [headers.join(','), ...lines].join('\n'));
  };

  const handleExportHeatmapCsv = () => {
    const headers = ['Roll No', 'Name', ...CLASS_HEATMAP_TOPICS.map((t) => `"${t.code} ${t.label}"`)];
    const lines = TEACHER_STUDENTS.map((s) =>
      [s.rollNo, `"${s.name}"`, ...CLASS_HEATMAP_TOPICS.map((t) => s.topicMastery[t.id] ?? 0)].join(',')
    );
    downloadCsv('AdaptiLearn_Topic_Heatmap.csv', [headers.join(','), ...lines].join('\n'));
  };

  const handleMockPdfExport = (label: string, fileName: string) => {
    setRecentExports((prev) => [`${fileName} (Mock PDF queued)`, ...prev].slice(0, 6));
    showToast(`Mock PDF report prepared: ${label}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Export Reports</h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Generate CSV spreadsheets (real client-side download) or mock faculty PDF briefings for {activeSection.label}.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-slate-900">Class Roster &amp; Risk Summary (CSV)</h2>
            <p className="mt-1 text-xs text-slate-600">
              Exports all 30 mock students with roll numbers, mastery %, streak days, and High/Medium/Low risk classification.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportStudentsCsv}
            className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <Download className="h-3.5 w-3.5" />
            Download Students CSV
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-slate-900">Weak Topic Heatmap Matrix (CSV)</h2>
            <p className="mt-1 text-xs text-slate-600">
              Full 30 × 8 matrix of per-student scores across DBMS, Java, COA, and Numerical Analysis units.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportHeatmapCsv}
            className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Download className="h-3.5 w-3.5" />
            Download Heatmap CSV
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <FileText className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-slate-900">Evaluation &amp; Pre/Post Summary (Mock PDF)</h2>
            <p className="mt-1 text-xs text-slate-600">
              Formatted executive summary combining {state.evaluationEntries.length} pilot evaluation entries, Hit Rate@k, and citation scores.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleMockPdfExport('Evaluation Summary', 'AdaptiLearn_Evaluation_Report.pdf')}
            className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export Mock PDF
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <FileText className="h-5 w-5" />
            </div>
            <h2 className="mt-3 text-base font-semibold text-slate-900">Tutor Insights &amp; Flags Digest (Mock PDF)</h2>
            <p className="mt-1 text-xs text-slate-600">
              Weekly digest of most-asked questions, 👍/👎 ratings, and {state.flaggedTutorAnswers.length} flagged answers for syllabus refinement.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleMockPdfExport('Tutor Insights Digest', 'AdaptiLearn_Tutor_Digest.pdf')}
            className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export Mock PDF
          </button>
        </div>
      </div>

      {/* Export Activity Log */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-semibold text-slate-900">Recent Export Log</h2>
        <ul className="mt-3 space-y-2">
          {recentExports.map((item, idx) => (
            <li key={idx} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
