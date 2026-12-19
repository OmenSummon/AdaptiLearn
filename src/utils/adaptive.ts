import type {
  CitationChunk,
  ExplanationDepth,
  MasteryRecord,
  RecommendedAction,
  SyllabusSubject,
  TutorCitationRef,
} from '../types';

export interface PrereqGapItem {
  subject: SyllabusSubject;
  prereqSubject: SyllabusSubject;
  prereqMastery: number;
  targetMastery: number;
  severity: 'critical' | 'watch';
}

export function getSubjectMasteryAvg(subjectId: string, records: MasteryRecord[]): number {
  const subset = records.filter((r) => r.subjectId === subjectId);
  if (subset.length === 0) return 50;
  return Math.round(subset.reduce((acc, r) => acc + r.mastery, 0) / subset.length);
}

/**
 * Transparent deterministic priority formula for Dashboard "Recommended Next Action":
 * Priority = ((100 - mastery) / 100) * creditWeight * examUrgency * 100 + prereqBonus
 */
export function computeRecommendedActions(
  subjects: SyllabusSubject[],
  records: MasteryRecord[],
  activeSemester: number
): RecommendedAction[] {
  const semSubjects = subjects.filter((s) => s.semester === activeSemester);
  const pool = semSubjects.length > 0 ? semSubjects : subjects;
  const actions: RecommendedAction[] = [];

  for (const subject of pool) {
    const creditWeight = Number((0.8 + subject.credits * 0.12).toFixed(2));
    const hasWeakPrereq = subject.prerequisites.some((code) => {
      const pre = subjects.find((s) => s.code.toUpperCase() === code.toUpperCase());
      if (!pre) return false;
      return getSubjectMasteryAvg(pre.id, records) < 55;
    });
    const prereqBonus = hasWeakPrereq ? 14 : 0;

    for (const unit of subject.units) {
      const rec = records.find((r) => r.unitId === unit.id);
      if (!rec) continue;

      const gapFactor = Number(((100 - rec.mastery) / 100).toFixed(2));
      const priorityScore = Math.round(gapFactor * creditWeight * rec.examUrgency * 100 + prereqBonus);

      let actionType: RecommendedAction['actionType'] = 'quiz';
      let title = `5-min Remediation Quiz: ${unit.title}`;
      let description = `Mastery is ${rec.mastery}% (${rec.attempts} attempts). Targeted adaptive drill boosts retention.`;
      let durationLabel = '5 min';
      let route = `/quiz?subject=${encodeURIComponent(subject.id)}&unit=${encodeURIComponent(unit.id)}`;

      if (hasWeakPrereq && rec.mastery < 55) {
        actionType = 'prereq';
        title = `Prerequisite Refresher for ${subject.code}`;
        description = `Strengthen foundational concepts (${subject.prerequisites.join(', ')}) before tackling ${unit.title}.`;
        durationLabel = '7 min';
        route = `/tutor?subject=${encodeURIComponent(subject.id)}&prompt=${encodeURIComponent(`Review prerequisites needed for ${unit.title} in ${subject.title}`)}`;
      } else if (rec.mastery < 42) {
        actionType = 'tutor';
        title = `Cited Notes Review: ${unit.title}`;
        description = `Mastery gap detected (${rec.mastery}%). Open grounded explanations linked directly to p. ${unit.pdfPage}.`;
        durationLabel = '6 min';
        route = `/tutor?subject=${encodeURIComponent(subject.id)}&page=${unit.pdfPage}`;
      } else if (rec.mastery >= 70) {
        actionType = 'review';
        title = `Spaced Retention Check: ${subject.code}`;
        description = `Strong baseline (${rec.mastery}%). Quick Exam-Stretch check locks this into long-term memory.`;
        durationLabel = '4 min';
      }

      actions.push({
        id: `act-${unit.id}`,
        title,
        description,
        actionType,
        subjectId: subject.id,
        subjectCode: subject.code,
        unitId: unit.id,
        unitTitle: unit.title,
        durationLabel,
        priorityScore,
        breakdown: {
          gapFactor,
          creditWeight,
          urgency: rec.examUrgency,
          prereqBonus,
        },
        route,
      });
    }
  }

  return actions.sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 4);
}

