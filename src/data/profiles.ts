import type {
  MasteryRecord,
  SpacedRepetitionItem,
  StudentProfile,
  StudentProfileId,
  SyllabusSubject,
  TrajectoryPoint,
} from '../types';

export const STUDENT_PROFILES: StudentProfile[] = [
  {
    id: 'beginner',
    label: 'Beginner Learner',
    shortLabel: 'Beginner',
    studentName: 'Aarav Mukherjee',
    rollNo: 'JISU/2025/BCA/014',
    defaultSemester: 2,
    streakDays: 4,
    weeklyStudyHours: 6.5,
    targetExamLabel: 'Mid-Sem in 21 days',
    description: 'Just started foundational BCA modules. Prioritizes analogies, low-stakes drills, and prerequisite scaffolding.',
    accentClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    id: 'struggling',
    label: 'Struggling on Topic',
    shortLabel: 'Struggling',
    studentName: 'Priya Chatterjee',
    rollNo: 'JISU/2024/BCA/042',
    defaultSemester: 4,
    streakDays: 9,
    weeklyStudyHours: 11.2,
    targetExamLabel: 'End-Sem in 11 days',
    description: 'Strong in theory basics but hits mastery gaps in Normalization, Cache Mapping, Deadlocks, and Graph/Tree traversals.',
    accentClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    id: 'exam-ready',
    label: 'Exam-Ready',
    shortLabel: 'Exam-Ready',
    studentName: 'Souparno Sarkar',
    rollNo: 'JISU/2023/BCA/007',
    defaultSemester: 6,
    streakDays: 24,
    weeklyStudyHours: 16.8,
    targetExamLabel: 'Finals in 5 days',
    description: 'High baseline across core semesters; AdaptiLearn pushes Exam-Stretch questions and spaced retention checks.',
    accentClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
];

// Deterministic hash so profile switching feels crisp and realistic (never random flicker)
function seededOffset(input: string, mod: number): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h % mod;
}

// Specific topic mastery overrides to tell a coherent demo story for each profile
const STRUGGLING_GAPS: Record<string, number> = {
  'yca2001-u3': 34, // Trees & Graphs
  'yca3001-u2': 38, // Scheduling & Deadlocks
  'yca3001-u3': 41, // Paging & Virtual Memory
  'yca4001-u3': 29, // Normalization & FDs
  'yca4003-u4': 36, // Cache Mapping & TLB
  'ymt4001-u3': 42, // Newton-Raphson & LU
  'yca5001-u2': 39, // CIDR & Subnetting
  'yca601c-u3': 40, // SVM & GMM
};

const EXAM_READY_DIP: Record<string, number> = {
  'yca4001-u3': 68,
  'yca601b-u2': 64,
  'yca601c-u4': 71,
  'yca5001-u3': 73,
};

export function buildMasteryForProfile(
  profileId: StudentProfileId,
  subjects: SyllabusSubject[]
): MasteryRecord[] {
  const records: MasteryRecord[] = [];

  for (const subject of subjects) {
    for (const unit of subject.units) {
      const seed = seededOffset(`${profileId}:${unit.id}`, 24);
      let mastery = 50;
      let attempts = 4;
      let lastPracticedDaysAgo = 3;
      let examUrgency = 1.0;

      if (profileId === 'beginner') {
        mastery = subject.semester <= 1 ? 48 + seed : 26 + seed;
        if (subject.type === 'Practical') mastery = Math.min(72, mastery + 14);
        attempts = subject.semester <= 1 ? 3 + (seed % 4) : 1 + (seed % 3);
        lastPracticedDaysAgo = 1 + (seed % 6);
        examUrgency = subject.semester === 2 ? 1.25 : 0.85;
      } else if (profileId === 'struggling') {
        if (STRUGGLING_GAPS[unit.id] !== undefined) {
          mastery = STRUGGLING_GAPS[unit.id];
          examUrgency = 1.45;
          lastPracticedDaysAgo = 5 + (seed % 6);
          attempts = 6 + (seed % 5);
        } else {
          mastery = 54 + (seed % 34);
          examUrgency = subject.semester === 4 ? 1.3 : 1.0;
          lastPracticedDaysAgo = 2 + (seed % 5);
          attempts = 4 + (seed % 6);
        }
      } else {
        if (EXAM_READY_DIP[unit.id] !== undefined) {
          mastery = EXAM_READY_DIP[unit.id];
          examUrgency = 1.2;
        } else {
          mastery = 76 + (seed % 21);
          examUrgency = 1.0;
        }
        attempts = 10 + (seed % 9);
        lastPracticedDaysAgo = 1 + (seed % 4);
      }

      mastery = Math.max(12, Math.min(98, mastery));
      const bktProbability = Number(Math.min(0.97, Math.max(0.1, mastery / 100 - 0.03 + (seed % 7) * 0.01)).toFixed(2));
      const dktProbability = Number(Math.min(0.98, Math.max(0.12, mastery / 100 + 0.02 + (seed % 5) * 0.008)).toFixed(2));

      records.push({
        subjectId: subject.id,
        unitId: unit.id,
        mastery,
        bktProbability,
        dktProbability,
        attempts,
        lastPracticedDaysAgo,
        examUrgency,
        confidence: mastery >= 75 ? 'high' : mastery >= 45 ? 'medium' : 'low',
      });
    }
  }

  return records;
}

