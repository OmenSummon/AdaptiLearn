import React, { useState } from 'react';
import { BookOpenCheck, CheckCircle2, FileText, Sparkles, X, AlertTriangle } from 'lucide-react';
import { parseCustomSyllabusLines, PASTED_BCA_SYLLABUS_TEXT, SEMESTER_META } from '../data/bcaSyllabus';
import { useApp } from '../context/AppContext';

interface SyllabusModalProps {
  open: boolean;
  onClose: () => void;
}

export const SyllabusModal: React.FC<SyllabusModalProps> = ({ open, onClose }) => {
  const { state, reloadDefaultBcaSyllabus, addParsedSubjects, setActiveSemester } = useApp();
  const [pasteText, setPasteText] = useState(
    'YCA7099 | Cloud Native Computing | 4 Credits | Containers & Docker, Kubernetes Scheduling, Service Mesh, Observability'
  );
  const [targetSem, setTargetSem] = useState(state.activeSemester);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);

  if (!open) return null;

  const handleLoadBca = () => {
    reloadDefaultBcaSyllabus();
    setFeedback({
      type: 'ok',
      text: 'Loaded full JIS University R23 BCA Curriculum (Sem 1–8, 101-page PDF mapped with exact module citations).',
    });
  };

  const handleParseCustom = () => {
    const { parsed, errors } = parseCustomSyllabusLines(pasteText, targetSem);
    if (parsed.length === 0) {
      setFeedback({
        type: 'warn',
        text: errors[0] ?? 'No valid lines found. Use format: CODE | Subject Title | Credits | Unit 1, Unit 2',
      });
      return;
    }
    addParsedSubjects(parsed);
    setActiveSemester(targetSem);
    setFeedback({
      type: 'ok',
      text: `Parsed ${parsed.length} subject(s) into Semester ${targetSem}.${errors.length ? ` (${errors.length} skipped)` : ''}`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="syllabus-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 id="syllabus-modal-title" className="text-base font-semibold text-slate-900">
                Syllabus Upload &amp; Parser
              </h2>
              <p className="text-xs text-slate-500">
                Pre-loaded with JIS University R23 BCA PDF (101 pages) or paste custom lines
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-5 overflow-y-auto px-6 py-5 thin-scrollbar">
          {/* Quick pre-loaded BCA syllabus card */}
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-semibold text-indigo-950">
                  <BookOpenCheck className="h-4 w-4 text-indigo-600" />
                  JIS University R23 BCA Curriculum
                </div>
                <p className="mt-1 text-xs text-indigo-800/80">
                  Semesters 1–6 include complete parsed modules, COs, textbooks &amp; exact PDF page tags. Semesters 7–8 reflect the curriculum structure table (Total: 160 credits).
                </p>
              </div>
              <button
                type="button"
                onClick={handleLoadBca}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Load Pasted BCA Syllabus
              </button>
            </div>

            <details className="mt-3">
              <summary className="cursor-pointer text-xs font-medium text-indigo-700 hover:text-indigo-900">
                Inspect pre-parsed BCA syllabus summary text
              </summary>
              <pre className="mt-2 max-h-40 overflow-y-auto rounded-lg border border-indigo-100 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-700 thin-scrollbar">
                {PASTED_BCA_SYLLABUS_TEXT}
              </pre>
            </details>
          </div>

          {/* Custom paste parser */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="custom-syllabus-textarea" className="text-sm font-medium text-slate-800">
                Add Custom Syllabus Lines
              </label>
              <div className="flex items-center gap-2">
                <label htmlFor="target-sem-select" className="text-xs text-slate-500">
                  Target Semester:
                </label>
                <select
                  id="target-sem-select"
                  value={targetSem}
                  onChange={(e) => setTargetSem(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {SEMESTER_META.map((m) => (
                    <option key={m.semester} value={m.semester}>
                      Sem {m.semester} ({m.yearLabel})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Format: <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">CODE | Subject Title | Credits | Unit 1, Unit 2, Unit 3</code>
            </p>
            <textarea
              id="custom-syllabus-textarea"
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 font-mono text-xs text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              placeholder="YCA7099 | Cloud Native Computing | 4 Credits | Docker, Kubernetes, Mesh"
            />
          </div>

          {feedback && (
            <div
              className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs ${
                feedback.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {feedback.type === 'ok' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleParseCustom}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            Parse &amp; Add Lines
          </button>
        </div>
      </div>
    </div>
  );
};
