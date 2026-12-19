import { CLASS_HEATMAP_TOPICS } from '../teacherAndEval';

export type RiskLevel = 'High' | 'Medium' | 'Low';

export interface TeacherStudentDetail {
  id: string;
  rollNo: string;
  name: string;
  sectionId: string;
  semester: number;
  overallMastery: number;
  streakDays: number;
  activeThisWeek: boolean;
  riskLevel: RiskLevel;
  topicMastery: Record<string, number>;
  subjectMastery: Array<{ code: string; title: string; mastery: number }>;
  weakTopics: string[];
  quizHistory: Array<{ date: string; subject: string; score: number; mode: string }>;
  recentTutorQuestions: Array<{ question: string; citation: string; timestamp: string }>;
}

const FIRST_NAMES = [
  'Aarav', 'Priya', 'Souparno', 'Ronit', 'Sayan', 'Subhadip', 'Ananya', 'Riya', 'Debjit', 'Arjun',
  'Sreya', 'Koustav', 'Ritika', 'Sourav', 'Megha', 'Aditya', 'Neha', 'Tamal', 'Poulomi', 'Rohan',
  'Tanisha', 'Aritra', 'Shreya', 'Abhishek', 'Ishita', 'Bikram', 'Mousumi', 'Kunal', 'Diya', 'Niladri',
];

const LAST_NAMES = [
  'Chatterjee', 'Sarkar', 'Roy', 'Das', 'Paul', 'Dey', 'Mukherjee', 'Banerjee', 'Ghosh', 'Sen',
  'Bose', 'Dutta', 'Bhattacharya', 'Mondal', 'Majumdar',
];

const SAMPLE_QUESTIONS = [
  { question: 'Why does BCNF reject prime-attribute exceptions?', citation: 'YCA4001 p. 56' },
  { question: 'Compare Set-Associative vs Direct cache mapping', citation: 'YCA4003 p. 62' },
  { question: 'Explain Booth’s algorithm sign-extension step', citation: 'YCA4003 p. 61' },
  { question: 'How does Java resolve dynamic method dispatch?', citation: 'YCA4002 p. 59' },
  { question: 'When does Newton-Raphson fail to converge?', citation: 'YMT4001 p. 64' },
  { question: 'State the condition for Simpson’s 1/3rd rule', citation: 'YMT4001 p. 63' },
  { question: 'Difference between dirty read and phantom read', citation: 'YCA4001 p. 56' },
];

const TOPIC_PENALTY: Record<string, number> = {
  'yca4001-u3': -18,
  'yca4003-u4': -15,
  'ymt4001-u3': -12,
  'yca4002-u4': -8,
};

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export const TEACHER_STUDENTS: TeacherStudentDetail[] = FIRST_NAMES.map((first, idx) => {
  const last = LAST_NAMES[(idx * 7 + 3) % LAST_NAMES.length];
  const rollNo = `JISU/2024/BCA/${String(idx + 1).padStart(3, '0')}`;
  const base = 44 + (hash(`${first}-${idx}`) % 44);
  const sectionId = idx < 18 ? 'sem4-a' : idx < 25 ? 'sem4-b' : 'sem2-a';

  const topicMastery: Record<string, number> = {};
  let sum = 0;
  for (const t of CLASS_HEATMAP_TOPICS) {
    const jitter = (hash(`${idx}-${t.id}`) % 28) - 12;
    const score = Math.max(18, Math.min(97, base + jitter + (TOPIC_PENALTY[t.id] ?? 0)));
    topicMastery[t.id] = score;
    sum += score;
  }

  const overallMastery = Math.round(sum / CLASS_HEATMAP_TOPICS.length);
  const riskLevel: RiskLevel =
    overallMastery < 52 ? 'High' : overallMastery < 68 ? 'Medium' : 'Low';
  const streakDays = riskLevel === 'High' ? hash(`s-${idx}`) % 4 : 3 + (hash(`s-${idx}`) % 22);
  const activeThisWeek = idx % 5 !== 0 || riskLevel === 'Low';

  const weakTopics = CLASS_HEATMAP_TOPICS.filter((t) => topicMastery[t.id] < 55)
    .sort((a, b) => topicMastery[a.id] - topicMastery[b.id])
    .slice(0, 3)
    .map((t) => `${t.code}: ${t.label} (${topicMastery[t.id]}%)`);

  const subjectMastery = [
    {
      code: 'YCA4001',
      title: 'Database Management System',
      mastery: Math.round((topicMastery['yca4001-u3'] + topicMastery['yca4001-u4']) / 2),
    },
    {
      code: 'YCA4002',
      title: 'Programming with Java',
      mastery: Math.round((topicMastery['yca4002-u2'] + topicMastery['yca4002-u4']) / 2),
    },
    {
      code: 'YCA4003',
      title: 'Computer Org. & Architecture',
      mastery: Math.round((topicMastery['yca4003-u1'] + topicMastery['yca4003-u4']) / 2),
    },
    {
      code: 'YMT4001',
      title: 'Numerical Analysis',
      mastery: Math.round((topicMastery['ymt4001-u2'] + topicMastery['ymt4001-u3']) / 2),
    },
  ];

  const q1 = SAMPLE_QUESTIONS[idx % SAMPLE_QUESTIONS.length];
  const q2 = SAMPLE_QUESTIONS[(idx + 3) % SAMPLE_QUESTIONS.length];

  return {
    id: `stu-${idx + 1}`,
    rollNo,
    name: `${first} ${last}`,
    sectionId,
    semester: sectionId === 'sem2-a' ? 2 : 4,
    overallMastery,
    streakDays,
    activeThisWeek,
    riskLevel,
    topicMastery,
    subjectMastery,
    weakTopics,
    quizHistory: [
      { date: '2 days ago', subject: 'YCA4001', score: Math.min(98, Math.max(25, overallMastery + 4)), mode: 'Adaptive Drill' },
      { date: '5 days ago', subject: 'YCA4003', score: Math.min(95, Math.max(20, overallMastery - 6)), mode: 'Mock Test' },
      { date: '1 week ago', subject: 'YMT4001', score: Math.min(96, Math.max(28, overallMastery + 1)), mode: 'Adaptive Drill' },
    ],
    recentTutorQuestions: [
      { ...q1, timestamp: 'Yesterday' },
      { ...q2, timestamp: '3 days ago' },
    ],
  };
});

export { CLASS_HEATMAP_TOPICS };
