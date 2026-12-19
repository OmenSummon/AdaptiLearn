import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RETRIEVAL_CURVE_MOCK } from '../data/teacherAndEval';
import { useApp } from '../context/AppContext';

export const EvaluationPage: React.FC = () => {
  const { state, addEvaluationEntry, deleteEvaluationEntry } = useApp();

  const [participantId, setParticipantId] = useState('P07');
  const [cohort, setCohort] = useState<'AdaptiLearn' | 'Control'>('AdaptiLearn');
  const [preQuizScore, setPreQuizScore] = useState(48);
  const [postQuizScore, setPostQuizScore] = useState(82);
  const [hitRateAt3, setHitRateAt3] = useState(89);
  const [citationCorrectness, setCitationCorrectness] = useState(93);
  const [userRating, setUserRating] = useState(5);
  const [note, setNote] = useState('');

  const summary = useMemo(() => {
    const adapt = state.evaluationEntries.filter((e) => e.cohort === 'AdaptiLearn');
    const ctrl = state.evaluationEntries.filter((e) => e.cohort === 'Control');
    const avg = (arr: number[]) =>
      arr.length > 0 ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0;

    const adaptPre = avg(adapt.map((e) => e.preQuizScore));
    const adaptPost = avg(adapt.map((e) => e.postQuizScore));
    const ctrlPre = avg(ctrl.map((e) => e.preQuizScore));
    const ctrlPost = avg(ctrl.map((e) => e.postQuizScore));

    return {
      adaptGain: adaptPost - adaptPre,
      ctrlGain: ctrlPost - ctrlPre,
      hitAt3: avg(adapt.map((e) => e.hitRateAt3)),
      citeAcc: avg(adapt.map((e) => e.citationCorrectness)),
      avgRating:
        adapt.length > 0
          ? (adapt.reduce((a, b) => a + b.userRating, 0) / adapt.length).toFixed(1)
          : '—',
      cohortBars: [
        { group: 'AdaptiLearn', Pre: adaptPre, Post: adaptPost },
        { group: 'Control (Static PDF)', Pre: ctrlPre, Post: ctrlPost },
      ],
    };
  }, [state.evaluationEntries]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!participantId.trim()) return;
    addEvaluationEntry({
      participantId: participantId.trim().slice(0, 20),
      cohort,
      preQuizScore: Number(preQuizScore),
      postQuizScore: Number(postQuizScore),
      hitRateAt3: cohort === 'Control' ? 0 : Number(hitRateAt3),
      citationCorrectness: cohort === 'Control' ? 0 : Number(citationCorrectness),
      userRating: Number(userRating),
      note: note.trim().slice(0, 140) || 'Pilot observation logged locally.',
    });
    const nextNum = state.evaluationEntries.length + 2;
    setParticipantId(`P${String(nextNum).padStart(2, '0')}`);
    setNote('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
            Prototype Mock Metrics — Clearly Labelled Synthetic Pilot Data
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Evaluation &amp; Research Metrics</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Track pre/post quiz score gains, RAG Hit Rate@k, citation correctness, and user satisfaction ratings.
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <span className="text-xs text-slate-500">Pre → Post Score Gain (Mock)</span>
          <p className="mt-2 text-3xl font-bold text-emerald-700">+{summary.adaptGain}%</p>
          <p className="mt-1 text-xs text-slate-500">vs. +{summary.ctrlGain}% Control group</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <span className="text-xs text-slate-500">Retrieval Hit Rate@3 (Mock)</span>
          <p className="mt-2 text-3xl font-bold text-indigo-700">{summary.hitAt3}%</p>
          <p className="mt-1 text-xs text-slate-500">Chunked R23 syllabus index</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <span className="text-xs text-slate-500">Citation Correctness (Mock)</span>
          <p className="mt-2 text-3xl font-bold text-sky-700">{summary.citeAcc}%</p>
          <p className="mt-1 text-xs text-slate-500">Verified page-to-claim alignment</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <span className="text-xs text-slate-500">Mean User Rating (Mock)</span>
          <p className="mt-2 text-3xl font-bold text-amber-600">{summary.avgRating} / 5</p>
          <p className="mt-1 text-xs text-slate-500">{state.tutorFeedback.length} live tutor votes recorded</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <BarChart3 className="h-4 w-4 text-indigo-600" />
            Pre- vs. Post-Quiz Mean Score (%)
          </div>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.cohortBars} margin={{ top: 10, right: 16, left: -14, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dedcd3" vertical={false} />
                <XAxis dataKey="group" tick={{ fontSize: 11, fill: '#4e4d47' }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#6d6b62' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #dedcd3', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Pre" fill="#a8a599" radius={[4, 4, 0, 0]} maxBarSize={44} />
                <Bar dataKey="Post" fill="#1e4d3b" radius={[4, 4, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-semibold text-slate-900">Retrieval Accuracy — Hit Rate@k (%)</h2>
          <p className="text-xs text-slate-500">Synthetic comparison: Metadata-aware chunking vs. naive keyword baseline.</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={RETRIEVAL_CURVE_MOCK} margin={{ top: 10, right: 16, left: -14, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dedcd3" vertical={false} />
                <XAxis dataKey="k" tick={{ fontSize: 11, fill: '#4e4d47' }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#6d6b62' }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #dedcd3', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="adaptive" name="AdaptiLearn Hybrid RAG" stroke="#1e4d3b" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="baseline" name="BM25 Baseline" stroke="#8b887d" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Methodology Note + Input Form */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-indigo-950">
            <BookOpen className="h-4 w-4 text-indigo-600" />
            Methodology Note
          </div>
          <p className="text-xs leading-relaxed text-indigo-900/90">
            All baseline numbers displayed on this prototype page are <strong>mock synthetic values</strong> prepared for capstone evaluation UI review—not real human-subject results.
          </p>
          <ul className="list-disc space-y-1 pl-4 text-xs text-indigo-900/80">
            <li><strong>Study design:</strong> Randomized pre/post comparison (Control static PDF vs. AdaptiLearn adaptive tutor + SM-2).</li>
            <li><strong>RAG Retrieval:</strong> Hit Rate@k checks whether the ground-truth syllabus page appears in the top-k retrieved chunks.</li>
            <li><strong>Citation Correctness:</strong> Human rubric verifies each cited <code className="font-mono">[CODE p. XX]</code> supports the claim.</li>
            <li><strong>Use the form</strong> to record real pilot observations locally into <code className="font-mono">localStorage</code>; charts update immediately.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-2">
          <h2 className="text-sm font-semibold text-slate-900">Log Pilot Evaluation Observation</h2>
          <form onSubmit={handleSubmit} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="ev-pid" className="text-xs font-medium text-slate-700">Participant ID</label>
              <input
                id="ev-pid"
                type="text"
                required
                value={participantId}
                onChange={(e) => setParticipantId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor="ev-cohort" className="text-xs font-medium text-slate-700">Cohort</label>
              <select
                id="ev-cohort"
                value={cohort}
                onChange={(e) => setCohort(e.target.value as 'AdaptiLearn' | 'Control')}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
              >
                <option value="AdaptiLearn">AdaptiLearn</option>
                <option value="Control">Control</option>
              </select>
            </div>
            <div>
              <label htmlFor="ev-rating" className="text-xs font-medium text-slate-700">Rating (1–5)</label>
              <input
                id="ev-rating"
                type="number"
                min={1}
                max={5}
                value={userRating}
                onChange={(e) => setUserRating(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs"
              />
            </div>

            <div>
              <label htmlFor="ev-pre" className="text-xs font-medium text-slate-700">Pre-Quiz (%)</label>
              <input
                id="ev-pre"
                type="number"
                min={0}
                max={100}
                value={preQuizScore}
                onChange={(e) => setPreQuizScore(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor="ev-post" className="text-xs font-medium text-slate-700">Post-Quiz (%)</label>
              <input
                id="ev-post"
                type="number"
                min={0}
                max={100}
                value={postQuizScore}
                onChange={(e) => setPostQuizScore(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor="ev-hit" className="text-xs font-medium text-slate-700">Hit@3 / Citation (%)</label>
              <div className="mt-1 flex gap-1.5">
                <input
                  id="ev-hit"
                  type="number"
                  min={0}
                  max={100}
                  value={hitRateAt3}
                  disabled={cohort === 'Control'}
                  onChange={(e) => setHitRateAt3(Number(e.target.value))}
                  className="w-1/2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 font-mono text-xs disabled:opacity-50"
                />
                <input
                  aria-label="Citation correctness percent"
                  type="number"
                  min={0}
                  max={100}
                  value={citationCorrectness}
                  disabled={cohort === 'Control'}
                  onChange={(e) => setCitationCorrectness(Number(e.target.value))}
                  className="w-1/2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 font-mono text-xs disabled:opacity-50"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="ev-note" className="text-xs font-medium text-slate-700">Note</label>
              <input
                id="ev-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Key observation from session..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Entry
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Recorded Observations Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">Pilot Observation Log ({state.evaluationEntries.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">ID</th>
                <th className="px-4 py-2.5">Cohort</th>
                <th className="px-4 py-2.5">Pre → Post</th>
                <th className="px-4 py-2.5">Hit@3</th>
                <th className="px-4 py-2.5">Citation</th>
                <th className="px-4 py-2.5">Rating</th>
                <th className="px-4 py-2.5">Note</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.evaluationEntries.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2 font-mono font-semibold text-slate-800">{row.participantId}</td>
                  <td className="px-4 py-2">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${row.cohort === 'AdaptiLearn' ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-600'}`}>
                      {row.cohort}
                    </span>
                  </td>
                  <td className="px-4 py-2 font-mono">
                    {row.preQuizScore}% → <strong className="text-emerald-700">{row.postQuizScore}%</strong>
                  </td>
                  <td className="px-4 py-2 font-mono text-slate-600">{row.cohort === 'Control' ? '—' : `${row.hitRateAt3}%`}</td>
                  <td className="px-4 py-2 font-mono text-slate-600">{row.cohort === 'Control' ? '—' : `${row.citationCorrectness}%`}</td>
                  <td className="px-4 py-2 font-mono text-amber-700">{row.userRating}/5</td>
                  <td className="px-4 py-2 max-w-xs truncate text-slate-600" title={row.note}>{row.note}</td>
                  <td className="px-4 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => deleteEvaluationEntry(row.id)}
                      aria-label={`Remove entry ${row.participantId}`}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
