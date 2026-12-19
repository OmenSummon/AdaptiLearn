interface TutorHistoryItem {
  role: 'user' | 'model';
  text: string;
}

interface TutorRequestPayload {
  prompt?: unknown;
  systemInstruction?: unknown;
  history?: unknown;
  depth?: unknown;
}

interface VercelLikeReq {
  method?: string;
  body?: unknown;
}

interface VercelLikeRes {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  end: (body: string) => void;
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

function sendJson(res: VercelLikeRes, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function parseBody(raw: unknown): TutorRequestPayload | null {
  if (!raw) return null;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw) as unknown;
      return parsed && typeof parsed === 'object' ? (parsed as TutorRequestPayload) : null;
    } catch {
      return null;
    }
  }
  return typeof raw === 'object' ? (raw as TutorRequestPayload) : null;
}

export default async function handler(req: VercelLikeReq, res: VercelLikeRes): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    sendJson(res, 500, {
      error: 'Server environment variable GEMINI_API_KEY is not configured.',
    });
    return;
  }

  const body = parseBody(req.body);
  if (!body) {
    sendJson(res, 400, { error: 'Invalid JSON request body.' });
    return;
  }

  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  if (!prompt || prompt.length > 4000) {
    sendJson(res, 400, { error: 'Prompt must be between 1 and 4000 characters.' });
    return;
  }

  const depth =
    body.depth === 'analogy' || body.depth === 'technical' || body.depth === 'summary'
      ? body.depth
      : 'summary';

  const systemInstructionText =
    typeof body.systemInstruction === 'string' && body.systemInstruction.trim().length > 0
      ? body.systemInstruction.slice(0, 12000)
      : 'You are Buddy, the personal adaptive study assistant on AdaptiLearn for JIS University BCA students. Never mention Gemini, Google, or being an LLM.';

  const history: TutorHistoryItem[] = [];
  if (Array.isArray(body.history)) {
    for (const item of body.history.slice(-12)) {
      if (
        item &&
        typeof item === 'object' &&
        ('role' in item) &&
        ('text' in item) &&
        (item.role === 'user' || item.role === 'model') &&
        typeof item.text === 'string' &&
        item.text.trim().length > 0
      ) {
        history.push({ role: item.role, text: item.text.slice(0, 4000) });
      }
    }
  }

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const contents = [
    ...history.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    })),
    {
      role: 'user',
      parts: [{ text: prompt }],
    },
  ];

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstructionText }],
        },
        contents,
        generationConfig: {
          temperature: depth === 'analogy' ? 0.7 : 0.4,
          maxOutputTokens: 1200,
        },
      }),
    });

    const data = (await upstream.json()) as GeminiResponse;

    if (!upstream.ok) {
      const msg = data?.error?.message ?? `Upstream error HTTP ${upstream.status}`;
      sendJson(res, 502, { error: msg });
      return;
    }

    const replyText = (data?.candidates?.[0]?.content?.parts ?? [])
      .map((p) => p.text ?? '')
      .join('')
      .trim();

    if (!replyText) {
      sendJson(res, 502, { error: 'Empty response from study assistant.' });
      return;
    }

    const sanitized = replyText
      .replace(/\b(Google|Gemini|LLM|large language model)\b/gi, 'Buddy on AdaptiLearn')
      .replace(/\bI am an? AI\b/gi, 'I am Buddy');

    sendJson(res, 200, { text: sanitized });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    sendJson(res, 502, { error: message });
  }
}