export function computePrerequisiteGaps(
  subjects: SyllabusSubject[],
  records: MasteryRecord[]
): PrereqGapItem[] {
  const gaps: PrereqGapItem[] = [];

  for (const subject of subjects) {
    if (subject.prerequisites.length === 0) continue;
    const targetMastery = getSubjectMasteryAvg(subject.id, records);

    for (const prereqCode of subject.prerequisites) {
      const prereq = subjects.find((s) => s.code.toUpperCase() === prereqCode.toUpperCase());
      if (!prereq) continue;
      const prereqMastery = getSubjectMasteryAvg(prereq.id, records);
      if (prereqMastery < 72) {
        gaps.push({
          subject,
          prereqSubject: prereq,
          prereqMastery,
          targetMastery,
          severity: prereqMastery < 48 ? 'critical' : 'watch',
        });
      }
    }
  }

  return gaps.sort((a, b) => a.prereqMastery - b.prereqMastery);
}

export function generateMockTutorReply(
  prompt: string,
  depth: ExplanationDepth,
  activeSubject: SyllabusSubject | undefined,
  citations: CitationChunk[]
): { content: string; refs: TutorCitationRef[]; followUps: string[] } {
  const q = prompt.toLowerCase();

  // Score chunks by keyword overlap + active subject match
  const scored = citations.map((c) => {
    let score = activeSubject && c.subjectId === activeSubject.id ? 3 : 0;
    for (const kw of c.keywords) {
      if (q.includes(kw)) score += 4;
    }
    if (q.includes(c.subjectCode.toLowerCase())) score += 5;
    return { c, score };
  });

  const matched = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((x) => x.c);

  const primary = matched[0] ?? citations[0];
  const secondary = matched[1];

  const refs: TutorCitationRef[] = matched.map((c) => ({
    chunkId: c.id,
    label: `${c.subjectCode} · ${c.unitLabel} (p. ${c.page})`,
    page: c.page,
    subjectCode: c.subjectCode,
  }));

  const refTag1 = `[${primary.subjectCode} p. ${primary.page}]`;
  const refTag2 = secondary ? `[${secondary.subjectCode} p. ${secondary.page}]` : refTag1;

  let content = '';
  if (depth === 'analogy') {
    content = `**Simple Analogy — ${primary.heading}** ${refTag1}\n\nThink of **${primary.heading}** like organizing a busy college library desk before exams. Instead of scattering every book into one messy pile, the syllabus structures it so you locate what you need fast without repeating work.\n\n- **Core intuition:** ${primary.excerpt}\n- **Why it matters:** When you master this idea early, later modules like ${secondary ? secondary.heading : 'advanced system labs'} ${refTag2} click naturally instead of feeling like memorization.\n- **Quick mental check:** Try explaining this concept to a classmate in 2 sentences without using jargon.`;
  } else if (depth === 'summary') {
    content = `**Exam Summary — ${primary.heading}** ${refTag1}\n\nHigh-yield revision bullets pulled directly from your indexed JIS University R23 BCA notes:\n\n1. **Definition & Scope:** ${primary.excerpt}\n2. **Key Exam Focus:** Always state the underlying rule first, then draw a small labeled diagram or trace a 3-step example for full marks.\n3. **Connected Module:** Frequently paired in short/long answer sets with **${secondary ? secondary.heading : 'prerequisite topics'}** ${refTag2}.\n\n**Tip:** Expect either a comparison question ("X vs Y") or a step-by-step trace worth 5–10 marks.`;
  } else {
    content = `**Deep Technical Breakdown — ${primary.heading}** ${refTag1}\n\nAnalyzing the formal structure outlined in **${primary.subjectCode} (${primary.unitLabel}, p. ${primary.page})**:\n\n- **Syllabus Specification:** ${primary.excerpt}\n- **Design & Complexity Trade-offs:** Evaluate both correctness invariants and runtime/memory overhead. In exam derivations or code implementations, check edge cases (empty structures, boundary conditions, failure states) before concluding.\n- **Cross-Module Link:** This connects directly with **${secondary ? `${secondary.subjectCode} — ${secondary.heading}` : 'core system abstractions'}** ${refTag2}.\n\nIf you want, I can walk through a worked numerical example or launch a quick adaptive quiz on this exact unit.`;
  }

  return {
    content,
    refs,
    followUps: [
      `Give me a worked example for ${primary.heading}`,
      `What common exam mistakes occur in ${primary.subjectCode}?`,
      `Quiz me on ${primary.unitLabel} now`,
    ],
  };
}
