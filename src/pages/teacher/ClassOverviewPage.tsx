import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Megaphone,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CLASS_MASTERY_TREND, TEACHER_SECTIONS } from '../../data/teacher/sections';
import { CLASS_HEATMAP_TOPICS, TEACHER_STUDENTS } from '../../data/teacher/students';
import { useApp } from '../../context/AppContext';

export const ClassOverviewPage: React.FC = () => {
  const { state } = useApp();
  const activeSection =
    TEACHER_SECTIONS.find((s) => s.id === state.activeTeacherSection) ?? TEACHER_SECTIONS[0];

  const sectionStudents = useMemo(() => {
    const exact = TEACHER_STUDENTS.filter((s) => s.sectionId === activeSection.id);
    return exact.length >= 6 ? exact : TEACHER_STUDENTS;
  }, [activeSection.id]);

  const classAvg = Math.round(
    sectionStudents.reduce((s, stu) => s + stu.overallMastery, 0) / Math.max(1, sectionStudents.length)
  );
  const atRiskStudents = sectionStudents
    .filter((s) => s.riskLevel === 'High')
    .sort((a, b) => a.overallMastery - b.overallMastery);
  const activeThisWeek = sectionStudents.filter((s) => s.activeThisWeek).length;

  const weakestTopics = useMemo(() => {
    return CLASS_HEATMAP_TOPICS.map((t) => ({
      ...t,
      avg: Math.round(
        sectionStudents.reduce((sum, s) => sum + (s.topicMastery[t.id] ?? 0), 0) /
          Math.max(1, sectionStudents.length)
      ),
    }))
      .sort((a, b) => a.avg - b.avg)
      .slice(0, 4);
  }, [sectionStudents]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
            {activeSection.label} · {activeSection.room}
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Class Overview</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Real-time mock cohort telemetry, struggling topic alerts, and upcoming assessment readiness.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/teacher/assignments"
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Assign Quiz
          </Link>
          <Link
            to="/teacher/announcements"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Megaphone className="h-3.5 w-3.5" />
            Post Announcement
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Class Average Mastery</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{classAvg}%</p>
          <p className="mt-1 text-xs text-emerald-700">+6% vs. last month (mock)</p>
        </div>

        <div className="rounded-2xl border border-rose-200/80 bg-rose-50/40 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-rose-700">
            <span>Students at Risk</span>
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-rose-700">{atRiskStudents.length}</p>
          <p className="mt-1 text-xs text-rose-700/80">High risk (&lt;52% mastery)</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Active This Week</span>
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {activeThisWeek}
            <span className="ml-1 text-base font-medium text-slate-400">/{sectionStudents.length}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {Math.round((activeThisWeek / Math.max(1, sectionStudents.length)) * 100)}% weekly engagement
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Exams Upcoming</span>
            <CalendarClock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{activeSection.upcomingExams}</p>
          <p className="mt-1 text-xs text-slate-500">Sem {activeSection.semester} End-Sem cycle</p>
        </div>
      </div>

      {/* Mastery Trend Chart + Weakest Topics */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <Activity className="h-4 w-4 text-indigo-600" />
                Class Mastery Trend (Weeks 1–8)
              </h2>
              <p className="text-xs text-slate-500">Average vs. top quartile mastery and declining at-risk percentage.</p>
            </div>
          </div>

          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={CLASS_MASTERY_TREND} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dedcd3" vertical={false} />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#4e4d47' }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#6d6b62' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #dedcd3', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="topQuartile" name="Top Quartile" stroke="#1e5f43" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="avg" name="Class Avg Mastery" stroke="#161614" strokeWidth={2.5} dot={{ r: 3.5 }} />
                <Line type="monotone" dataKey="atRiskRate" name="% At-Risk Students" stroke="#9c2f2f" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Top Struggling Topics */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Priority Struggling Topics</h2>
            <Link to="/teacher/heatmap" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
              Heatmap →
            </Link>
          </div>

          <div className="space-y-3">
            {weakestTopics.map((t) => (
              <div key={t.id} className="space-y-1.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-slate-700">{t.code}</span>
                  <span className={`font-mono font-bold ${t.avg < 50 ? 'text-rose-600' : 'text-amber-700'}`}>
                    {t.avg}%
                  </span>
                </div>
                <p className="text-xs font-medium text-slate-800">{t.label}</p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full ${t.avg < 50 ? 'bg-rose-500' : 'bg-amber-500'}`}
                    style={{ width: `${t.avg}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom: High-Risk Students + Announcements */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Students Flagged High-Risk</h2>
            <Link to="/teacher/students" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800">
              All Students <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {atRiskStudents.length === 0 ? (
              <p className="py-4 text-xs text-slate-500">No high-risk students in this section.</p>
            ) : (
              atRiskStudents.slice(0, 5).map((stu) => (
                <div key={stu.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{stu.name}</p>
                    <p className="font-mono text-[10px] text-slate-500">{stu.rollNo}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-rose-600">{stu.overallMastery}%</span>
                    <Link
                      to={`/teacher/students?student=${encodeURIComponent(stu.id)}`}
                      className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Inspect
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Announcements</h2>
            <Link to="/teacher/announcements" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
              Manage →
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {state.announcements.slice(0, 3).map((ann) => (
              <div key={ann.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                    {ann.category}
                  </span>
                  <span className="text-slate-400">{ann.createdAt}</span>
                </div>
                <p className="mt-1.5 text-xs font-semibold text-slate-900">{ann.title}</p>
                <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-600">{ann.body}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
