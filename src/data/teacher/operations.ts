export interface TeacherAssignment {
  id: string;
  title: string;
  subjectCode: string;
  topic: string;
  difficulty: 'Foundation' | 'Intermediate' | 'Exam-Stretch';
  questionCount: number;
  targetType: 'whole-class' | 'selected';
  targetStudentIds: string[];
  targetLabel: string;
  dueDate: string;
  completedCount: number;
  totalAssigned: number;
  createdAt: string;
}

export interface ClassAnnouncement {
  id: string;
  title: string;
  body: string;
  category: 'Exam Reminder' | 'Lecture Notice' | 'Assignment' | 'General';
  pinned: boolean;
  author: string;
  targetSection: string;
  createdAt: string;
}

export interface MostAskedQuestion {
  id: string;
  question: string;
  subjectCode: string;
  askCount: number;
  avgHelpfulPct: number;
  citation: string;
}

export interface FlaggedTutorAnswer {
  id: string;
  studentName: string;
  question: string;
  excerpt: string;
  citation: string;
  reason: 'Unclear explanation' | 'Possible citation mismatch' | 'Too advanced';
  status: 'pending' | 'approved' | 'revised';
  flaggedAt: string;
}

export const INITIAL_ASSIGNMENTS: TeacherAssignment[] = [
  {
    id: 'asg-1',
    title: 'BCNF & Lossless Decomposition Drill',
    subjectCode: 'YCA4001',
    topic: 'Normalization & Functional Dependencies',
    difficulty: 'Intermediate',
    questionCount: 8,
    targetType: 'whole-class',
    targetStudentIds: [],
    targetLabel: 'Whole Class (30)',
    dueDate: '2026-12-23',
    completedCount: 19,
    totalAssigned: 30,
    createdAt: '2 days ago',
  },
  {
    id: 'asg-2',
    title: 'Cache Mapping Remediation Sprint',
    subjectCode: 'YCA4003',
    topic: 'Memory Hierarchy & Cache Mapping',
    difficulty: 'Foundation',
    questionCount: 6,
    targetType: 'selected',
    targetStudentIds: ['stu-1', 'stu-2', 'stu-4', 'stu-7', 'stu-11'],
    targetLabel: '5 High-Risk Students',
    dueDate: '2026-12-21',
    completedCount: 2,
    totalAssigned: 5,
    createdAt: 'Yesterday',
  },
  {
    id: 'asg-3',
    title: 'Java End-Sem Past Paper Warmup',
    subjectCode: 'YCA4002',
    topic: 'Interfaces & Dynamic Method Dispatch',
    difficulty: 'Exam-Stretch',
    questionCount: 10,
    targetType: 'whole-class',
    targetStudentIds: [],
    targetLabel: 'Whole Class (30)',
    dueDate: '2026-12-26',
    completedCount: 11,
    totalAssigned: 30,
    createdAt: '4 days ago',
  },
];

export const INITIAL_ANNOUNCEMENTS: ClassAnnouncement[] = [
  {
    id: 'ann-1',
    title: 'Sem 4 DBMS Mid-Sem Revision Lab',
    body: 'Focus on FD closures, BCNF decomposition, and lossless joins (YCA4001 Module 5, p. 56). Complete the remediation quiz before Friday.',
    category: 'Exam Reminder',
    pinned: true,
    author: 'Prof. Anindya Sen',
    targetSection: 'BCA Sem 4 – Section A',
    createdAt: 'Today',
  },
  {
    id: 'ann-2',
    title: 'New COA Cache Slides Uploaded',
    body: 'Set-associative address split examples are now indexed in Course Materials under YCA4003.',
    category: 'Lecture Notice',
    pinned: false,
    author: 'Prof. Anindya Sen',
    targetSection: 'BCA Sem 4 – Section A',
    createdAt: 'Yesterday',
  },
];

export const MOST_ASKED_QUESTIONS: MostAskedQuestion[] = [
  { id: 'mq-1', question: 'Difference between 3NF and BCNF with candidate key example', subjectCode: 'YCA4001', askCount: 47, avgHelpfulPct: 91, citation: 'YCA4001 p. 56' },
  { id: 'mq-2', question: 'How to split Tag / Set / Offset bits in 4-way set-associative cache', subjectCode: 'YCA4003', askCount: 39, avgHelpfulPct: 84, citation: 'YCA4003 p. 62' },
  { id: 'mq-3', question: 'Why does Newton-Raphson fail near flat derivatives?', subjectCode: 'YMT4001', askCount: 31, avgHelpfulPct: 88, citation: 'YMT4001 p. 64' },
  { id: 'mq-4', question: 'Difference between abstract class and interface in Java', subjectCode: 'YCA4002', askCount: 28, avgHelpfulPct: 94, citation: 'YCA4002 p. 59' },
  { id: 'mq-5', question: 'Booth’s algorithm arithmetic right shift trace', subjectCode: 'YCA4003', askCount: 24, avgHelpfulPct: 76, citation: 'YCA4003 p. 61' },
];

export const INITIAL_FLAGGED_ANSWERS: FlaggedTutorAnswer[] = [
  {
    id: 'flg-1',
    studentName: 'Ronit Das',
    question: 'Explain Booth’s algorithm for -5 × 3',
    excerpt: 'Cited Module 2 arithmetic overview but skipped signed 2’s complement bit-padding step.',
    citation: 'YCA4003 p. 61',
    reason: 'Unclear explanation',
    status: 'pending',
    flaggedAt: '2h ago',
  },
  {
    id: 'flg-2',
    studentName: 'Ananya Roy',
    question: 'Is lossless decomposition always dependency preserving?',
    excerpt: 'Tutor implied BCNF preserves all FDs; faculty review needed to clarify 3NF vs BCNF trade-off.',
    citation: 'YCA4001 p. 56',
    reason: 'Possible citation mismatch',
    status: 'pending',
    flaggedAt: 'Yesterday',
  },
  {
    id: 'flg-3',
    studentName: 'Subhadip Paul',
    question: 'Explain dynamic method dispatch via vtables',
    excerpt: 'Used low-level JVM bytecode details in Simple Analogy mode.',
    citation: 'YCA4002 p. 59',
    reason: 'Too advanced',
    status: 'approved',
    flaggedAt: '3 days ago',
  },
];
