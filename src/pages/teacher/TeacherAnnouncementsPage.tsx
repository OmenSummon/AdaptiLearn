import React, { useState } from 'react';
import { Megaphone, Pin, Send, Trash2 } from 'lucide-react';
import { TEACHER_SECTIONS } from '../../data/teacher/sections';
import { useApp } from '../../context/AppContext';
import type { ClassAnnouncement } from '../../data/teacher/operations';

export const TeacherAnnouncementsPage: React.FC = () => {
  const { state, addAnnouncement, toggleAnnouncementPin, deleteAnnouncement } = useApp();
  const activeSection =
    TEACHER_SECTIONS.find((s) => s.id === state.activeTeacherSection) ?? TEACHER_SECTIONS[0];

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<ClassAnnouncement['category']>('Exam Reminder');
  const [pinned, setPinned] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    addAnnouncement({
      title: title.trim(),
      body: body.trim(),
      category,
      pinned,
      targetSection: activeSection.label,
    });
    setTitle('');
    setBody('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Announcements &amp; Exam Reminders</h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Posted notices immediately sync to the Student Dashboard under <strong>Faculty Notices</strong>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-5">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Megaphone className="h-4 w-4 text-amber-600" />
            Post Notice
          </div>
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label htmlFor="ann-title" className="text-xs font-medium text-slate-700">Title</label>
              <input
                id="ann-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., COA Unit Test on Friday"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ann-cat" className="text-xs font-medium text-slate-700">Category</label>
              <select
                id="ann-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ClassAnnouncement['category'])}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
              >
                <option value="Exam Reminder">Exam Reminder</option>
                <option value="Lecture Notice">Lecture Notice</option>
                <option value="Assignment">Assignment</option>
                <option value="General">General</option>
              </select>
            </div>

            <div>
              <label htmlFor="ann-body" className="text-xs font-medium text-slate-700">Message</label>
              <textarea
                id="ann-body"
                rows={4}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Include syllabus page references, room, or submission instructions..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              Pin to top of Student Dashboard
            </label>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Send className="h-3.5 w-3.5" />
              Post to {activeSection.label}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-7">
          <h2 className="text-base font-semibold text-slate-900">Published Notices ({state.announcements.length})</h2>
          <div className="mt-4 space-y-3">
            {[...state.announcements]
              .sort((a, b) => Number(b.pinned) - Number(a.pinned))
              .map((ann) => (
                <article
                  key={ann.id}
                  className={`rounded-xl border p-4 ${
                    ann.pinned ? 'border-amber-200 bg-amber-50/40' : 'border-slate-200 bg-slate-50/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-[10px]">
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                        {ann.category}
                      </span>
                      <span className="text-slate-500">{ann.targetSection}</span>
                      <span className="text-slate-400">· {ann.createdAt}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleAnnouncementPin(ann.id)}
                        title={ann.pinned ? 'Unpin' : 'Pin notice'}
                        className={`rounded-lg p-1.5 transition ${
                          ann.pinned ? 'bg-amber-100 text-amber-700' : 'text-slate-400 hover:bg-slate-100'
                        }`}
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAnnouncement(ann.id)}
                        title="Delete announcement"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-slate-900">{ann.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{ann.body}</p>
                </article>
              ))}
          </div>
        </section>
      </div>
    </div>
  );
};