export function buildTrajectoryForSubject(
  subjectMasteryAvg: number,
  subjectId: string
): TrajectoryPoint[] {
  const seed = seededOffset(subjectId, 11) / 100;
  const target = Math.min(0.96, Math.max(0.28, subjectMasteryAvg / 100));
  const start = Math.max(0.14, target * 0.34);

  return Array.from({ length: 10 }, (_, idx) => {
    const t = idx / 9;
    // BKT: classic stepped Bayesian curve with slightly slower adaptation
    const bktRaw = start + (target - start) * (1 - Math.exp(-2.3 * t)) - 0.04 + (idx % 2 === 0 ? -0.015 : 0.02);
    // DKT: smoother neural sequential curve capturing cross-topic transfer
    const dktRaw = start + 0.03 + (target + 0.04 - start) * Math.pow(t, 0.82) + seed * 0.25 * Math.sin(t * Math.PI);

    return {
      session: `S${idx + 1}`,
      bkt: Number(Math.min(0.98, Math.max(0.08, bktRaw)).toFixed(2)),
      dkt: Number(Math.min(0.99, Math.max(0.1, dktRaw)).toFixed(2)),
      threshold: 0.75,
    };
  });
}

export function buildSpacedRepetitionQueue(
  profileId: StudentProfileId
): SpacedRepetitionItem[] {
  const base: SpacedRepetitionItem[] = [
    {
      id: 'sr-1',
      subjectId: 'yca4001',
      subjectCode: 'YCA4001',
      unitId: 'yca4001-u3',
      topic: 'BCNF vs 3NF Lossless Decomposition',
      dueLabel: 'Overdue (1d)',
      dueInDays: -1,
      intervalDays: 2,
      easeFactor: 1.85,
      retentionEstimate: profileId === 'exam-ready' ? 78 : profileId === 'struggling' ? 41 : 48,
      lastReviewedLabel: '3 days ago',
    },
    {
      id: 'sr-2',
      subjectId: 'yca2001',
      subjectCode: 'YCA2001',
      unitId: 'yca2001-u3',
      topic: 'AVL Tree Rotations (LL, RR, LR, RL)',
      dueLabel: 'Due Today',
      dueInDays: 0,
      intervalDays: 3,
      easeFactor: 2.1,
      retentionEstimate: profileId === 'exam-ready' ? 84 : 52,
      lastReviewedLabel: '3 days ago',
    },
    {
      id: 'sr-3',
      subjectId: 'yca3001',
      subjectCode: 'YCA3001',
      unitId: 'yca3001-u2',
      topic: 'Banker’s Algorithm & Deadlock Avoidance',
      dueLabel: 'Due Today',
      dueInDays: 0,
      intervalDays: 4,
      easeFactor: 2.0,
      retentionEstimate: profileId === 'exam-ready' ? 82 : 46,
      lastReviewedLabel: '4 days ago',
    },
    {
      id: 'sr-4',
      subjectId: 'yca4003',
      subjectCode: 'YCA4003',
      unitId: 'yca4003-u4',
      topic: 'Set-Associative Cache Address Split',
      dueLabel: 'In 1 day',
      dueInDays: 1,
      intervalDays: 5,
      easeFactor: 2.25,
      retentionEstimate: profileId === 'exam-ready' ? 88 : 61,
      lastReviewedLabel: '4 days ago',
    },
    {
      id: 'sr-5',
      subjectId: 'yca5001',
      subjectCode: 'YCA5001',
      unitId: 'yca5001-u2',
      topic: 'CIDR Subnet Masking & Broadcast Address',
      dueLabel: 'In 2 days',
      dueInDays: 2,
      intervalDays: 7,
      easeFactor: 2.4,
      retentionEstimate: profileId === 'exam-ready' ? 91 : 67,
      lastReviewedLabel: '5 days ago',
    },
    {
      id: 'sr-6',
      subjectId: 'yca601c',
      subjectCode: 'YCA601C',
      unitId: 'yca601c-u4',
      topic: 'Bagging vs Boosting Bias-Variance Tradeoff',
      dueLabel: 'In 3 days',
      dueInDays: 3,
      intervalDays: 8,
      easeFactor: 2.5,
      retentionEstimate: profileId === 'exam-ready' ? 76 : 59,
      lastReviewedLabel: '5 days ago',
    },
    {
      id: 'sr-7',
      subjectId: 'yca1001',
      subjectCode: 'YCA1001',
      unitId: 'yca1001-u8',
      topic: 'Pointer Arithmetic & Arrays in C',
      dueLabel: 'In 4 days',
      dueInDays: 4,
      intervalDays: 12,
      easeFactor: 2.6,
      retentionEstimate: profileId === 'beginner' ? 54 : 89,
      lastReviewedLabel: '8 days ago',
    },
  ];

  return base;
}
