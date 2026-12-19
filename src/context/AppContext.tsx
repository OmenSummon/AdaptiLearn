import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { BCA_SUBJECTS } from '../data/bcaSyllabus';
import { CITATION_CHUNKS, INITIAL_MATERIALS } from '../data/citations';
import {
  buildInitialFlashcards,
  computeSm2Update,
  isCardDueTodayOrOverdue,
} from '../data/flashcards';
import {
  buildMasteryForProfile,
  buildSpacedRepetitionQueue,
  STUDENT_PROFILES,
} from '../data/profiles';
import { INITIAL_EVALUATION_ENTRIES } from '../data/teacherAndEval';
import {
  INITIAL_ANNOUNCEMENTS,
  INITIAL_ASSIGNMENTS,
  INITIAL_FLAGGED_ANSWERS,
  type ClassAnnouncement,
  type FlaggedTutorAnswer,
  type TeacherAssignment,
} from '../data/teacher/operations';
import { TEACHER_SECTIONS } from '../data/teacher/sections';
import type {
  AppState,
  ChatMessage,
  CitationChunk,
  EvaluationEntry,
  ExplanationDepth,
  QuizSessionSummary,
  Sm2Rating,
  StudentProfile,
  StudentProfileId,
  SyllabusSubject,
  TutorFeedbackEntry,
  UploadedMaterial,
  UserRole,
} from '../types';
import { generateMockTutorReply } from '../utils/adaptive';
import { callBuddyGeminiTutor } from '../utils/geminiTutor';
import {
  buildDefaultExamSchedule,
  generateWeeklyStudyPlan,
  resolveTutorRichExtras,
} from '../utils/studyPlanner';

const STORAGE_KEY = 'adaptilearn_bca_state_v1';
const DEPTH_ORDER: ExplanationDepth[] = ['analogy', 'summary', 'technical'];

function createInitialMessages(profileId: StudentProfileId): ChatMessage[] {
  const profile = STUDENT_PROFILES.find((p) => p.id === profileId) ?? STUDENT_PROFILES[1];
  return [
    {
      id: 'msg-welcome',
      role: 'assistant',
      depth: profileId === 'beginner' ? 'analogy' : profileId === 'exam-ready' ? 'technical' : 'summary',
      timestamp: 'Now',
      content: `Hi **${profile.studentName.split(' ')[0]}** — I’m **Buddy**, your personal adaptive study assistant on AdaptiLearn for the **JIS University R23 BCA Curriculum**.\n\nAsk me any syllabus topic and I’ll respond with:\n- **Part 1 — Detailed Explanation** grounded in your BCA courses (e.g., **[YCA4001 p. 56]**, **[YCA2001 p. 26]**)\n- **Part 2 — Simple Diagram** rendered as a clean monospace visual right inside the chat.`,
      citations: [
        { chunkId: 'cit-dbms-norm', label: 'YCA4001 · Module 5 (p. 56)', page: 56, subjectCode: 'YCA4001' },
        { chunkId: 'cit-ds-trees', label: 'YCA2001 · Module 3 (p. 26)', page: 26, subjectCode: 'YCA2001' },
      ],
      suggestedFollowUps: [
        'Explain AVL tree rotations step by step',
        'Show an ER model example with cardinality',
        'Explain CIDR subnetting for /26',
        'Show C pointer swap code example',
      ],
    },
  ];
}

