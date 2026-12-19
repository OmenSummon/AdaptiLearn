import type { EvaluationEntry, MockClassStudent } from '../types';

export const CLASS_HEATMAP_TOPICS: Array<{ id: string; code: string; label: string }> = [
  { id: 'yca4001-u3', code: 'YCA4001', label: 'BCNF & Normalization' },
  { id: 'yca4001-u4', code: 'YCA4001', label: 'ACID & Transactions' },
  { id: 'yca4002-u2', code: 'YCA4002', label: 'Interfaces & Dispatch' },
  { id: 'yca4002-u4', code: 'YCA4002', label: 'Multithreading' },
  { id: 'yca4003-u1', code: 'YCA4003', label: 'Booth’s & IEEE 754' },
  { id: 'yca4003-u4', code: 'YCA4003', label: 'Cache Mapping & TLB' },
  { id: 'ymt4001-u2', code: 'YMT4001', label: 'Simpson’s 1/3rd' },
  { id: 'ymt4001-u3', code: 'YMT4001', label: 'Newton-Raphson & LU' },
];

const FIRST_NAMES = [
  'Aarav', 'Priya', 'Souparno', 'Ronit', 'Sayan', 'Subhadip', 'Ananya', 'Riya', 'Debjit', 'Arjun',
  'Sreya', 'Koustav', 'Ritika', 'Sourav', 'Megha', 'Aditya', 'Neha', 'Tamal', 'Poulomi', 'Rohan',
  'Tanisha', 'Aritra', 'Shreya', 'Abhishek', 'Ishita', 'Bikram', 'Mousumi', 'Kunal', 'Diya', 'Niladri',
];
const LAST_NAMES = [
  'Chatterjee', 'Sarkar', 'Roy', 'Das', 'Paul', 'Dey', 'Mukherjee', 'Banerjee', 'Ghosh', 'Sen',
  'Bose', 'Dutta', 'Bhattacharya', 'Mondal', 'Majumdar',
];

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// Lower baseline bias on notoriously difficult topics to produce a realistic classroom heatmap
const TOPIC_DIFFICULTY_PENALTY: Record<string, number> = {
  'yca4001-u3': -18,
  'yca4003-u4': -15,
  'ymt4001-u3': -12,
  'yca4002-u4': -8,
};

export const MOCK_CLASS_STUDENTS: MockClassStudent[] = FIRST_NAMES.map((first, idx) => {
  const last = LAST_NAMES[(idx * 7 + 3) % LAST_NAMES.length];
  const roll = `JISU/2024/BCA/${String(idx + 1).padStart(3, '0')}`;
  const base = 46 + (deterministicHash(`${first}-${idx}`) % 42);

  const topicMastery: Record<string, number> = {};
  let sum = 0;
  for (const topic of CLASS_HEATMAP_TOPICS) {
    const jitter = (deterministicHash(`${idx}-${topic.id}`) % 28) - 12;
    const penalty = TOPIC_DIFFICULTY_PENALTY[topic.id] ?? 0;
    const score = Math.max(18, Math.min(97, base + jitter + penalty));
    topicMastery[topic.id] = score;
    sum += score;
  }

  const overallMastery = Math.round(sum / CLASS_HEATMAP_TOPICS.length);
  return {
    id: `stu-${idx + 1}`,
    rollNo: roll,
    name: `${first} ${last}`,
    semester: 4,
    overallMastery,
    topicMastery,
    atRisk: overallMastery < 52,
  };
});

export const INITIAL_EVALUATION_ENTRIES: EvaluationEntry[] = [
  {
    id: 'eval-1',
    participantId: 'P01',
    cohort: 'AdaptiLearn',
    preQuizScore: 44,
    postQuizScore: 78,
    hitRateAt3: 88,
    citationCorrectness: 92,
    userRating: 5,
    note: 'BCNF & Cache drills helped clear misconceptions quickly.',
    createdAt: 'Pilot Batch A',
  },
  {
    id: 'eval-2',
    participantId: 'P02',
    cohort: 'AdaptiLearn',
    preQuizScore: 51,
    postQuizScore: 84,
    hitRateAt3: 90,
    citationCorrectness: 94,
    userRating: 4,
    note: 'Simple Analogy mode worked well before technical deep-dive.',
    createdAt: 'Pilot Batch A',
  },
  {
    id: 'eval-3',
    participantId: 'P03',
    cohort: 'AdaptiLearn',
    preQuizScore: 39,
    postQuizScore: 71,
    hitRateAt3: 82,
    citationCorrectness: 89,
    userRating: 4,
    note: 'AVL diagram step-by-step made double rotations clear.',
    createdAt: 'Pilot Batch A',
  },
  {
    id: 'eval-4',
    participantId: 'P04',
    cohort: 'Control',
    preQuizScore: 46,
    postQuizScore: 58,
    hitRateAt3: 0,
    citationCorrectness: 0,
    userRating: 3,
    note: 'Static PDF reading only (no adaptive tutor).',
    createdAt: 'Pilot Batch A',
  },
  {
    id: 'eval-5',
    participantId: 'P05',
    cohort: 'Control',
    preQuizScore: 49,
    postQuizScore: 61,
    hitRateAt3: 0,
    citationCorrectness: 0,
    userRating: 3,
    note: 'Standard lecture notes + unguided quiz sheet.',
    createdAt: 'Pilot Batch A',
  },
  {
    id: 'eval-6',
    participantId: 'P06',
    cohort: 'AdaptiLearn',
    preQuizScore: 55,
    postQuizScore: 86,
    hitRateAt3: 91,
    citationCorrectness: 96,
    userRating: 5,
    note: 'CIDR visualizer + timed mock test boosted exam confidence.',
    createdAt: 'Pilot Batch B',
  },
];

export const RETRIEVAL_CURVE_MOCK = [
  { k: 'Hit@1', adaptive: 68, baseline: 44 },
  { k: 'Hit@3', adaptive: 88, baseline: 63 },
  { k: 'Hit@5', adaptive: 94, baseline: 72 },
  { k: 'Hit@10', adaptive: 98, baseline: 81 },
];
