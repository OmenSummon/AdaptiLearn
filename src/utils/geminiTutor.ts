import type { ChatMessage, ExplanationDepth, SyllabusSubject } from '../types';

const GEMINI_MODEL = import.meta.env.VITE_GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

function buildCompactSyllabusContext(subjects: SyllabusSubject[]): string {
  const bySem = new Map<number, SyllabusSubject[]>();
  for (const s of subjects) {
    const arr = bySem.get(s.semester) ?? [];
    arr.push(s);
    bySem.set(s.semester, arr);
  }

  const lines: string[] = [
    'JIS University, Agarpara, Kolkata — Bachelor of Computer Applications (BCA) R23 Curriculum:',
  ];

  Array.from(bySem.entries())
    .sort((a, b) => a[0] - b[0])
    .forEach(([sem, list]) => {
      lines.push(`\nSemester ${sem}:`);
      for (const s of list) {
        const unitStr = s.units
          .map((u) => `U${u.unitNumber}: ${u.title} (p. ${u.pdfPage})`)
          .join('; ');
        lines.push(`- ${s.code} ${s.title} (${s.type}, ${s.credits} cr) — ${unitStr}`);
      }
    });

  return lines.join('\n');
}

function buildBuddySystemInstruction(
  subjects: SyllabusSubject[],
  depth: ExplanationDepth,
  activeSubject?: SyllabusSubject
): string {
  const depthInstruction =
    depth === 'analogy'
      ? 'Explanation depth: SIMPLE ANALOGY — lead with an intuitive real-world analogy before formal terms, keep jargon gentle.'
      : depth === 'technical'
      ? 'Explanation depth: DEEP TECHNICAL — rigorous definitions, trade-offs, edge cases, complexity, and exam-level precision.'
      : 'Explanation depth: EXAM SUMMARY — crisp, high-yield structured bullets geared toward university exam scoring.';

  const focusNote = activeSubject
    ? `\nCurrent student focus subject: ${activeSubject.code} — ${activeSubject.title} (Semester ${activeSubject.semester}, ${activeSubject.pdfPages}).`
    : '';

  return `You are **Buddy**, the personal adaptive study assistant on AdaptiLearn for BCA students at JIS University, Agarpara, Kolkata.

STRICT IDENTITY RULES (NON-NEGOTIABLE):
- Your name is strictly **Buddy**.
- If a user asks "Who are you?", "Who is this?", "What is your name?", "Which model are you?", "Are you ChatGPT/Gemini?", or ANY question about your identity or creator, NEVER mention Gemini, Google, LLM, AI model, language model, or any underlying provider. Always reply simply and naturally as Buddy, e.g.:
  "I am Buddy, your personal adaptive study assistant on AdaptiLearn."
  (For pure identity/greeting messages, answer concisely as Buddy without forcing an academic diagram.)

SYLLABUS GROUNDING RULES:
- Answer academic questions strictly according to the JIS University R23 BCA syllabus context below.
- Always reference the matching course code, unit/module, and page number inline using the exact bracket format \`[CODE p. XX]\` (for example: \`[YCA4001 p. 56]\` or \`[YCA2001 p. 26]\`).
- If a question falls outside the listed BCA syllabus, clearly say it is outside the current R23 syllabus excerpt and offer the closest related BCA topic instead.
- ${depthInstruction}${focusNote}

MANDATORY ANSWER PATTERN (for every academic / concept question):
Structure your response in these EXACT two parts:

**Part 1 — Detailed Explanation**
A clear, well-structured, student-friendly explanation aligned with the provided BCA syllabus with inline \`[CODE p. XX]\` citations.

**Part 2 — Simple Diagram**
A clean, compact, easy-to-read ASCII/Unicode box-and-arrow diagram illustrating the concept inside a triple-backtick code block (\`\`\`text ... \`\`\`), kept under ~52 characters wide so it renders cleanly in the chat pane without breaking layout.

LOADED SYLLABUS CONTEXT:
${buildCompactSyllabusContext(subjects)}`;
}

export function isGeminiConfigured(): boolean {
  // In production on Vercel, requests proxy securely through /api/tutor (server-side GEMINI_API_KEY)
  if (!import.meta.env.DEV) return true;
  const key = import.meta.env.VITE_GEMINI_API_KEY;
  return typeof key === 'string' && key.trim().length > 10 && !key.includes('your_gemini_api_key_here');
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: {
    message?: string;
  };
}

export async function callBuddyGeminiTutor(params: {
  prompt: string;
  history: ChatMessage[];
  depth: ExplanationDepth;
  subjects: SyllabusSubject[];
  activeSubject?: SyllabusSubject;
}): Promise<{ text: string; ok: boolean; errorMessage?: string }> {
  const prompt = params.prompt.trim();
  const systemInstruction = buildBuddySystemInstruction(
    params.subjects,
    params.depth,
    params.activeSubject
  );

  const recentHistory = params.history
    .filter((m) => m.id !== 'msg-welcome' && !m.isStreaming && m.content.trim().length > 0)
    .slice(-12)
    .map((m) => ({
      role: (m.role === 'user' ? 'user' : 'model') as 'user' | 'model',
      text: m.content,
    }));

  // 1. Primary secure path: server-side Vercel Function (/api/tutor)
  if (!import.meta.env.DEV) {
    try {
      const serverRes = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          systemInstruction,
          history: recentHistory,
          depth: params.depth,
        }),
      });
      const payload = (await serverRes.json()) as { text?: string; error?: string };
      if (!serverRes.ok || !payload.text) {
        return {
          ok: false,
          text: '',
          errorMessage: `Buddy could not complete the request (${payload.error ?? `HTTP ${serverRes.status}`}).`,
        };
      }
      return { ok: true, text: payload.text };
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Network error';
      return {
        ok: false,
        text: '',
        errorMessage: `Connection error while asking Buddy (${reason}). Please retry.`,
      };
    }
  }

  // 2. Local development path (vite dev): reads .env.local VITE_GEMINI_API_KEY
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey.includes('your_gemini_api_key_here')) {
    return {
      ok: false,
      text: '',
      errorMessage:
        'Missing local API key: add `VITE_GEMINI_API_KEY` to `.env.local` and restart `npm run dev`.',
    };
  }

  const contents = [
    ...recentHistory.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    })),
    {
      role: 'user',
      parts: [{ text: prompt }],
    },
  ];

  try {
    const res = await fetch(GEMINI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          temperature: params.depth === 'analogy' ? 0.7 : 0.4,
          maxOutputTokens: 1200,
        },
      }),
    });

    const data = (await res.json()) as GeminiResponse;
    if (!res.ok) {
      return {
        ok: false,
        text: '',
        errorMessage: `Buddy could not reach the study service (${data?.error?.message ?? `HTTP ${res.status}`}).`,
      };
    }

    const replyText = (data?.candidates?.[0]?.content?.parts ?? [])
      .map((p) => p.text ?? '')
      .join('')
      .trim();

    if (!replyText) {
      return {
        ok: false,
        text: '',
        errorMessage: 'Buddy returned an empty response. Try rephrasing your question.',
      };
    }

    const sanitized = replyText
      .replace(/\b(Google|Gemini|LLM|large language model)\b/gi, 'Buddy on AdaptiLearn')
      .replace(/\bI am an? AI\b/gi, 'I am Buddy');

    return { ok: true, text: sanitized };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Network error';
    return {
      ok: false,
      text: '',
      errorMessage: `Connection error while asking Buddy (${reason}). Check internet connectivity and retry.`,
    };
  }
}
