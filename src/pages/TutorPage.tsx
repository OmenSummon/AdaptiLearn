import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookMarked,
  BrainCircuit,
  FileSearch,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RichText } from '../components/RichText';
import { CodeRunnerCard } from '../components/CodeRunnerCard';
import { SyllabusDiagram } from '../components/SyllabusDiagram';
import { isGeminiConfigured } from '../utils/geminiTutor';
import type { ExplanationDepth } from '../types';

const DEPTH_OPTIONS: Array<{ id: ExplanationDepth; label: string; desc: string }> = [
  { id: 'analogy', label: 'Simple Analogy', desc: 'Intuition first' },
  { id: 'summary', label: 'Exam Summary', desc: 'High-yield points' },
  { id: 'technical', label: 'Deep Technical', desc: 'Rigorous & formal' },
];

const PRESET_PROMPTS = [
  'Explain AVL tree rotations step by step',
  'Show an ER model example with cardinality',
  'Explain CIDR subnetting for /26',
  'Show C pointer swap code example',
  'Show Java interface dynamic dispatch code',
  'Explain BCNF vs 3NF with an example',
  'Why does thrashing happen in virtual memory paging?',
];

export const TutorPage: React.FC = () => {
  const {
    state,
    activeProfile,
    citations,
    sendTutorMessage,
    clearTutorChat,
    recordTutorFeedback,
    dismissDepthAutoNotice,
  } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const endRef = useRef<HTMLDivElement | null>(null);
  const autoSentRef = useRef(false);

  const initialSubject = searchParams.get('subject') ?? '';
  const initialPageParam = Number(searchParams.get('page') ?? 0);
  const initialPromptParam = searchParams.get('prompt') ?? '';
  const autoSendParam = searchParams.get('autoSend') === '1';

  const [subjectFilter, setSubjectFilter] = useState<string>(initialSubject);
  const [depth, setDepth] = useState<ExplanationDepth>(
    activeProfile.id === 'beginner'
      ? 'analogy'
      : activeProfile.id === 'exam-ready'
      ? 'technical'
      : 'summary'
  );
  const [input, setInput] = useState(autoSendParam ? '' : initialPromptParam);
  const [highlightedChunkId, setHighlightedChunkId] = useState<string | null>(null);
  const [selectedPageChip, setSelectedPageChip] = useState<number | null>(
    initialPageParam > 0 ? initialPageParam : null
  );

  // Auto-send once when arriving from Mock Test "Explain with Tutor"
  useEffect(() => {
    if (autoSendParam && initialPromptParam && !autoSentRef.current) {
      autoSentRef.current = true;
      sendTutorMessage(initialPromptParam, depth, initialSubject || undefined);
      setSearchParams(initialSubject ? { subject: initialSubject } : {}, { replace: true });
    }
  }, [autoSendParam, initialPromptParam, depth, initialSubject, sendTutorMessage, setSearchParams]);

  // Sync depth nicely when user toggles demo profile
  useEffect(() => {
    setDepth(
      activeProfile.id === 'beginner'
        ? 'analogy'
        : activeProfile.id === 'exam-ready'
        ? 'technical'
        : 'summary'
    );
  }, [activeProfile.id]);

  // Auto scroll chat
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state.chatMessages.length, state.chatMessages[state.chatMessages.length - 1]?.content]);

  const filteredCitations = useMemo(() => {
    return citations.filter((c) => {
      if (subjectFilter && c.subjectId !== subjectFilter) return false;
      if (selectedPageChip !== null && c.page !== selectedPageChip) return false;
      return true;
    });
  }, [citations, subjectFilter, selectedPageChip]);

  const pageChips = useMemo(() => {
    const base = subjectFilter
      ? citations.filter((c) => c.subjectId === subjectFilter)
      : citations;
    return Array.from(new Set(base.map((c) => c.page))).sort((a, b) => a - b);
  }, [citations, subjectFilter]);

  const jumpToCitation = (page: number, code?: string) => {
    const match = citations.find(
      (c) => c.page === page && (!code || c.subjectCode.toUpperCase() === code.toUpperCase())
    );
    setSubjectFilter('');
    setSelectedPageChip(null);
    if (match) {
      setHighlightedChunkId(match.id);
      window.setTimeout(() => {
        document.getElementById(`chunk-${match.id}`)?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 60);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendTutorMessage(input, depth, subjectFilter || undefined);
    setInput('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Buddy — Grounded AI Tutor</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Syllabus-grounded explanations with inline R23 BCA citations and simple visual diagrams.
            {!isGeminiConfigured() && (
              <span className="ml-2 rounded border border-brick-line bg-brick-soft px-1.5 py-0.5 text-[11px] font-medium text-brick">
                API key missing in .env.local
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={clearTutorChat}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-rose-700"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Chat
        </button>
      </div>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT: Syllabus / Page Citation Drawer */}
        <aside className="flex max-h-[72vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-5 xl:col-span-4">
          <div className="border-b border-slate-100 px-4 py-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <FileSearch className="h-4 w-4 text-indigo-600" />
              Syllabus &amp; Page Citation Drawer
            </div>
            <div className="mt-3 flex gap-2">
              <select
                aria-label="Filter citations by subject"
                value={subjectFilter}
                onChange={(e) => {
                  setSubjectFilter(e.target.value);
                  setSelectedPageChip(null);
                }}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                <option value="">All 8 Semesters ({state.subjects.length} subjects)</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
                  const list = state.subjects.filter((s) => s.semester === sem);
                  if (list.length === 0) return null;
                  return (
                    <optgroup key={sem} label={`Semester ${sem}`}>
                      {list.map((s) => {
                        const isIndexed = citations.some((c) => c.subjectId === s.id);
                        return (
                          <option key={s.id} value={s.id}>
                            {s.code} — {s.title.slice(0, 22)} [{isIndexed ? 'Indexed' : 'Planned'}]
                          </option>
                        );
                      })}
                    </optgroup>
                  );
                })}
              </select>
            </div>
            {subjectFilter && !citations.some((c) => c.subjectId === subjectFilter) && (
              <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[10px] text-amber-800">
                <strong>Planned coverage:</strong> Detailed chunks aren’t indexed yet for this subject; Tutor falls back to related BCA references.
              </p>
            )}

            {/* Clickable page chips */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedPageChip(null)}
                className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold transition ${
                  selectedPageChip === null
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Pages
              </button>
              {pageChips.map((pg) => (
                <button
                  key={pg}
                  type="button"
                  onClick={() => setSelectedPageChip(selectedPageChip === pg ? null : pg)}
                  className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold transition ${
                    selectedPageChip === pg
                      ? 'bg-indigo-600 text-white'
                      : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                  }`}
                >
                  p. {pg}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5 thin-scrollbar">
            {filteredCitations.map((chunk) => {
              const active = highlightedChunkId === chunk.id;
              return (
                <div
                  key={chunk.id}
                  id={`chunk-${chunk.id}`}
                  onClick={() => setHighlightedChunkId(chunk.id)}
                  className={`cursor-pointer rounded-xl border p-3 transition ${
                    active
                      ? 'border-indigo-400 bg-indigo-50/70 ring-2 ring-indigo-100'
                      : 'border-slate-200 bg-slate-50/50 hover:border-indigo-200 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-indigo-700">
                      <BookMarked className="h-3 w-3" />
                      {chunk.subjectCode} · {chunk.unitLabel}
                    </span>
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                      p. {chunk.page}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-xs font-semibold text-slate-900">{chunk.heading}</h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{chunk.excerpt}</p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      sendTutorMessage(`Explain ${chunk.heading} from ${chunk.subjectCode} p. ${chunk.page}`, depth, chunk.subjectId);
                    }}
                    className="mt-2 text-[10px] font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    Ask about this excerpt →
                  </button>
                </div>
              );
            })}
          </div>
        </aside>

        {/* RIGHT: Chat UI */}
        <section className="flex h-[72vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-7 xl:col-span-8">
          {/* Depth Selector bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/60 px-4 py-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <BrainCircuit className="h-4 w-4 text-indigo-600" />
              Explanation Depth:
            </div>
            <div className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
              {DEPTH_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setDepth(opt.id);
                    dismissDepthAutoNotice();
                  }}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    depth === opt.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                  title={opt.desc}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Auto-adjusted depth notice with Undo */}
          {state.lastDepthAutoNotice && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 bg-indigo-50/80 px-4 py-2 text-[11px] text-indigo-900">
              <span>
                Switched to{' '}
                <strong>
                  {DEPTH_OPTIONS.find((d) => d.id === state.lastDepthAutoNotice?.to)?.label}
                </strong>{' '}
                based on your feedback ({state.lastDepthAutoNotice.reason}).
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (state.lastDepthAutoNotice) setDepth(state.lastDepthAutoNotice.from);
                    dismissDepthAutoNotice();
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-white px-2 py-0.5 font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  <Undo2 className="h-3 w-3" />
                  Undo
                </button>
                <button
                  type="button"
                  onClick={dismissDepthAutoNotice}
                  aria-label="Dismiss depth notice"
                  className="text-indigo-500 hover:text-indigo-800"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto p-4 thin-scrollbar">
            {state.chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 sm:max-w-[82%] ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-sm text-white shadow-xs'
                      : 'border border-slate-200 bg-slate-50/70 text-slate-800'
                  }`}
                >
                  {msg.role === 'assistant' && msg.depth && (
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-indigo-600">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="h-3 w-3" />
                        {DEPTH_OPTIONS.find((d) => d.id === msg.depth)?.label}
                      </span>
                      <span className="font-mono font-normal text-slate-400">{msg.timestamp}</span>
                    </div>
                  )}

                  {msg.role === 'user' ? (
                    <p className="text-sm leading-relaxed">{msg.content}</p>
                  ) : (
                    <div>
                      {msg.isStreaming && !msg.content ? (
                        <div className="flex items-center gap-2 py-1 text-xs text-ink-muted">
                          <span className="h-2 w-2 animate-pulse rounded-full bg-pine" />
                          <span>Buddy is thinking…</span>
                        </div>
                      ) : (
                        <RichText text={msg.content} onCitationClick={jumpToCitation} />
                      )}
                      {msg.isStreaming && msg.content && <span className="streaming-cursor" />}
                      {!msg.isStreaming && msg.diagramKind && <SyllabusDiagram kind={msg.diagramKind} />}
                      {!msg.isStreaming && msg.codeSnippet && <CodeRunnerCard snippet={msg.codeSnippet} />}
                    </div>
                  )}

                  {msg.role === 'assistant' && msg.citations && msg.citations.length > 0 && !msg.isStreaming && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2.5">
                      <span className="text-[10px] font-semibold text-slate-500">Sources:</span>
                      {msg.citations.map((ref) => (
                        <button
                          key={ref.chunkId}
                          type="button"
                          onClick={() => jumpToCitation(ref.page, ref.subjectCode)}
                          className="rounded-md border border-indigo-200 bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-indigo-700 transition hover:bg-indigo-50"
                        >
                          {ref.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Feedback Loop Controls */}
                  {msg.role === 'assistant' && !msg.isStreaming && (() => {
                    const fb = state.tutorFeedback.find((f) => f.messageId === msg.id);
                    const msgDepth = msg.depth ?? depth;
                    const triggerFeedback = (update: { helpful?: 'up' | 'down'; pace?: 'too_easy' | 'too_hard' }) => {
                      const shifted = recordTutorFeedback(msg.id, msgDepth, update);
                      if (shifted) setDepth(shifted);
                    };

                    return (
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2 text-[10px]">
                        <div className="flex items-center gap-1.5">
                          <span className="text-slate-500">Helpful?</span>
                          <button
                            type="button"
                            onClick={() => triggerFeedback({ helpful: 'up' })}
                            aria-label="Helpful"
                            className={`rounded-md border px-1.5 py-0.5 transition ${
                              fb?.helpful === 'up'
                                ? 'border-emerald-300 bg-emerald-100 text-emerald-700'
                                : 'border-slate-200 bg-white text-slate-500 hover:text-emerald-700'
                            }`}
                          >
                            <ThumbsUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => triggerFeedback({ helpful: 'down' })}
                            aria-label="Not helpful"
                            className={`rounded-md border px-1.5 py-0.5 transition ${
                              fb?.helpful === 'down'
                                ? 'border-rose-300 bg-rose-100 text-rose-700'
                                : 'border-slate-200 bg-white text-slate-500 hover:text-rose-700'
                            }`}
                          >
                            <ThumbsDown className="h-3 w-3" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => triggerFeedback({ pace: 'too_easy' })}
                            className={`rounded-md border px-2 py-0.5 font-medium transition ${
                              fb?.pace === 'too_easy'
                                ? 'border-sky-300 bg-sky-100 text-sky-800'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:text-sky-700'
                            }`}
                          >
                            Too easy
                          </button>
                          <button
                            type="button"
                            onClick={() => triggerFeedback({ pace: 'too_hard' })}
                            className={`rounded-md border px-2 py-0.5 font-medium transition ${
                              fb?.pace === 'too_hard'
                                ? 'border-amber-300 bg-amber-100 text-amber-800'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:text-amber-700'
                            }`}
                          >
                            Too hard
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {msg.role === 'assistant' && msg.suggestedFollowUps && !msg.isStreaming && (
                  <div className="mt-2 flex max-w-[90%] flex-wrap gap-1.5">
                    {msg.suggestedFollowUps.map((fup) => (
                      <button
                        key={fup}
                        type="button"
                        onClick={() => sendTutorMessage(fup, depth, subjectFilter || undefined)}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        {fup}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div ref={endRef} />
          </div>

          {/* Preset prompts + Input */}
          <div className="border-t border-slate-100 bg-white p-3.5">
            <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1 thin-scrollbar">
              {PRESET_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => sendTutorMessage(p, depth, subjectFilter || undefined)}
                  className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {p}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Buddy a BCA syllabus question (e.g., BCNF, AVL rotations, thrashing)..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
                Send
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
};
