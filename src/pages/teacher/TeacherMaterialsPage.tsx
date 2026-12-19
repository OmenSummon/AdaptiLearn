import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileText, Loader2, Upload } from 'lucide-react';
import { SEMESTER_META } from '../../data/bcaSyllabus';
import { useApp } from '../../context/AppContext';
import type { UploadedMaterial } from '../../types';

export const TeacherMaterialsPage: React.FC = () => {
  const { state, citations, simulateTeacherMetadataUpload } = useApp();

  const [fileName, setFileName] = useState('');
  const [subjectId, setSubjectId] = useState('yca4001');
  const [fileType, setFileType] = useState<UploadedMaterial['fileType']>('Slides');
  const [pageCount, setPageCount] = useState(24);

  const coverageRows = useMemo(() => {
    const indexedIds = new Set(citations.map((c) => c.subjectId));
    return SEMESTER_META.map((meta) => {
      const list = state.subjects.filter((s) => s.semester === meta.semester);
      const indexed = list.filter((s) => indexedIds.has(s.id)).length;
      return {
        semester: meta.semester,
        yearLabel: meta.yearLabel,
        total: list.length,
        indexed,
        planned: Math.max(0, list.length - indexed),
        pct: list.length > 0 ? Math.round((indexed / list.length) * 100) : 0,
      };
    });
  }, [state.subjects, citations]);

  const handleSubmit = (e: React.FormEvent) => {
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Course Materials &amp; Index Coverage</h1>
        <p className="mt-0.5 text-sm text-slate-600">
          Upload syllabus packs, lecture slides, or textbook excerpts and monitor RAG indexing coverage across Sem 1–8.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Upload Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Upload Material (Mock)</h2>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="tm-name" className="text-xs font-medium text-slate-700">Material Title / File Name</label>
              <input
                id="tm-name"
                type="text"
                required
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="e.g., DBMS_Transactions_ACID_Deck.pdf"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="tm-sub" className="text-xs font-medium text-slate-700">Course Subject</label>
              <select
                id="tm-sub"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs"
              >
                {state.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    Sem {s.semester} · {s.code} — {s.title.slice(0, 28)}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="tm-type" className="text-xs font-medium text-slate-700">Type</label>
                <select
                  id="tm-type"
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
              <div>
                <label htmlFor="tm-pages" className="text-xs font-medium text-slate-700">Pages</label>
                <input
                  id="tm-pages"
                  type="number"
                  min={1}
                  max={500}
                  value={pageCount}
                  onChange={(e) => setPageCount(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload &amp; Index Material
            </button>
          </form>
        </section>

        {/* Material Packs List */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">Syllabus &amp; Notes Packs ({state.uploadedMaterials.length})</h2>
          <div className="mt-4 space-y-2.5">
            {state.uploadedMaterials.map((mat) => {
              const busy = mat.status !== 'indexed' && mat.status !== 'failed';
              return (
                <div key={mat.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 ring-1 ring-slate-200">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900">{mat.fileName}</p>
                        <p className="text-[11px] text-slate-500">
                          <span className="font-mono font-medium text-slate-700">{mat.subjectCode}</span> · {mat.fileType} · {mat.pageCount} pp · {mat.chunkCount} chunks · {mat.uploadedAt}
                        </p>
                      </div>
                    </div>

                    {busy ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Indexing…
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Indexed
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${busy ? 'bg-indigo-600' : 'bg-emerald-500'}`}
                      style={{ width: `${mat.progress}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Coverage Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">Subject Index Coverage (Semesters 1–8)</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Semester</th>
                <th className="px-4 py-2.5">Total Subjects</th>
                <th className="px-4 py-2.5">Indexed</th>
                <th className="px-4 py-2.5">Planned</th>
                <th className="px-4 py-2.5 w-56">Coverage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {coverageRows.map((row) => (
                <tr key={row.semester} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2 font-medium text-slate-800">
                    Sem {row.semester} <span className="text-slate-400">({row.yearLabel})</span>
                  </td>
                  <td className="px-4 py-2 font-mono text-slate-700">{row.total}</td>
                  <td className="px-4 py-2 font-mono font-semibold text-emerald-700">{row.indexed}</td>
                  <td className="px-4 py-2 font-mono text-slate-500">{row.planned}</td>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${row.pct}%` }} />
                      </div>
                      <span className="w-9 text-right font-mono text-[10px] font-semibold text-slate-600">{row.pct}%</span>
                    </div>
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
