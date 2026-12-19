import React, { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  Search,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { getMasteryBand, SEMESTER_META } from '../data/bcaSyllabus';
import { useApp } from '../context/AppContext';
import { getSubjectMasteryAvg } from '../utils/adaptive';
import type { UploadedMaterial } from '../types';

const ALLOWED_EXTENSIONS = ['.pdf', '.pptx', '.ppt', '.docx', '.txt', '.md'];
const MAX_FILE_BYTES = 25 * 1024 * 1024;

export const SyllabusHubPage: React.FC = () => {
  const { state, citations, simulateMaterialUpload } = useApp();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [scope, setScope] = useState<'active' | 'all'>('active');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'Theory' | 'Practical' | 'Mandatory'>('ALL');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(searchParams.get('subject'));
  const [drawerMaterial, setDrawerMaterial] = useState<UploadedMaterial | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSubjectId, setUploadSubjectId] = useState<string>('');
  const [uploadKind, setUploadKind] = useState<UploadedMaterial['fileType']>('Notes');

  const semSubjects = useMemo(
    () => state.subjects.filter((s) => s.semester === state.activeSemester),
    [state.subjects, state.activeSemester]
  );

  const selectedUploadSubjectId = uploadSubjectId || semSubjects[0]?.id || state.subjects[0]?.id || '';

  const filteredSubjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.subjects.filter((s) => {
      if (scope === 'active' && s.semester !== state.activeSemester) return false;
      if (typeFilter !== 'ALL' && s.type !== typeFilter) return false;
      if (!q) return true;
      const inUnits = s.units.some(
        (u) =>
          u.title.toLowerCase().includes(q) ||
          u.topics.some((t) => t.toLowerCase().includes(q))
      );
      return s.code.toLowerCase().includes(q) || s.title.toLowerCase().includes(q) || inUnits;
    });
  }, [state.subjects, state.activeSemester, scope, typeFilter, query]);

  const handleFiles = (files: FileList | null) => {
    setUploadError(null);
    if (!files || files.length === 0) return;
    const file = files[0];
    const dot = file.name.lastIndexOf('.');
    const ext = dot >= 0 ? file.name.slice(dot).toLowerCase() : '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setUploadError(`Unsupported file type (${ext || 'unknown'}). Allowed: ${ALLOWED_EXTENSIONS.join(', ')}`);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setUploadError('File exceeds 25 MB prototype limit.');
      return;
    }
    simulateMaterialUpload(file, selectedUploadSubjectId, uploadKind);
  };

  const drawerChunks = useMemo(() => {
    if (!drawerMaterial) return [];
    const exact = citations.filter((c) => c.materialId === drawerMaterial.id);
    if (exact.length > 0) return exact;
    const bySubject = citations.filter((c) => c.subjectId === drawerMaterial.subjectId);
    if (bySubject.length > 0) return bySubject;
    return citations.slice(0, 3);
  }, [drawerMaterial, citations]);

  const activeSemMeta = SEMESTER_META.find((m) => m.semester === state.activeSemester);

  const coverageRows = useMemo(() => {
    const indexedSubjectIds = new Set(citations.map((c) => c.subjectId));
    return SEMESTER_META.map((meta) => {
      const list = state.subjects.filter((s) => s.semester === meta.semester);
      const indexed = list.filter((s) => indexedSubjectIds.has(s.id)).length;
      const planned = Math.max(0, list.length - indexed);
      const pct = list.length > 0 ? Math.round((indexed / list.length) * 100) : 0;
      return {
        semester: meta.semester,
        yearLabel: meta.yearLabel,
        total: list.length,
        indexed,
        planned,
        pct,
      };
    });
  }, [state.subjects, citations]);

  const totalIndexedSubjects = coverageRows.reduce((a, r) => a + r.indexed, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Syllabus &amp; Material Hub</h1>
          <p className="mt-1 text-sm text-slate-600">
            Parsed directly from JIS University R23 BCA Curriculum (101-page PDF) · {state.subjects.length} subjects across 8 semesters.
          </p>
        </div>
        {activeSemMeta && !activeSemMeta.detailedPdfAvailable && scope === 'active' && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
            <AlertCircle className="h-3.5 w-3.5" />
            Sem {activeSemMeta.semester}: Overview table only in PDF excerpt
          </span>
        )}
      </div>

      {/* Curriculum Coverage Summary Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">RAG Citation Coverage Summary (All 8 Semesters)</h2>
            <p className="text-xs text-slate-500">
              {totalIndexedSubjects} of {state.subjects.length} subjects currently indexed with chunked page citations · remaining marked <strong>Planned</strong>.
            </p>
          </div>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-700">
            {Math.round((totalIndexedSubjects / Math.max(1, state.subjects.length)) * 100)}% Indexed
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-2">Semester</th>
                <th className="px-4 py-2">Subjects</th>
                <th className="px-4 py-2">Indexed</th>
                <th className="px-4 py-2">Planned</th>
                <th className="px-4 py-2 w-48">Coverage</th>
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
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                      <span className="w-9 text-right font-mono text-[10px] font-semibold text-slate-600">
                        {row.pct}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Drag & Drop Mock Uploader */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Ingest Textbook / Notes / PDF</h2>
            <p className="text-xs text-slate-500">
              Client-side simulated RAG pipeline: Parsing → Chunking → Embedding → Citation Index.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Target subject for upload"
              value={selectedUploadSubjectId}
              onChange={(e) => setUploadSubjectId(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              {state.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  Sem {s.semester} · {s.code} — {s.title.slice(0, 28)}
                </option>
              ))}
            </select>
            <select
              aria-label="Material type"
              value={uploadKind}
              onChange={(e) => setUploadKind(e.target.value as UploadedMaterial['fileType'])}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="PDF">PDF</option>
              <option value="Textbook">Textbook</option>
              <option value="Notes">Notes</option>
              <option value="Slides">Slides</option>
            </select>
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && fileInputRef.current?.click()}
          className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-7 text-center transition ${
            dragActive
              ? 'border-indigo-500 bg-indigo-50'
              : 'border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/30'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept=".pdf,.pptx,.ppt,.docx,.txt,.md"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-indigo-600 shadow-xs ring-1 ring-slate-200">
            <UploadCloud className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-800">
            Drop lecture PDFs, textbooks, or slides here
          </p>
          <p className="mt-1 text-xs text-slate-500">
            or click to browse · Supports PDF, PPTX, DOCX, TXT, MD (max 25 MB, simulated locally)
          </p>
        </div>

        {uploadError && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {/* Uploaded Materials Table */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {state.uploadedMaterials.map((mat) => {
            const busy = mat.status !== 'indexed' && mat.status !== 'failed';
            return (
              <div
                key={mat.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/40 p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 ring-1 ring-slate-200">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900" title={mat.fileName}>
                        {mat.fileName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        <span className="font-mono font-medium text-slate-700">{mat.subjectCode}</span> · {mat.fileType} · {mat.sizeMB} MB · {mat.pageRangeLabel}
                      </p>
                    </div>
                  </div>

                  {busy ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold capitalize text-indigo-700">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      {mat.status}
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" />
                      {mat.chunkCount} chunks
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        busy ? 'bg-indigo-600' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${mat.progress}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setDrawerMaterial(mat)}
                    className="shrink-0 text-[11px] font-semibold text-indigo-600 transition hover:text-indigo-800 disabled:opacity-40"
                  >
                    View Extracted Citations
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setScope('active')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                scope === 'active' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sem {state.activeSemester} Only
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                scope === 'all' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All 8 Semesters
            </button>
          </div>

          <select
            aria-label="Filter by course type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="ALL">All Types</option>
            <option value="Theory">Theory</option>
            <option value="Practical">Practical / Lab</option>
            <option value="Mandatory">Mandatory</option>
          </select>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search subject, code, or topic..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </div>
      </div>

      {/* Subject Cards */}
      <div className="space-y-3">
        {filteredSubjects.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-medium text-slate-700">No subjects match your filter.</p>
          </div>
        ) : (
          filteredSubjects.map((subject) => {
            const expanded = expandedId === subject.id;
            const avg = getSubjectMasteryAvg(subject.id, state.masteryRecords);
            const band = getMasteryBand(avg);

            return (
              <article
                key={subject.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : subject.id)}
                  className="flex w-full flex-col gap-3 p-5 text-left transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                        {subject.code}
                      </span>
                      <span className="rounded-full border border-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                        Sem {subject.semester} · {subject.type}
                      </span>
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                        {subject.credits} cr · {subject.ltp.l}-{subject.ltp.t}-{subject.ltp.p}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">{subject.pdfPages}</span>
                      {citations.some((c) => c.subjectId === subject.id) ? (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Indexed
                        </span>
                      ) : (
                        <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          Planned
                        </span>
                      )}
                      {subject.isCustom && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
                          <Sparkles className="h-2.5 w-2.5" /> Custom
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-base font-semibold text-slate-900">{subject.title}</h3>
                    {subject.syllabusNote && (
                      <p className="mt-1 text-[11px] text-amber-700">{subject.syllabusNote}</p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-4">
                    <div className="text-right">
                      <span
                        className={`block font-mono text-sm font-bold ${
                          band === 'mastered'
                            ? 'text-emerald-700'
                            : band === 'developing'
                            ? 'text-amber-700'
                            : 'text-rose-600'
                        }`}
                      >
                        {avg}%
                      </span>
                      <span className="text-[10px] text-slate-500">{subject.units.length} unit(s)</span>
                    </div>
                    {expanded ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {expanded && (
                  <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-4 space-y-4">
                    {subject.learningObjective && (
                      <p className="text-xs leading-relaxed text-slate-600">
                        <strong className="text-slate-800">Learning Objective:</strong> {subject.learningObjective}
                      </p>
                    )}

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {subject.units.map((u) => {
                        const uRec = state.masteryRecords.find((r) => r.unitId === u.id);
                        const uMast = uRec?.mastery ?? 50;
                        const uBand = getMasteryBand(uMast);

                        return (
                          <div key={u.id} className="rounded-xl border border-slate-200 bg-white p-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="font-mono text-[10px] font-semibold text-indigo-600">
                                  Unit {u.unitNumber} · p. {u.pdfPage}
                                  {u.lectureHours ? ` · ${u.lectureHours}L` : ''}
                                </span>
                                <h4 className="mt-0.5 text-sm font-semibold text-slate-900">{u.title}</h4>
                              </div>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                                  uBand === 'mastered'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : uBand === 'developing'
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-rose-50 text-rose-700'
                                }`}
                              >
                                {uMast}%
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs text-slate-600">{u.summary}</p>
                            <div className="mt-2.5 flex flex-wrap gap-1">
                              {u.topics.map((topic) => (
                                <span
                                  key={topic}
                                  className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] text-slate-700"
                                >
                                  {topic}
                                </span>
                              ))}
                            </div>
                            <div className="mt-3 flex items-center gap-3 border-t border-slate-100 pt-2.5 text-[11px] font-semibold">
                              <Link
                                to={`/tutor?subject=${encodeURIComponent(subject.id)}&page=${u.pdfPage}`}
                                className="text-indigo-600 hover:text-indigo-800"
                              >
                                Ask Tutor (p. {u.pdfPage})
                              </Link>
                              <Link
                                to={`/quiz?subject=${encodeURIComponent(subject.id)}&unit=${encodeURIComponent(u.id)}`}
                                className="text-slate-600 hover:text-slate-900"
                              >
                                Practice Unit →
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {subject.referenceBooks && subject.referenceBooks.length > 0 && (
                      <div className="text-xs text-slate-500">
                        <strong className="text-slate-700">Reference Books:</strong>{' '}
                        {subject.referenceBooks.join(' · ')}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Extracted Citations Drawer */}
      {drawerMaterial && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
          <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-slate-900">Extracted Citation Chunks</h3>
                <p className="truncate text-xs text-slate-500">{drawerMaterial.fileName}</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerMaterial(null)}
                aria-label="Close citations drawer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5 thin-scrollbar">
              <div className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                Showing {drawerChunks.length} representative sample chunks out of <strong>{drawerMaterial.chunkCount}</strong> indexed vectors ({drawerMaterial.pageCount} pages).
              </div>
              {drawerChunks.map((chunk) => (
                <div key={chunk.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold text-indigo-700">
                      {chunk.subjectCode} · {chunk.unitLabel}
                    </span>
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                      p. {chunk.page}
                    </span>
                  </div>
                  <h4 className="mt-1.5 text-xs font-semibold text-slate-900">{chunk.heading}</h4>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{chunk.excerpt}</p>
                  <div className="mt-2.5 flex justify-end">
                    <Link
                      to={`/tutor?subject=${encodeURIComponent(chunk.subjectId)}&page=${chunk.page}`}
                      onClick={() => setDrawerMaterial(null)}
                      className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                      Cite in AI Tutor →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
