import type { FlashcardItem, Sm2Rating } from '../types';

function addDaysISO(offsetDays: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function getTodayISO(): string {
  return addDaysISO(0);
}

export function isCardDueTodayOrOverdue(card: FlashcardItem): boolean {
  return card.nextReviewDate <= getTodayISO();
}

/**
 * Pure SM-2 scheduler step returning updated card parameters.
 */
export function computeSm2Update(card: FlashcardItem, rating: Sm2Rating): FlashcardItem {
  const qMap: Record<Sm2Rating, number> = {
    again: 1,
    hard: 3,
    good: 4,
    easy: 5,
  };
  const q = qMap[rating];

  let repetitions = card.repetitions;
  let intervalDays = card.intervalDays;
  let easeFactor = card.easeFactor;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 3;
    else intervalDays = Math.max(1, Math.round(intervalDays * easeFactor));

    if (rating === 'hard') intervalDays = Math.max(1, Math.round(intervalDays * 0.8));
    if (rating === 'easy') intervalDays = Math.max(4, Math.round(intervalDays * 1.3));
    repetitions += 1;
  }

  easeFactor = Number(
    Math.max(1.3, easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2)
  );

  return {
    ...card,
    repetitions,
    intervalDays,
    easeFactor,
    nextReviewDate: addDaysISO(intervalDays),
    lastRating: rating,
    lastReviewedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export function previewSm2Interval(card: FlashcardItem, rating: Sm2Rating): number {
  return computeSm2Update(card, rating).intervalDays;
}

export function buildInitialFlashcards(): FlashcardItem[] {
  return [
    {
      id: 'fc-bcnf',
      subjectId: 'yca4001',
      subjectCode: 'YCA4001',
      unitId: 'yca4001-u3',
      topic: 'BCNF vs 3NF',
      question: 'When can a relation satisfy 3NF yet violate BCNF?',
      answer:
        'When a non-trivial functional dependency X → A has a non-superkey determinant X, while the dependent attribute A is a prime attribute (part of some candidate key). BCNF removes the prime-attribute exception.',
      pdfPage: 56,
      citationLabel: 'YCA4001 · Module 5 (p. 56)',
      repetitions: 1,
      intervalDays: 2,
      easeFactor: 2.3,
      nextReviewDate: addDaysISO(-1), // Overdue
    },
    {
      id: 'fc-lossless',
      subjectId: 'yca4001',
      subjectCode: 'YCA4001',
      unitId: 'yca4001-u3',
      topic: 'Lossless-Join Decomposition',
      question: 'What condition ensures R = R1 ∪ R2 is a lossless-join decomposition?',
      answer:
        'The intersection (R1 ∩ R2) must be a superkey of either R1 or R2 under F+ (i.e., (R1 ∩ R2) → R1 or (R1 ∩ R2) → R2).',
      pdfPage: 56,
      citationLabel: 'YCA4001 · Module 5 (p. 56)',
      repetitions: 0,
      intervalDays: 1,
      easeFactor: 2.5,
      nextReviewDate: addDaysISO(0), // Due today
    },
    {
      id: 'fc-acid',
      subjectId: 'yca4001',
      subjectCode: 'YCA4001',
      unitId: 'yca4001-u4',
      topic: 'ACID Durability',
      question: 'How does a DBMS guarantee Durability after a sudden power loss?',
      answer:
        'Using Write-Ahead Logging (WAL): committed transaction log records are flushed to stable non-volatile storage before confirming COMMIT, allowing redo recovery on restart.',
      pdfPage: 56,
      citationLabel: 'YCA4001 · Module 7 (p. 56)',
      repetitions: 2,
      intervalDays: 5,
      easeFactor: 2.5,
      nextReviewDate: addDaysISO(0), // Due today
    },
    {
      id: 'fc-thrashing',
      subjectId: 'yca3001',
      subjectCode: 'YCA3001',
      unitId: 'yca3001-u3',
      topic: 'Virtual Memory Thrashing',
      question: 'What causes thrashing in demand paging, and how is it mitigated?',
      answer:
        'Thrashing occurs when the combined working sets of active processes exceed available physical RAM frames, causing constant page faults and disk swapping. Mitigate via the Working-Set model, Page-Fault Frequency (PFF) control, or lowering multiprogramming degree.',
      pdfPage: 41,
      citationLabel: 'YCA3001 · Module 3 (p. 41)',
      repetitions: 1,
      intervalDays: 3,
      easeFactor: 2.1,
      nextReviewDate: addDaysISO(0), // Due today
    },
    {
      id: 'fc-avl',
      subjectId: 'yca2001',
      subjectCode: 'YCA2001',
      unitId: 'yca2001-u3',
      topic: 'AVL Tree Rotations',
      question: 'Which rotation fixes an LR (Left-Right) imbalance in an AVL tree?',
      answer:
        'Perform a double rotation: first rotate the left child LEFT (converting LR into LL), then rotate the unbalanced ancestor RIGHT to restore balance factors into {-1, 0, +1}.',
      pdfPage: 26,
      citationLabel: 'YCA2001 · Module 3 (p. 26)',
      repetitions: 0,
      intervalDays: 1,
      easeFactor: 2.2,
      nextReviewDate: addDaysISO(0), // Due today
    },
    {
      id: 'fc-cache',
      subjectId: 'yca4003',
      subjectCode: 'YCA4003',
      unitId: 'yca4003-u4',
      topic: 'Set-Associative Cache',
      question: 'Why does a 4-way set-associative cache beat direct-mapped cache on conflict misses?',
      answer:
        'Instead of mapping each memory block to a single cache line, it maps to a set of 4 lines checked by parallel tag comparators, giving competing blocks multiple slots before eviction.',
      pdfPage: 62,
      citationLabel: 'YCA4003 · Module 9 (p. 62)',
      repetitions: 1,
      intervalDays: 4,
      easeFactor: 2.4,
      nextReviewDate: addDaysISO(1),
    },
    {
      id: 'fc-cidr',
      subjectId: 'yca5001',
      subjectCode: 'YCA5001',
      unitId: 'yca5001-u2',
      topic: 'CIDR Usable Hosts',
      question: 'How do you compute usable host IPs in an IPv4 /p subnet?',
      answer:
        'Host bits h = 32 − p. Total addresses = 2^h. Subtract 2 for the Network ID and Broadcast address → Usable hosts = 2^(32 − p) − 2 (for p ≤ 30). Example: /26 gives 2^6 − 2 = 62 hosts.',
      pdfPage: 74,
      citationLabel: 'YCA5001 · Module 2 (p. 74)',
      repetitions: 2,
      intervalDays: 6,
      easeFactor: 2.55,
      nextReviewDate: addDaysISO(2),
    },
    {
      id: 'fc-java-dispatch',
      subjectId: 'yca4002',
      subjectCode: 'YCA4002',
      unitId: 'yca4002-u2',
      topic: 'Dynamic Method Dispatch',
      question: 'How does Java resolve overridden method calls at runtime?',
      answer:
        'Through dynamic method dispatch: the JVM inspects the actual runtime object type referenced by the superclass reference variable, rather than the compile-time reference type.',
      pdfPage: 59,
      citationLabel: 'YCA4002 · Module 9 (p. 59)',
      repetitions: 1,
      intervalDays: 3,
      easeFactor: 2.5,
      nextReviewDate: addDaysISO(0), // Due today
    },
    {
      id: 'fc-num-nr',
      subjectId: 'ymt4001',
      subjectCode: 'YMT4001',
      unitId: 'ymt4001-u3',
      topic: 'Newton-Raphson Convergence',
      question: 'State the Newton-Raphson iteration formula and its primary risk.',
      answer:
        'x_{n+1} = x_n − f(x_n) / f′(x_n). It offers fast quadratic convergence near a simple root, but diverges or fails if f′(x_n) ≈ 0 or the initial guess is poor.',
      pdfPage: 64,
      citationLabel: 'YMT4001 · Module 3 (p. 64)',
      repetitions: 0,
      intervalDays: 1,
      easeFactor: 2.35,
      nextReviewDate: addDaysISO(1),
    },
    {
      id: 'fc-c-ptr',
      subjectId: 'yca1001',
      subjectCode: 'YCA1001',
      unitId: 'yca1001-u8',
      topic: 'Pointer Arithmetic in C',
      question: 'If `int *p` holds address 0x1000 on a 4-byte int system, what is `p + 3`?',
      answer:
        '0x100C (1000 + 3 × 4 = 1012 decimal). Pointer arithmetic always scales by `sizeof(*p)`.',
      pdfPage: 12,
      citationLabel: 'YCA1001 · Module 8 (p. 12)',
      repetitions: 3,
      intervalDays: 10,
      easeFactor: 2.65,
      nextReviewDate: addDaysISO(4),
    },
  ];
}