function buildDefaultState(profileId: StudentProfileId = 'struggling'): AppState {
  const profile = STUDENT_PROFILES.find((p) => p.id === profileId) ?? STUDENT_PROFILES[1];
  const masteryRecords = buildMasteryForProfile(profile.id, BCA_SUBJECTS);
  const examSchedule = buildDefaultExamSchedule(BCA_SUBJECTS, profile.defaultSemester);
  const studyPlan = generateWeeklyStudyPlan(
    BCA_SUBJECTS,
    masteryRecords,
    examSchedule,
    profile.defaultSemester
  );

  return {
    activeSemester: profile.defaultSemester,
    activeProfileId: profile.id,
    userRole: 'student',
    activeTeacherSection: TEACHER_SECTIONS[0].id,
    assignments: INITIAL_ASSIGNMENTS,
    announcements: INITIAL_ANNOUNCEMENTS,
    flaggedTutorAnswers: INITIAL_FLAGGED_ANSWERS,
    subjects: BCA_SUBJECTS,
    masteryRecords,
    uploadedMaterials: INITIAL_MATERIALS,
    spacedRepetitionQueue: buildSpacedRepetitionQueue(profile.id),
    flashcards: buildInitialFlashcards(),
    examSchedule,
    studyPlan,
    chatMessages: createInitialMessages(profile.id),
    tutorFeedback: [],
    tutorRollingScore: 0,
    lastDepthAutoNotice: null,
    quizHistory: [],
    evaluationEntries: INITIAL_EVALUATION_ENTRIES,
    syllabusLoadedFromPaste: true,
    lastUpdatedAt: new Date().toISOString(),
  };
}

function loadPersistedState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildDefaultState('struggling');
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || !Array.isArray(parsed.subjects) || !Array.isArray(parsed.masteryRecords)) {
      return buildDefaultState('struggling');
    }
    const base = buildDefaultState(parsed.activeProfileId ?? 'struggling');
    return {
      ...base,
      ...parsed,
      flashcards: Array.isArray(parsed.flashcards) && parsed.flashcards.length > 0 ? parsed.flashcards : base.flashcards,
      examSchedule: Array.isArray(parsed.examSchedule) && parsed.examSchedule.length > 0 ? parsed.examSchedule : base.examSchedule,
      studyPlan: Array.isArray(parsed.studyPlan) && parsed.studyPlan.length > 0 ? parsed.studyPlan : base.studyPlan,
      tutorFeedback: Array.isArray(parsed.tutorFeedback) ? parsed.tutorFeedback : [],
      evaluationEntries: Array.isArray(parsed.evaluationEntries) && parsed.evaluationEntries.length > 0 ? parsed.evaluationEntries : base.evaluationEntries,
      userRole: parsed.userRole === 'teacher' ? 'teacher' : 'student',
      activeTeacherSection:
        typeof parsed.activeTeacherSection === 'string' && parsed.activeTeacherSection
          ? parsed.activeTeacherSection
          : base.activeTeacherSection,
      assignments: Array.isArray(parsed.assignments) && parsed.assignments.length > 0 ? parsed.assignments : base.assignments,
      announcements: Array.isArray(parsed.announcements) ? parsed.announcements : base.announcements,
      flaggedTutorAnswers: Array.isArray(parsed.flaggedTutorAnswers) && parsed.flaggedTutorAnswers.length > 0 ? parsed.flaggedTutorAnswers : base.flaggedTutorAnswers,
      tutorRollingScore: typeof parsed.tutorRollingScore === 'number' ? parsed.tutorRollingScore : 0,
      lastDepthAutoNotice: parsed.lastDepthAutoNotice ?? null,
    };
  } catch {
    return buildDefaultState('struggling');
  }
}

