import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  Flame,
  MessageSquare,
  Search,
  X,
} from 'lucide-react';
import {
  TEACHER_STUDENTS,
  type RiskLevel,
  type TeacherStudentDetail,
} from '../../data/teacher/students';
import { TEACHER_SECTIONS } from '../../data/teacher/sections';
import { useApp } from '../../context/AppContext';

type SortKey = 'name' | 'overallMastery' | 'streakDays';

const RISK_BADGE: Record<RiskLevel, string> = {
  High: 'bg-rose-50 text-rose-700 border-rose-200',
  Medium: 'bg-amber-50 text-amber-800 border-amber-200',
  Low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export const TeacherStudentsPage: React.FC = () => {
  const { state } = useApp();
  const [searchParams] = useSearchParams();
  const initialStudentId = searchParams.get('student');

  const [query, setQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'ALL' | RiskLevel>('ALL');
  const [sectionScope, setSectionScope] = useState<'all' | 'active'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('overallMastery');
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<TeacherStudentDetail | null>(
    initialStudentId ? TEACHER_STUDENTS.find((s) => s.id === initialStudentId) ?? null : null
  );

  const activeSection =
    TEACHER_SECTIONS.find((s) => s.id === state.activeTeacherSection) ?? TEACHER_SECTIONS[0];

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TEACHER_STUDENTS.filter((s) => {
      if (sectionScope === 'active' && s.sectionId !== activeSection.id) return false;
      if (riskFilter !== 'ALL' && s.riskLevel !== riskFilter) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.rollNo.toLowerCase().includes(q);
    }).sort((a, b) => {
      const mul = sortAsc ? 1 : -1;
      if (sortKey === 'name') return a.name.localeCompare(b.name) * mul;
      return (a[sortKey] - b[sortKey]) * mul;
    });
  }, [query, riskFilter, sectionScope, activeSection.id, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(key === 'name');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Students Directory</h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Search, sort, and click any student row to inspect subject mastery, weak topics, quizzes, and tutor questions.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setSectionScope('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                sectionScope === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              All 30 Students
            </button>
            <button
              type="button"
              onClick={() => setSectionScope('active')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                sectionScope === 'active' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              {activeSection.label.split('–')[1]?.trim() ?? 'Active Section'}
            </button>
          </div>

          <select
            aria-label="Filter by risk level"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value as 'ALL' | RiskLevel)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="ALL">All Risk Levels</option>
            <option value="High">High Risk</option>
            <option value="Medium">Medium Risk</option>
            <option value="Low">Low Risk</option>
          </select>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or roll number..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs focus:border-indigo-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">
                  <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 hover:text-slate-900">
                    Name <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">Roll No.</th>
                <th className="px-4 py-3">
                  <button type="button" onClick={() => toggleSort('overallMastery')} className="inline-flex items-center gap-1 hover:text-slate-900">
                    Mastery <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">
                  <button type="button" onClick={() => toggleSort('streakDays')} className="inline-flex items-center gap-1 hover:text-slate-900">
                    Streak <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">Risk Level</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((stu) => (
                <tr
                  key={stu.id}
                  onClick={() => setSelectedStudent(stu)}
                  className="cursor-pointer transition hover:bg-indigo-50/40"
                >
                  <td className="px-4 py-3 font-semibold text-slate-900">{stu.name}</td>
                  <td className="px-4 py-3 font-mono text-slate-500">{stu.rollNo}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="w-8 font-mono font-bold text-slate-800">{stu.overallMastery}%</span>
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            stu.overallMastery >= 70
                              ? 'bg-emerald-500'
                              : stu.overallMastery >= 52
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                          style={{ width: `${stu.overallMastery}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 font-mono text-slate-700">
                      <Flame className="h-3.5 w-3.5 text-amber-500" />
                      {stu.streakDays}d
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${RISK_BADGE[stu.riskLevel]}`}>
                      {stu.riskLevel} Risk
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-indigo-600">
                    Open →
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Student Detail Drawer */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Student details for ${selectedStudent.name}`}
        >
          <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900">{selectedStudent.name}</h2>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${RISK_BADGE[selectedStudent.riskLevel]}`}>
                    {selectedStudent.riskLevel} Risk
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-xs text-slate-500">
                  {selectedStudent.rollNo} · Sem {selectedStudent.semester} · {selectedStudent.streakDays}d streak
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                aria-label="Close student drawer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5 thin-scrollbar">
              {/* Mastery by subject */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Mastery by Subject
                </h3>
                <div className="mt-2.5 space-y-2.5">
                  {selectedStudent.subjectMastery.map((sub) => (
                    <div key={sub.code} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-800">
                          <span className="font-mono text-slate-500">{sub.code}</span> {sub.title}
                        </span>
                        <span className="font-mono font-bold text-slate-900">{sub.mastery}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            sub.mastery >= 70 ? 'bg-emerald-500' : sub.mastery >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                          }`}
                          style={{ width: `${sub.mastery}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Weak Topics */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Weak Topics
                </h3>
                {selectedStudent.weakTopics.length === 0 ? (
                  <p className="mt-1.5 text-xs text-emerald-700">No weak topics below 55% mastery.</p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedStudent.weakTopics.map((wt) => (
                      <span key={wt} className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-800">
                        {wt}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Quiz History */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Recent Quiz History
                </h3>
                <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {selectedStudent.quizHistory.map((q, i) => (
                    <div key={i} className="flex items-center justify-between px-3 py-2 text-xs">
                      <div>
                        <span className="font-mono font-semibold text-indigo-700">{q.subject}</span>
                        <span className="ml-2 text-slate-600">{q.mode}</span>
                        <span className="ml-2 text-[10px] text-slate-400">{q.date}</span>
                      </div>
                      <span className="font-mono font-bold text-slate-900">{q.score}%</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Tutor Questions */}
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Recent Tutor Questions
                </h3>
                <div className="mt-2 space-y-2">
                  {selectedStudent.recentTutorQuestions.map((tq, i) => (
                    <div key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                      <p className="font-medium text-slate-800">“{tq.question}”</p>
                      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
                        <span className="font-mono font-semibold text-indigo-700">[{tq.citation}]</span>
                        <span>{tq.timestamp}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
