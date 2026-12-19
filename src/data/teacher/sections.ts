export interface TeacherSection {
  id: string;
  label: string;
  semester: number;
  studentCount: number;
  room: string;
  upcomingExams: number;
}

export const TEACHER_PROFILE = {
  name: 'Prof. Anindya Sen',
  department: 'Dept. of Computer Applications',
  designation: 'Associate Professor & Course Coordinator',
  institution: 'JIS University, Agarpara',
};

export const TEACHER_SECTIONS: TeacherSection[] = [
  {
    id: 'sem4-a',
    label: 'BCA Sem 4 – Section A',
    semester: 4,
    studentCount: 30,
    room: 'Block B · Lab 204',
    upcomingExams: 4,
  },
  {
    id: 'sem4-b',
    label: 'BCA Sem 4 – Section B',
    semester: 4,
    studentCount: 28,
    room: 'Block B · Room 208',
    upcomingExams: 4,
  },
  {
    id: 'sem2-a',
    label: 'BCA Sem 2 – Section A',
    semester: 2,
    studentCount: 32,
    room: 'Block A · Room 112',
    upcomingExams: 5,
  },
];

export const CLASS_MASTERY_TREND = [
  { week: 'W1', avg: 44, topQuartile: 62, atRiskRate: 48 },
  { week: 'W2', avg: 48, topQuartile: 66, atRiskRate: 42 },
  { week: 'W3', avg: 52, topQuartile: 70, atRiskRate: 37 },
  { week: 'W4', avg: 55, topQuartile: 73, atRiskRate: 33 },
  { week: 'W5', avg: 59, topQuartile: 77, atRiskRate: 28 },
  { week: 'W6', avg: 63, topQuartile: 81, atRiskRate: 23 },
  { week: 'W7', avg: 66, topQuartile: 84, atRiskRate: 20 },
  { week: 'W8', avg: 69, topQuartile: 86, atRiskRate: 17 },
];
