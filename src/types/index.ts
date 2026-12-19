import type {
  ClassAnnouncement,
  FlaggedTutorAnswer,
  TeacherAssignment,
} from '../data/teacher/operations';

export type CourseType = 'Theory' | 'Practical' | 'Mandatory';
export type BroadCategory = 'ENGG' | 'SCI' | 'HUM' | 'HS' | 'PRJ' | 'MC';
export type MasteryBand = 'mastered' | 'developing' | 'gap';
export type StudentProfileId = 'beginner' | 'struggling' | 'exam-ready';
export type ExplanationDepth = 'analogy' | 'summary' | 'technical';
export type DifficultyLevel = 'Foundation' | 'Intermediate' | 'Exam-Stretch';
export type QuestionType = 'mcq' | 'short-answer' | 'descriptive';
export type UserRole = 'student' | 'teacher';
export type Sm2Rating = 'again' | 'hard' | 'good' | 'easy';
export type DiagramKind = 'avl' | 'er' | 'cidr';

export interface Unit {
  id: string;
  unitNumber: number;
  title: string;
  lectureHours?: number;
  topics: string[];
  pdfPage: number;
  summary: string;
}

export interface SyllabusSubject {
  id: string;
  code: string;
  title: string;
  semester: number;
  year: number;
  category: string;
  broadCategory: BroadCategory;
  type: CourseType;
  ltp: { l: number; t: number; p: number };
  credits: number;
  totalContactHours?: number;
  prerequisites: string[];
  learningObjective?: string;
  courseOutcomes?: string[];
  referenceBooks?: string[];
  units: Unit[];
  pdfPages: string;
  syllabusNote?: string;
  isCustom?: boolean;
}

export interface MasteryRecord {
  subjectId: string;
  unitId: string;
  mastery: number; // 0..100
  bktProbability: number; // 0..1
  dktProbability: number; // 0..1
  attempts: number;
  lastPracticedDaysAgo: number;
  examUrgency: number; // 0.5..1.5
  confidence: 'low' | 'medium' | 'high';
}

export interface QuizDistractor {
  optionIndex: number;
  feedback: string;
}

export interface QuizItem {
  id: string;
  subjectId: string;
  subjectCode: string;
  unitId: string;
  unitTitle: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  prompt: string;
  pdfPage: number;
  citationLabel: string;
  isPastPaper?: boolean;
  paperYear?: string;
  marks?: number;
  options?: string[];
  correctOptionIndex?: number;
  distractorFeedback?: QuizDistractor[];
  expectedKeywords?: string[];
  rubricPoints?: string[];
  modelAnswer: string;
  hint: string;
  explanation: string;
}

export interface UploadedMaterial {
  id: string;
  subjectId: string;
  subjectCode: string;
  fileName: string;
  fileType: 'PDF' | 'Textbook' | 'Notes' | 'Slides';
  sizeMB: number;
  uploadedAt: string;
  status: 'indexed' | 'parsing' | 'chunking' | 'embedding' | 'failed';
  progress: number;
  chunkCount: number;
  pageCount: number;
  pageRangeLabel: string;
  uploadedBy?: 'student' | 'teacher';
}

export interface CitationChunk {
  id: string;
  materialId?: string;
  subjectId: string;
  subjectCode: string;
  unitId: string;
  unitLabel: string;
  page: number;
  sourceTitle: string;
  heading: string;
  excerpt: string;
  keywords: string[];
}

export interface TutorCitationRef {
  chunkId: string;
  label: string;
  page: number;
  subjectCode: string;
}

export interface CodeSnippet {
  id: string;
  language: 'c' | 'java';
  title: string;
  code: string;
  sampleOutput: string;
  explanation: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  depth?: ExplanationDepth;
  timestamp: string;
  citations?: TutorCitationRef[];
  suggestedFollowUps?: string[];
  isStreaming?: boolean;
  codeSnippet?: CodeSnippet;
  diagramKind?: DiagramKind;
}

export interface TutorFeedbackEntry {
  id: string;
  messageId: string;
  timestamp: string;
  depth: ExplanationDepth;
  helpful?: 'up' | 'down';
  pace?: 'too_easy' | 'too_hard';
  autoAdjustedTo?: ExplanationDepth;
}

