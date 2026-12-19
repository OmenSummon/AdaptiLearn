import type { SyllabusSubject, Unit } from '../types';
import { SEM_1_TO_3_SUBJECTS } from './syllabusSem1to3';
import { SEM_4_TO_6_SUBJECTS } from './syllabusSem4to6';
import { SEM_7_TO_8_SUBJECTS } from './syllabusSem7to8';

export const BCA_SUBJECTS: SyllabusSubject[] = [
  ...SEM_1_TO_3_SUBJECTS,
  ...SEM_4_TO_6_SUBJECTS,
  ...SEM_7_TO_8_SUBJECTS,
];

export interface SemesterMeta {
  semester: number;
  yearLabel: string;
  label: string;
  totalCredits: number;
  totalHours: number;
  detailedPdfAvailable: boolean;
}

export const SEMESTER_META: SemesterMeta[] = [
  { semester: 1, yearLabel: '1st Year', label: 'Semester 1', totalCredits: 19, totalHours: 22, detailedPdfAvailable: true },
  { semester: 2, yearLabel: '1st Year', label: 'Semester 2', totalCredits: 20.5, totalHours: 31, detailedPdfAvailable: true },
  { semester: 3, yearLabel: '2nd Year', label: 'Semester 3', totalCredits: 20.5, totalHours: 27, detailedPdfAvailable: true },
  { semester: 4, yearLabel: '2nd Year', label: 'Semester 4', totalCredits: 20.5, totalHours: 26, detailedPdfAvailable: true },
  { semester: 5, yearLabel: '3rd Year', label: 'Semester 5', totalCredits: 20, totalHours: 23, detailedPdfAvailable: true },
  { semester: 6, yearLabel: '3rd Year', label: 'Semester 6', totalCredits: 22.5, totalHours: 26, detailedPdfAvailable: true },
  { semester: 7, yearLabel: '4th Year', label: 'Semester 7', totalCredits: 17, totalHours: 23, detailedPdfAvailable: false },
  { semester: 8, yearLabel: '4th Year', label: 'Semester 8', totalCredits: 12, totalHours: 25, detailedPdfAvailable: false },
];

export const PASTED_BCA_SYLLABUS_TEXT = `JIS UNIVERSITY — DEPARTMENT OF CSE (BCA)
R23 Curriculum & Syllabus (Effective 2023-24 Batch) | Total Credit = 160

[SEM 1]
YCA1001 | Programming for Problem Solving | 4 Credits | 8 Modules (C Basics, Loops, Arrays, Structs, Pointers)
YCA1002 | PC Software | 4 Credits | 5 Modules (Writer, Calc, Impress, Base, OS Basics)
YBT1003 | Environmental Science | 4 Credits | 4 Units (Ecology, Air, Water, Land/Noise Pollution)
YMT1002 | Basic Mathematics | 4 Credits | 4 Modules (Linear Algebra, 2D Geometry, Differential & Integral Calculus)

[SEM 2]
YCA2001 | Data Structures | 3 Credits | 4 Modules (Linked Lists, Stacks/Queues/Recursion, Trees/Graphs, Sorting/Hashing)
YCA2002 | Digital Electronics | 3 Credits | 6 Modules (Number Systems, K-Maps, Adders/MUX, Flip-Flops, Counters, ADC/DAC)
YCA2003 | Programming with C/C++ | 4 Credits | 4 Modules (OOP, Classes, Inheritance/Polymorphism, Templates/STL)
YMT2002 | Advanced Mathematics | 4 Credits | 3 Modules (Abstract Algebra, ODEs, Sequences & Series)

[SEM 3]
YCA3001 | Operating System | 4 Credits | 4 Units (Intro, Processes/Deadlocks, Paging/Virtual Memory, Security/Distributed)
YCA3002 | Computer Graphics | 4 Credits | 4 Units (Display Hardware, DDA/Bresenham, 2D Transforms, Clipping/Curves)
YCA3003 | Software Engineering | 4 Credits | 4 Modules (SDLC, Design Tools, Testing, SQA/CMM)
YMT3001 | Mathematics for Computing | 4 Credits | 4 Modules (Propositional Logic, Graph Theory, Probability/Bayes, Statistics)

[SEM 4]
YCA4001 | Database Management System | 4 Credits | 4 Units (ANSI-SPARC, ER/Relational Algebra, Normalization, SQL/Transactions/Indexing)
YCA4002 | Programming with Java | 3 Credits | 4 Units (JVM/Basics, Inheritance/Interfaces, Exceptions/Streams, Threads/AWT)
YCA4003 | Computer Organization and Architecture | 4 Credits | 4 Units (IEEE 754/Booth, RTL/Control, CPU/I-O/DMA, Cache/TLB)
YMT4001 | Numerical Analysis | 3 Credits | 4 Modules (Errors/Interpolation, Integration, Root/Linear Solvers, ODEs)

[SEM 5]
YCA5001 | Computer Networking | 4 Credits | 4 Modules (OSI/TCP-IP, Subnetting/IPv4/IPv6, Routing/Congestion, TCP/UDP/DNS/HTTPS)
YBB5001 | Management and Accounting | 4 Credits | 2 Units (Financial, Cost & Management Accounting)
YCA5002 | Web Technology (UI/UX Development) | 4 Credits | 3 Units (HTML/CSS/JS, XML/PHP, Servlets/JDBC/JSP)

[SEM 6]
YCA601A | Mobile Computing | 4 Credits | 3 Units (WLAN/Cellular, Mobility/Localization, Ad-Hoc Routing/Security)
YCA601B | Artificial Intelligence | 4 Credits | 3 Units (Agents/Search A*, Planning/Bayes, Decision/Q-Learning)
YCA601C | Machine Learning | 4 Credits | 4 Units (Metrics, Trees/Regression, SVM/Clustering, Features/Ensembles)
YCA602A | PHP/MySQL | 4 Credits | 2 Units (PHP/MySQLi/PDO, Sessions/OOP/AJAX)
YCA602B | Python Programming | 4 Credits | 2 Units (Core/Lists, Dicts/Files/OOP)
YCA602C | Cyber Law and Security | 4 Credits | 2 Units (IT Act 2000, IPR/Cybercrime Cases)`;