interface AppContextValue {
  state: AppState;
  activeProfile: StudentProfile;
  citations: CitationChunk[];
  dueFlashcardCount: number;
  setActiveSemester: (semester: number) => void;
  setUserRole: (role: UserRole) => void;
  isSwitchingRole: boolean;
  setActiveTeacherSection: (sectionId: string) => void;
  addAssignment: (payload: Omit<TeacherAssignment, 'id' | 'completedCount' | 'createdAt'>) => void;
  addAnnouncement: (payload: Omit<ClassAnnouncement, 'id' | 'createdAt' | 'author'>) => void;
  toggleAnnouncementPin: (id: string) => void;
  deleteAnnouncement: (id: string) => void;
  updateFlaggedAnswerStatus: (id: string, status: FlaggedTutorAnswer['status']) => void;
  switchStudentProfile: (profileId: StudentProfileId) => void;
  addParsedSubjects: (newSubjects: SyllabusSubject[]) => void;
  reloadDefaultBcaSyllabus: () => void;
  simulateMaterialUpload: (
    file: File,
    subjectId: string,
    fileType: UploadedMaterial['fileType'],
    uploadedBy?: 'student' | 'teacher'
  ) => void;
  simulateTeacherMetadataUpload: (payload: {
    fileName: string;
    subjectId: string;
    fileType: UploadedMaterial['fileType'];
    pageCount: number;
  }) => void;
  sendTutorMessage: (prompt: string, depth: ExplanationDepth, subjectId?: string) => void;
  clearTutorChat: () => void;
  recordTutorFeedback: (
    messageId: string,
    depth: ExplanationDepth,
    update: { helpful?: 'up' | 'down'; pace?: 'too_easy' | 'too_hard' }
  ) => ExplanationDepth | null;
  dismissDepthAutoNotice: () => void;
  recordQuizOutcome: (
    subjectId: string,
    unitId: string,
    deltaPoints: number,
    summary: Omit<QuizSessionSummary, 'id' | 'timestamp' | 'previousMastery' | 'newMastery'>
  ) => { previousMastery: number; newMastery: number };
  markSpacedRepetitionReviewed: (itemId: string) => void;
  reviewFlashcard: (cardId: string, rating: Sm2Rating) => void;
  updateExamDate: (subjectId: string, examDate: string) => void;
  regenerateStudyPlan: () => void;
  toggleStudySessionDone: (sessionId: string) => void;
  addEvaluationEntry: (entry: Omit<EvaluationEntry, 'id' | 'createdAt'>) => void;
  deleteEvaluationEntry: (id: string) => void;
  resetDemoData: () => void;
  showToast: (msg: string) => void;
  toastMessage: string | null;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => loadPersistedState());
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSwitchingRole, setIsSwitchingRole] = useState(false);
  const streamTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const roleSwitchTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200);
  }, []);

  const dismissToast = useCallback(() => setToastMessage(null), []);

  useEffect(() => {
    try {
      const sanitizedState: AppState = {
        ...state,
        chatMessages: state.chatMessages.map((m) => ({ ...m, isStreaming: false })),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizedState));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    return () => {
      if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (roleSwitchTimerRef.current) window.clearTimeout(roleSwitchTimerRef.current);
    };
  }, []);

  const activeProfile = useMemo(
    () => STUDENT_PROFILES.find((p) => p.id === state.activeProfileId) ?? STUDENT_PROFILES[1],
    [state.activeProfileId]
  );

  const dueFlashcardCount = useMemo(
    () => state.flashcards.filter(isCardDueTodayOrOverdue).length,
    [state.flashcards]
  );

  const citations = useMemo<CitationChunk[]>(() => {
    const customChunks: CitationChunk[] = state.subjects
      .filter((s) => s.isCustom)
      .flatMap((s) =>
        s.units.map((u) => ({
          id: `cit-${u.id}`,
          subjectId: s.id,
          subjectCode: s.code,
          unitId: u.id,
          unitLabel: `Unit ${u.unitNumber}`,
          page: u.pdfPage,
          sourceTitle: 'Pasted Custom Syllabus',
          heading: u.title,
          excerpt: u.summary,
          keywords: [s.code.toLowerCase(), u.title.toLowerCase()],
        }))
      );
    return [...CITATION_CHUNKS, ...customChunks];
  }, [state.subjects]);

  const setActiveSemester = useCallback((semester: number) => {
    const clamped = Math.min(8, Math.max(1, semester));
    setState((prev) => {
      const examSchedule = buildDefaultExamSchedule(prev.subjects, clamped);
      const studyPlan = generateWeeklyStudyPlan(prev.subjects, prev.masteryRecords, examSchedule, clamped);
      return {
        ...prev,
        activeSemester: clamped,
        examSchedule,
        studyPlan,
        lastUpdatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const setUserRole = useCallback(
    (role: UserRole) => {
      setState((prev) => {
        if (prev.userRole === role) return prev;
        return { ...prev, userRole: role };
      });
      setIsSwitchingRole(true);
      if (roleSwitchTimerRef.current) window.clearTimeout(roleSwitchTimerRef.current);
      roleSwitchTimerRef.current = window.setTimeout(() => {
        setIsSwitchingRole(false);
      }, 360);
      showToast(role === 'teacher' ? 'Switched to Teacher Console' : 'Switched to Student Workspace');
    },
    [showToast]
  );

  const setActiveTeacherSection = useCallback((sectionId: string) => {
    setState((prev) => ({ ...prev, activeTeacherSection: sectionId }));
  }, []);

  const addAssignment = useCallback(
    (payload: Omit<TeacherAssignment, 'id' | 'completedCount' | 'createdAt'>) => {
      const next: TeacherAssignment = {
        ...payload,
        id: `asg-${Date.now()}`,
        completedCount: 0,
        createdAt: 'Just now',
      };
      setState((prev) => ({
        ...prev,
        assignments: [next, ...prev.assignments],
        lastUpdatedAt: new Date().toISOString(),
      }));
      showToast(`Assigned "${payload.title}" to ${payload.targetLabel}`);
    },
    [showToast]
  );

  const addAnnouncement = useCallback(
    (payload: Omit<ClassAnnouncement, 'id' | 'createdAt' | 'author'>) => {
      const next: ClassAnnouncement = {
        ...payload,
        id: `ann-${Date.now()}`,
        author: 'Prof. Anindya Sen',
        createdAt: 'Just now',
      };
      setState((prev) => ({
        ...prev,
        announcements: [next, ...prev.announcements],
        lastUpdatedAt: new Date().toISOString(),
      }));
      showToast('Announcement posted — visible on Student Dashboard');
    },
    [showToast]
  );

  const toggleAnnouncementPin = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a)),
    }));
  }, []);

  const deleteAnnouncement = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== id),
    }));
  }, []);

  const updateFlaggedAnswerStatus = useCallback(
    (id: string, status: FlaggedTutorAnswer['status']) => {
      setState((prev) => ({
        ...prev,
        flaggedTutorAnswers: prev.flaggedTutorAnswers.map((f) =>
          f.id === id ? { ...f, status } : f
        ),
      }));
      showToast(`Flagged answer marked as ${status}`);
    },
    [showToast]
  );

  const switchStudentProfile = useCallback(
    (profileId: StudentProfileId) => {
      const profile = STUDENT_PROFILES.find((p) => p.id === profileId);
      if (!profile) return;
      if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);

      setState((prev) => {
        const masteryRecords = buildMasteryForProfile(profileId, prev.subjects);
        const examSchedule = buildDefaultExamSchedule(prev.subjects, profile.defaultSemester);
        const studyPlan = generateWeeklyStudyPlan(
          prev.subjects,
          masteryRecords,
          examSchedule,
          profile.defaultSemester
        );
        return {
          ...prev,
          activeProfileId: profileId,
          activeSemester: profile.defaultSemester,
          masteryRecords,
          spacedRepetitionQueue: buildSpacedRepetitionQueue(profileId),
          examSchedule,
          studyPlan,
          chatMessages: createInitialMessages(profileId),
          tutorRollingScore: 0,
          lastDepthAutoNotice: null,
          lastUpdatedAt: new Date().toISOString(),
        };
      });
      showToast(`Switched profile to ${profile.label} (${profile.studentName})`);
    },
    [showToast]
  );

  const addParsedSubjects = useCallback(
    (newSubjects: SyllabusSubject[]) => {
      if (newSubjects.length === 0) return;
      setState((prev) => {
        const existingCodes = new Set(prev.subjects.map((s) => `${s.semester}:${s.code}`));
        const unique = newSubjects.filter((s) => !existingCodes.has(`${s.semester}:${s.code}`));
        if (unique.length === 0) return prev;
        const merged = [...prev.subjects, ...unique];
        const newMastery = buildMasteryForProfile(prev.activeProfileId, unique);
        return {
          ...prev,
          subjects: merged,
          masteryRecords: [...prev.masteryRecords, ...newMastery],
          syllabusLoadedFromPaste: true,
          lastUpdatedAt: new Date().toISOString(),
        };
      });
      showToast(`Parsed and added ${newSubjects.length} syllabus subject(s)`);
    },
    [showToast]
  );

  const reloadDefaultBcaSyllabus = useCallback(() => {
    setState((prev) => {
      const masteryRecords = buildMasteryForProfile(prev.activeProfileId, BCA_SUBJECTS);
      return {
        ...prev,
        subjects: BCA_SUBJECTS,
        masteryRecords,
        syllabusLoadedFromPaste: true,
        lastUpdatedAt: new Date().toISOString(),
      };
    });
    showToast('Loaded full JIS University R23 BCA syllabus (Sem 1–8)');
  }, [showToast]);

  const runSimulatedIngestion = useCallback(
    (newMat: UploadedMaterial) => {
      setState((prev) => ({
        ...prev,
        uploadedMaterials: [newMat, ...prev.uploadedMaterials],
      }));

      const steps: Array<{ delay: number; status: UploadedMaterial['status']; progress: number }> = [
        { delay: 650, status: 'chunking', progress: 42 },
        { delay: 1450, status: 'embedding', progress: 78 },
        { delay: 2300, status: 'indexed', progress: 100 },
      ];

      steps.forEach((step) => {
        window.setTimeout(() => {
          setState((prev) => ({
            ...prev,
            uploadedMaterials: prev.uploadedMaterials.map((m) =>
              m.id === newMat.id ? { ...m, status: step.status, progress: step.progress } : m
            ),
          }));
          if (step.status === 'indexed') {
            showToast(`Indexed ${newMat.fileName} (${newMat.chunkCount} chunks ready)`);
          }
        }, step.delay);
      });
    },
    [showToast]
  );

  const simulateMaterialUpload = useCallback(
    (file: File, subjectId: string, fileType: UploadedMaterial['fileType'], uploadedBy: 'student' | 'teacher' = 'student') => {
      const subject = state.subjects.find((s) => s.id === subjectId);
      const id = `mat-${Date.now()}`;
      const sizeMB = Number(Math.max(0.2, file.size / (1024 * 1024)).toFixed(1));
      const estPages = Math.max(4, Math.min(180, Math.round(sizeMB * 11)));
      runSimulatedIngestion({
        id,
        subjectId,
        subjectCode: subject?.code ?? 'CUSTOM',
        fileName: file.name.slice(0, 80),
        fileType,
        sizeMB,
        uploadedAt: 'Just now',
        status: 'parsing',
        progress: 14,
        chunkCount: estPages * 3,
        pageCount: estPages,
        pageRangeLabel: `pp. 1–${estPages}`,
        uploadedBy,
      });
    },
    [state.subjects, runSimulatedIngestion]
  );

  const simulateTeacherMetadataUpload = useCallback(
    (payload: { fileName: string; subjectId: string; fileType: UploadedMaterial['fileType']; pageCount: number }) => {
      const subject = state.subjects.find((s) => s.id === payload.subjectId);
      const safePages = Math.max(1, Math.min(500, Math.round(payload.pageCount)));
      runSimulatedIngestion({
        id: `mat-t-${Date.now()}`,
        subjectId: payload.subjectId,
        subjectCode: subject?.code ?? 'CUSTOM',
        fileName: payload.fileName.trim().slice(0, 80),
        fileType: payload.fileType,
        sizeMB: Number((safePages * 0.09).toFixed(1)),
        uploadedAt: 'Just now (Faculty)',
        status: 'parsing',
        progress: 18,
        chunkCount: safePages * 3,
        pageCount: safePages,
        pageRangeLabel: `pp. 1–${safePages}`,
        uploadedBy: 'teacher',
      });
    },
    [state.subjects, runSimulatedIngestion]
  );

  const sendTutorMessage = useCallback(
    (prompt: string, depth: ExplanationDepth, subjectId?: string) => {
      const trimmed = prompt.trim();
      if (!trimmed) return;
      if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);

      const activeSubject = subjectId ? state.subjects.find((s) => s.id === subjectId) : undefined;
      const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: trimmed,
        depth,
        timestamp: nowLabel,
      };

      // Extract matching syllabus citation refs and optional rich code/SVG extras
      const metaReply = generateMockTutorReply(trimmed, depth, activeSubject, citations);
      const extras = resolveTutorRichExtras(trimmed);
      const assistantId = `a-${Date.now() + 1}`;
      const historySnapshot = state.chatMessages;

      const assistantPlaceholder: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        depth,
        timestamp: nowLabel,
        citations: metaReply.refs,
        suggestedFollowUps: metaReply.followUps,
        codeSnippet: extras.codeSnippet,
        diagramKind: extras.diagramKind,
        isStreaming: true,
      };

      setState((prev) => ({
        ...prev,
        chatMessages: [...prev.chatMessages, userMsg, assistantPlaceholder],
      }));

      // Call Buddy live endpoint with full conversation history & BCA syllabus grounding
      void callBuddyGeminiTutor({
        prompt: trimmed,
        history: historySnapshot,
        depth,
        subjects: state.subjects,
        activeSubject,
      }).then((result) => {
        const finalText = result.ok
          ? result.text
          : result.errorMessage ?? 'Buddy encountered an unexpected issue. Please try again.';

        // Preserve smooth typing/reveal feel without corrupting ASCII/Unicode code blocks
        const lines = finalText.split('\n');
        let lineIdx = 0;
        streamTimerRef.current = window.setInterval(() => {
          lineIdx += 2;
          const partial = lines.slice(0, lineIdx).join('\n');
          const done = lineIdx >= lines.length;

          setState((prev) => ({
            ...prev,
            chatMessages: prev.chatMessages.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: done ? finalText : partial,
                    isStreaming: !done,
                    citations: result.ok ? m.citations : undefined,
                    suggestedFollowUps: result.ok ? m.suggestedFollowUps : undefined,
                  }
                : m
            ),
          }));

          if (done && streamTimerRef.current) {
            window.clearInterval(streamTimerRef.current);
            streamTimerRef.current = null;
          }
        }, 45);
      });
    },
    [state.subjects, state.chatMessages, citations]
  );

  const clearTutorChat = useCallback(() => {
    if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
    setState((prev) => ({
      ...prev,
      chatMessages: createInitialMessages(prev.activeProfileId),
      lastDepthAutoNotice: null,
    }));
  }, []);

  const recordTutorFeedback = useCallback(
    (
      messageId: string,
      depth: ExplanationDepth,
      update: { helpful?: 'up' | 'down'; pace?: 'too_easy' | 'too_hard' }
    ): ExplanationDepth | null => {
      let autoAdjustedTo: ExplanationDepth | null = null;

      setState((prev) => {
        let delta = 0;
        if (update.pace === 'too_hard') delta = -1.5;
        else if (update.pace === 'too_easy') delta = 1.5;
        else if (update.helpful === 'down') delta = -1;
        else if (update.helpful === 'up') delta = 0.5;

        let nextRolling = Number(Math.max(-4, Math.min(4, prev.tutorRollingScore + delta)).toFixed(2));
        let lastDepthAutoNotice = prev.lastDepthAutoNotice;

        const curIdx = DEPTH_ORDER.indexOf(depth);
        if (nextRolling <= -1.5 && curIdx > 0) {
          autoAdjustedTo = DEPTH_ORDER[curIdx - 1];
          nextRolling = 0;
          lastDepthAutoNotice = {
            from: depth,
            to: autoAdjustedTo,
            reason: update.pace === 'too_hard' ? 'too hard' : 'not helpful',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
        } else if (nextRolling >= 1.5 && curIdx < DEPTH_ORDER.length - 1) {
          autoAdjustedTo = DEPTH_ORDER[curIdx + 1];
          nextRolling = 0;
          lastDepthAutoNotice = {
            from: depth,
            to: autoAdjustedTo,
            reason: 'too easy',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
        }

        const existingIdx = prev.tutorFeedback.findIndex((f) => f.messageId === messageId);
        let tutorFeedback: TutorFeedbackEntry[];
        if (existingIdx >= 0) {
          tutorFeedback = prev.tutorFeedback.map((f, i) =>
            i === existingIdx
              ? {
                  ...f,
                  ...update,
                  autoAdjustedTo: autoAdjustedTo ?? f.autoAdjustedTo,
                }
              : f
          );
        } else {
          tutorFeedback = [
            {
              id: `tf-${Date.now()}`,
              messageId,
              depth,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              helpful: update.helpful,
              pace: update.pace,
              autoAdjustedTo: autoAdjustedTo ?? undefined,
            },
            ...prev.tutorFeedback,
          ].slice(0, 60);
        }

        return {
          ...prev,
          tutorFeedback,
          tutorRollingScore: nextRolling,
          lastDepthAutoNotice,
          lastUpdatedAt: new Date().toISOString(),
        };
      });

      return autoAdjustedTo;
    },
    []
  );

  const dismissDepthAutoNotice = useCallback(() => {
    setState((prev) => ({ ...prev, lastDepthAutoNotice: null }));
  }, []);

  const recordQuizOutcome = useCallback(
    (
      subjectId: string,
      unitId: string,
      deltaPoints: number,
      summary: Omit<QuizSessionSummary, 'id' | 'timestamp' | 'previousMastery' | 'newMastery'>
    ) => {
      let previousMastery = 50;
      let newMastery = 50;

      setState((prev) => {
        const targetRec =
          prev.masteryRecords.find((r) => r.unitId === unitId) ??
          prev.masteryRecords.find((r) => r.subjectId === subjectId);

        previousMastery = targetRec?.mastery ?? 50;
        newMastery = Math.max(15, Math.min(99, Math.round(previousMastery + deltaPoints)));

        const updatedRecords = prev.masteryRecords.map((r) => {
          if (targetRec && r.unitId === targetRec.unitId) {
            return {
              ...r,
              mastery: newMastery,
              bktProbability: Number(Math.min(0.98, Math.max(0.1, newMastery / 100 - 0.02)).toFixed(2)),
              dktProbability: Number(Math.min(0.99, Math.max(0.12, newMastery / 100 + 0.03)).toFixed(2)),
              attempts: r.attempts + summary.totalQuestions,
              lastPracticedDaysAgo: 0,
              confidence: newMastery >= 75 ? 'high' : newMastery >= 45 ? 'medium' : 'low',
            } as const;
          }
          return r;
        });

        const entry: QuizSessionSummary = {
          ...summary,
          id: `qs-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          previousMastery,
          newMastery,
        };

        return {
          ...prev,
          masteryRecords: updatedRecords,
          quizHistory: [entry, ...prev.quizHistory].slice(0, 15),
          lastUpdatedAt: new Date().toISOString(),
        };
      });

      showToast(`Mastery updated for ${summary.subjectCode}!`);
      return { previousMastery, newMastery };
    },
    [showToast]
  );

  const markSpacedRepetitionReviewed = useCallback(
    (itemId: string) => {
      setState((prev) => ({
        ...prev,
        spacedRepetitionQueue: prev.spacedRepetitionQueue.map((item) =>
          item.id === itemId
            ? {
                ...item,
                completedToday: true,
                dueLabel: `Next in ${Math.round(item.intervalDays * item.easeFactor)}d`,
                intervalDays: Math.round(item.intervalDays * item.easeFactor),
                retentionEstimate: Math.min(98, item.retentionEstimate + 14),
                lastReviewedLabel: 'Just now',
              }
            : item
        ),
      }));
      showToast('Review recorded — interval expanded via SM-2 curve');
    },
    [showToast]
  );

  const reviewFlashcard = useCallback(
    (cardId: string, rating: Sm2Rating) => {
      let nextInterval = 1;
      setState((prev) => ({
        ...prev,
        flashcards: prev.flashcards.map((card) => {
          if (card.id !== cardId) return card;
          const updated = computeSm2Update(card, rating);
          nextInterval = updated.intervalDays;
          return updated;
        }),
        lastUpdatedAt: new Date().toISOString(),
      }));
      showToast(`Scheduled via SM-2 · next review in ${nextInterval} day(s)`);
    },
    [showToast]
  );

  const updateExamDate = useCallback((subjectId: string, examDate: string) => {
    setState((prev) => {
      const exists = prev.examSchedule.some((e) => e.subjectId === subjectId);
      const subject = prev.subjects.find((s) => s.id === subjectId);
      const examSchedule = exists
        ? prev.examSchedule.map((e) => (e.subjectId === subjectId ? { ...e, examDate } : e))
        : [...prev.examSchedule, { subjectId, subjectCode: subject?.code ?? 'SUBJ', examDate }];
      return { ...prev, examSchedule, lastUpdatedAt: new Date().toISOString() };
    });
  }, []);

  const regenerateStudyPlan = useCallback(() => {
    setState((prev) => ({
      ...prev,
      studyPlan: generateWeeklyStudyPlan(
        prev.subjects,
        prev.masteryRecords,
        prev.examSchedule,
        prev.activeSemester
      ),
      lastUpdatedAt: new Date().toISOString(),
    }));
    showToast('Weekly study plan regenerated from exam dates & mastery gaps');
  }, [showToast]);

  const toggleStudySessionDone = useCallback((sessionId: string) => {
    setState((prev) => ({
      ...prev,
      studyPlan: prev.studyPlan.map((s) =>
        s.id === sessionId ? { ...s, completed: !s.completed } : s
      ),
      lastUpdatedAt: new Date().toISOString(),
    }));
  }, []);

  const addEvaluationEntry = useCallback(
    (entry: Omit<EvaluationEntry, 'id' | 'createdAt'>) => {
      setState((prev) => ({
        ...prev,
        evaluationEntries: [
          {
            ...entry,
            id: `eval-${Date.now()}`,
            createdAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
          },
          ...prev.evaluationEntries,
        ],
        lastUpdatedAt: new Date().toISOString(),
      }));
      showToast(`Logged evaluation observation for ${entry.participantId}`);
    },
    [showToast]
  );

  const deleteEvaluationEntry = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      evaluationEntries: prev.evaluationEntries.filter((e) => e.id !== id),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState(buildDefaultState('struggling'));
    showToast('Demo state reset to defaults');
  }, [showToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      activeProfile,
      citations,
      dueFlashcardCount,
      setActiveSemester,
      setUserRole,
      isSwitchingRole,
      setActiveTeacherSection,
      addAssignment,
      addAnnouncement,
      toggleAnnouncementPin,
      deleteAnnouncement,
      updateFlaggedAnswerStatus,
      switchStudentProfile,
      addParsedSubjects,
      reloadDefaultBcaSyllabus,
      simulateMaterialUpload,
      simulateTeacherMetadataUpload,
      sendTutorMessage,
      clearTutorChat,
      recordTutorFeedback,
      dismissDepthAutoNotice,
      recordQuizOutcome,
      markSpacedRepetitionReviewed,
      reviewFlashcard,
      updateExamDate,
      regenerateStudyPlan,
      toggleStudySessionDone,
      addEvaluationEntry,
      deleteEvaluationEntry,
      resetDemoData,
      showToast,
      toastMessage,
      dismissToast,
    }),
    [
      state,
      activeProfile,
      citations,
      dueFlashcardCount,
      setActiveSemester,
      setUserRole,
      isSwitchingRole,
      setActiveTeacherSection,
      addAssignment,
      addAnnouncement,
      toggleAnnouncementPin,
      deleteAnnouncement,
      updateFlaggedAnswerStatus,
      switchStudentProfile,
      addParsedSubjects,
      reloadDefaultBcaSyllabus,
      simulateMaterialUpload,
      simulateTeacherMetadataUpload,
      sendTutorMessage,
      clearTutorChat,
      recordTutorFeedback,
      dismissDepthAutoNotice,
      recordQuizOutcome,
      markSpacedRepetitionReviewed,
      reviewFlashcard,
      updateExamDate,
      regenerateStudyPlan,
      toggleStudySessionDone,
      addEvaluationEntry,
      deleteEvaluationEntry,
      resetDemoData,
      showToast,
      toastMessage,
      dismissToast,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
