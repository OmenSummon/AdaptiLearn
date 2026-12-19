import type {
  CodeSnippet,
  DiagramKind,
  ExamScheduleEntry,
  MasteryRecord,
  StudyPlanSession,
  SyllabusSubject,
} from '../types';

function addDays(base: Date, days: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

export function buildDefaultExamSchedule(
  subjects: SyllabusSubject[],
  semester: number
): ExamScheduleEntry[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const semTheory = subjects.filter((s) => s.semester === semester && s.type === 'Theory');
  const pool = semTheory.length > 0 ? semTheory : subjects.slice(0, 4);

  return pool.map((s, idx) => ({
    subjectId: s.id,
    subjectCode: s.code,
    examDate: addDays(today, 7 + idx * 3).toISOString().slice(0, 10),
  }));
}

export function generateWeeklyStudyPlan(
  subjects: SyllabusSubject[],
  records: MasteryRecord[],
  examSchedule: ExamScheduleEntry[],
  activeSemester: number
): StudyPlanSession[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const semSubjects = subjects.filter((s) => s.semester === activeSemester);
  const pool = semSubjects.length > 0 ? semSubjects : subjects.slice(0, 4);

  const scoredUnits: Array<{
    subject: SyllabusSubject;
    unitId: string;
    topic: string;
    mastery: number;
    priority: number;
    daysLeft: number;
  }> = [];

  for (const subject of pool) {
    const exam = examSchedule.find((e) => e.subjectId === subject.id);
    const daysLeft = exam
      ? Math.max(1, Math.round((new Date(exam.examDate).getTime() - today.getTime()) / 86400000))
      : 18;
    const examProximityWeight = daysLeft <= 7 ? 1.7 : daysLeft <= 12 ? 1.35 : 1.0;

    for (const unit of subject.units) {
      const rec = records.find((r) => r.unitId === unit.id);
      const mastery = rec?.mastery ?? 50;
      const gap = (100 - mastery) / 100;
      const priority = Math.round((gap * 100) * examProximityWeight * (0.85 + subject.credits * 0.1));
      scoredUnits.push({
        subject,
        unitId: unit.id,
        topic: unit.title,
        mastery,
        priority,
        daysLeft,
      });
    }
  }

  scoredUnits.sort((a, b) => b.priority - a.priority);
  if (scoredUnits.length === 0) return [];

  // Allocate 14 weekly sessions (2 per day across 7 days starting today)
  // Top weak/urgent topics receive extra slots automatically
  const weightedBag: typeof scoredUnits = [];
  scoredUnits.forEach((item, idx) => {
    const repeats = item.mastery < 45 ? 3 : item.mastery < 65 ? 2 : 1;
    if (idx < 8) {
      for (let r = 0; r < repeats; r++) weightedBag.push(item);
    }
  });
  if (weightedBag.length === 0) weightedBag.push(...scoredUnits);

  const sessions: StudyPlanSession[] = [];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  for (let day = 0; day < 7; day++) {
    const dt = addDays(today, day);
    const dayLabel = day === 0 ? 'Today' : day === 1 ? 'Tomorrow' : dayNames[dt.getDay()];
    const dateLabel = dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

    const slotsForDay = 2;
    for (let slot = 0; slot < slotsForDay; slot++) {
      const pick = weightedBag[(day * slotsForDay + slot) % weightedBag.length];
      const focusType: StudyPlanSession['focusType'] =
        pick.mastery < 45
          ? 'Remediation'
          : pick.daysLeft <= 8
          ? 'Exam Revision'
          : pick.mastery >= 75
          ? 'Spaced Recall'
          : 'Core Practice';

      const durationMinutes = pick.mastery < 45 ? 60 : pick.mastery < 70 ? 45 : 30;

      sessions.push({
        id: `sp-d${day}-s${slot}-${pick.unitId}`,
        dayIndex: day,
        dayLabel,
        dateLabel,
        subjectId: pick.subject.id,
        subjectCode: pick.subject.code,
        unitId: pick.unitId,
        topic: pick.topic,
        durationMinutes,
        focusType,
        priorityScore: pick.priority,
        masterySnapshot: pick.mastery,
        completed: false,
      });
    }
  }

  return sessions;
}

/**
 * Matches tutor prompt text to an optional C/Java sandbox snippet and/or SVG diagram.
 */
export function resolveTutorRichExtras(prompt: string): {
  codeSnippet?: CodeSnippet;
  diagramKind?: DiagramKind;
} {
  const q = prompt.toLowerCase();

  let diagramKind: DiagramKind | undefined;
  if (q.includes('avl') || q.includes('rotation') || q.includes('balance factor')) {
    diagramKind = 'avl';
  } else if (
    q.includes('er model') ||
    q.includes('er diagram') ||
    q.includes('entity') ||
    q.includes('cardinality') ||
    q.includes('weak entity')
  ) {
    diagramKind = 'er';
  } else if (q.includes('cidr') || q.includes('subnet') || q.includes('ipv4') || q.includes('/26')) {
    diagramKind = 'cidr';
  }

  let codeSnippet: CodeSnippet | undefined;
  if (q.includes('pointer') || q.includes('swap') || q.includes('linked list') || q.includes('c code')) {
    codeSnippet = {
      id: 'snip-c-ptr',
      language: 'c',
      title: 'Pointer Arithmetic & Swap (YCA1001 · p. 12)',
      code: `#include <stdio.h>

void swap(int *x, int *y) {
    int temp = *x;
    *x = *y;
    *y = temp;
}

int main(void) {
    int a[5] = {10, 20, 30, 40, 50};
    int *p = a;
    printf("*(p + 2) = %d\\n", *(p + 2));
    swap(&a[0], &a[4]);
    printf("After swap: a[0]=%d, a[4]=%d\\n", a[0], a[4]);
    return 0;
}`,
      sampleOutput: `*(p + 2) = 30
After swap: a[0]=50, a[4]=10

[Exit 0 · Simulated GCC C17 Runner]`,
      explanation: 'Demonstrates array-pointer equivalence *(p + i) and in-place mutation via pass-by-address.',
    };
  } else if (
    q.includes('java') ||
    q.includes('interface') ||
    q.includes('dispatch') ||
    q.includes('thread') ||
    q.includes('polymorphism')
  ) {
    codeSnippet = {
      id: 'snip-java-dispatch',
      language: 'java',
      title: 'Dynamic Method Dispatch (YCA4002 · p. 59)',
      code: `interface Payment {
    void pay(int amount);
}

class UpiPayment implements Payment {
    public void pay(int amount) {
        System.out.println("Paid Rs." + amount + " via UPI");
    }
}

class CardPayment implements Payment {
    public void pay(int amount) {
        System.out.println("Paid Rs." + amount + " via Card");
    }
}

public class Demo {
    public static void main(String[] args) {
        Payment p = new UpiPayment();
        p.pay(500);
        p = new CardPayment();
        p.pay(1200);
    }
}`,
      sampleOutput: `Paid Rs.500 via UPI
Paid Rs.1200 via Card

[Exit 0 · Simulated OpenJDK 21 Runner]`,
      explanation: 'The JVM chooses the overridden `pay()` method from the runtime object type (`UpiPayment` vs `CardPayment`).',
    };
  }

  return { codeSnippet, diagramKind };
}
