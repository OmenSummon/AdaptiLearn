import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardList, Plus, Users } from 'lucide-react';
import { TEACHER_STUDENTS } from '../../data/teacher/students';
import { useApp } from '../../context/AppContext';

export const TeacherAssignmentsPage: React.FC = () => {
  const { state, addAssignment } = useApp();

  const sem4Subjects = useMemo(
    () => state.subjects.filter((s) => s.semester === 4 && s.type === 'Theory'),
    [state.subjects]
  );

  const [title, setTitle] = useState('');
  const [subjectCode, setSubjectCode] = useState(sem4Subjects[0]?.code ?? 'YCA4001');
  const [topic, setTopic] = useState('Normalization & Functional Dependencies');
  const [difficulty, setDifficulty] = useState<'Foundation' | 'Intermediate' | 'Exam-Stretch'>('Intermediate');
  const [questionCount, setQuestionCount] = useState(8);
  const [dueDate, setDueDate] = useState('2026-12-28');
  const [targetType, setTargetType] = useState<'whole-class' | 'selected'>('whole-class');
  const [selectedIds, setSelectedIds] = useState<string[]>(['stu-1', 'stu-2', 'stu-4']);

  const selectedSubject = sem4Subjects.find((s) => s.code === subjectCode);
  const topicOptions = selectedSubject?.units.map((u) => u.title) ?? ['Core Concepts'];

  const toggleStudent = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (targetType === 'selected' && selectedIds.length === 0) return;

    addAssignment({
      title: title.trim(),
      subjectCode,
      topic,
      difficulty,
      questionCount,
      dueDate,
      targetType,
      targetStudentIds: targetType === 'selected' ? selectedIds : [],
      targetLabel:
        targetType === 'whole-class'
          ? `Whole Class (${TEACHER_STUDENTS.length})`
          : `${selectedIds.length} Selected Student(s)`,
      totalAssigned: targetType === 'whole-class' ? TEACHER_STUDENTS.length : selectedIds.length,
    });
    setTitle('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Question Bank &amp; Assignments</h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Generate topic-targeted quiz assignments for the entire class or specific at-risk students and monitor completion.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Create Assignment Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-5">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Plus className="h-4 w-4 text-indigo-600" />
            Create Quiz Assignment
          </div>

          <form onSubmit={handleCreate} className="mt-4 space-y-3">
            <div>
              <label htmlFor="asg-title" className="text-xs font-medium text-slate-700">Assignment Title</label>
              <input
                id="asg-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Cache Mapping Quick Check"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="asg-sub" className="text-xs font-medium text-slate-700">Subject</label>
                <select
                  id="asg-sub"
                  value={subjectCode}
                  onChange={(e) => {
                    const code = e.target.value;
                    setSubjectCode(code);
                    const s = sem4Subjects.find((x) => x.code === code);
                    if (s?.units[0]) setTopic(s.units[0].title);
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
                >
                  {sem4Subjects.map((s) => (
                    <option key={s.id} value={s.code}>
                      {s.code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="asg-diff" className="text-xs font-medium text-slate-700">Difficulty</label>
                <select
                  id="asg-diff"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
                >
                  <option value="Foundation">Foundation</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Exam-Stretch">Exam-Stretch</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="asg-topic" className="text-xs font-medium text-slate-700">Syllabus Unit / Topic</label>
              <select
                id="asg-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
              >
                {topicOptions.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="asg-cnt" className="text-xs font-medium text-slate-700">Questions</label>
                <input
                  id="asg-cnt"
                  type="number"
                  min={3}
                  max={25}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs"
                />
              </div>
              <div>
                <label htmlFor="asg-due" className="text-xs font-medium text-slate-700">Due Date</label>
                <input
                  id="asg-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-slate-700">Assign To</span>
              <div className="mt-1.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setTargetType('whole-class')}
                  className={`flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                    targetType === 'whole-class'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  Whole Class
                </button>
                <button
                  type="button"
                  onClick={() => setTargetType('selected')}
                  className={`flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                    targetType === 'selected'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  Selected Students
                </button>
              </div>
            </div>

            {targetType === 'selected' && (
              <div className="max-h-36 space-y-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2 thin-scrollbar">
                {TEACHER_STUDENTS.slice(0, 12).map((s) => (
                  <label key={s.id} className="flex cursor-pointer items-center justify-between rounded px-2 py-1 text-[11px] hover:bg-white">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(s.id)}
                        onChange={() => toggleStudent(s.id)}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      <span className="font-medium text-slate-800">{s.name}</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">{s.overallMastery}%</span>
                  </label>
                ))}
              </div>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Publish Assignment
            </button>
          </form>
        </section>

        {/* Active Assignments & Completion Status */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-7">
          <h2 className="text-base font-semibold text-slate-900">Active Assignments ({state.assignments.length})</h2>
          <div className="mt-4 space-y-3">
            {state.assignments.map((asg) => {
              const pct = Math.round((asg.completedCount / Math.max(1, asg.totalAssigned)) * 100);
              return (
                <div key={asg.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span className="rounded bg-white px-1.5 py-0.5 font-mono font-bold text-indigo-700 ring-1 ring-slate-200">
                          {asg.subjectCode}
                        </span>
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-800 border border-amber-200">
                          {asg.difficulty}
                        </span>
                        <span className="font-mono text-slate-500">{asg.questionCount} Qs · Due {asg.dueDate}</span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-semibold text-slate-900">{asg.title}</h3>
                      <p className="text-xs text-slate-500">{asg.topic}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200">
                      <Users className="h-3 w-3 text-slate-500" />
                      {asg.targetLabel}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Completion: {asg.completedCount} / {asg.totalAssigned} students
                      </span>
                      <span className="font-mono font-bold text-slate-800">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