export interface SpacedRepetitionItem {
  id: string;
  subjectId: string;
  subjectCode: string;
  unitId: string;
  topic: string;
  dueLabel: string;
  dueInDays: number;
  intervalDays: number;
  easeFactor: number;
  retentionEstimate: number; // 0..100
  lastReviewedLabel: string;
  completedToday?: boolean;
}

export interface FlashcardItem {
  id: string;
  subjectId: string;
  subjectCode: string;
  unitId: string;
  topic: string;
  question: string;
  answer: string;
  pdfPage: number;
  citationLabel: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewDate: string; // YYYY-MM-DD
  lastRating?: Sm2Rating;
  lastReviewedAt?: string;
}

export interface ExamScheduleEntry {
  subjectId: string;
  subjectCode: string;
  examDate: string; // YYYY-MM-DD
}

export interface StudyPlanSession {
  id: string;
  dayIndex: number; // 0..6
  dayLabel: string;
  dateLabel: string;
  subjectId: string;
  subjectCode: string;
  unitId: string;
  topic: string;
  durationMinutes: number;
  focusType: 'Remediation' | 'Core Practice' | 'Exam Revision' | 'Spaced Recall';
  priorityScore: number;
  masterySnapshot: number;
  completed: boolean;
}

export interface TrajectoryPoint {
  session: string;
  bkt: number;
  dkt: number;
  threshold: number;
}

export interface StudentProfile {
  id: StudentProfileId;
  label: string;
  shortLabel: string;
  studentName: string;
  rollNo: string;
  defaultSemester: number;
  streakDays: number;
  weeklyStudyHours: number;
  targetExamLabel: string;
  description: string;
  accentClass: string;
}

export interface RecommendedAction {
  id: string;
  title: string;
  description: string;
  actionType: 'quiz' | 'tutor' | 'prereq' | 'review';
  subjectId: string;
  subjectCode: string;
  unitId: string;
  unitTitle: string;
  durationLabel: string;
  priorityScore: number;
  breakdown: {
    gapFactor: number;
    creditWeight: number;
    urgency: number;
    prereqBonus: number;
  };
  route: string;
}

export interface QuizSessionSummary {
  id: string;
  subjectId: string;
  subjectCode: string;
  mode?: 'adaptive' | 'mock-test';
  timestamp: string;
  totalQuestions: number;
  correctCount: number;
  partialCount: number;
  scorePercent: number;
  previousMastery: number;
  newMastery: number;
  difficultyPath: DifficultyLevel[];
}

export interface MockClassStudent {
  id: string;
  rollNo: string;
  name: string;
  semester: number;
  overallMastery: number;
  topicMastery: Record<string, number>;
  atRisk: boolean;
}

export interface EvaluationEntry {
  id: string;
  participantId: string;
  cohort: 'Control' | 'AdaptiLearn';
  preQuizScore: number;
  postQuizScore: number;
  hitRateAt3: number;
  citationCorrectness: number;
  userRating: number; // 1..5
  note: string;
  createdAt: string;
}

export interface AppState {
  activeSemester: number;
  activeProfileId: StudentProfileId;
  userRole: UserRole;
  activeTeacherSection: string;
  assignments: TeacherAssignment[];
  announcements: ClassAnnouncement[];
  flaggedTutorAnswers: FlaggedTutorAnswer[];
  subjects: SyllabusSubject[];
  masteryRecords: MasteryRecord[];
  uploadedMaterials: UploadedMaterial[];
  spacedRepetitionQueue: SpacedRepetitionItem[];
  flashcards: FlashcardItem[];
  examSchedule: ExamScheduleEntry[];
  studyPlan: StudyPlanSession[];
  chatMessages: ChatMessage[];
  tutorFeedback: TutorFeedbackEntry[];
  tutorRollingScore: number;
  lastDepthAutoNotice: {
    from: ExplanationDepth;
    to: ExplanationDepth;
    reason: string;
    timestamp: string;
  } | null;
  quizHistory: QuizSessionSummary[];
  evaluationEntries: EvaluationEntry[];
  syllabusLoadedFromPaste: boolean;
  lastUpdatedAt: string;
}