const MAX_PASTE_LENGTH = 20000;

/**
 * Safe client-side syllabus parser for custom pasted lines formatted like:
 * `CODE | Title | Credits | Unit 1, Unit 2, Unit 3`
 */
export function parseCustomSyllabusLines(
  rawText: string,
  targetSemester: number
): { parsed: SyllabusSubject[]; errors: string[] } {
  const errors: string[] = [];
  if (rawText.length > MAX_PASTE_LENGTH) {
    return { parsed: [], errors: [`Input exceeds ${MAX_PASTE_LENGTH.toLocaleString()} characters limit.`] };
  }

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && l.includes('|'));

  const parsed: SyllabusSubject[] = [];
  const safeCodeRegex = /^[A-Z0-9\s-]{3,16}$/i;

  for (const line of lines) {
    const parts = line.split('|').map((p) => p.trim());
    if (parts.length < 2) continue;

    const code = parts[0].toUpperCase().replace(/\s+/g, '');
    const title = parts[1].slice(0, 100);
    if (!safeCodeRegex.test(code) || title.length < 3) {
      errors.push(`Skipped malformed line: "${line.slice(0, 48)}..."`);
      continue;
    }

    const creditMatch = parts[2]?.match(/(\d+(?:\.\d+)?)/);
    const credits = creditMatch ? Math.min(12, Math.max(0, Number(creditMatch[1]))) : 3;

    const rawUnits = (parts[3] ?? 'Unit 1: Core Concepts')
      .split(/[,;]/)
      .map((u) => u.trim())
      .filter(Boolean)
      .slice(0, 8);

    const id = `custom-${code.toLowerCase()}-${targetSemester}`;
    const units: Unit[] = rawUnits.map((u, idx) => ({
      id: `${id}-u${idx + 1}`,
      unitNumber: idx + 1,
      title: u.slice(0, 80),
      topics: [u.slice(0, 60)],
      pdfPage: idx + 1,
      summary: `Custom parsed unit from user-provided syllabus text for ${title}.`,
    }));

    parsed.push({
      id,
      code,
      title,
      semester: targetSemester,
      year: Math.ceil(targetSemester / 2),
      category: 'Custom',
      broadCategory: 'ENGG',
      type: 'Theory',
      ltp: { l: Math.max(1, Math.round(credits)), t: 0, p: 0 },
      credits,
      prerequisites: [],
      units,
      pdfPages: 'Pasted',
      syllabusNote: 'Parsed client-side from pasted syllabus text.',
      isCustom: true,
    });
  }

  return { parsed, errors };
}

export function getMasteryBand(mastery: number): 'mastered' | 'developing' | 'gap' {
  if (mastery >= 75) return 'mastered';
  if (mastery >= 45) return 'developing';
  return 'gap';
}
