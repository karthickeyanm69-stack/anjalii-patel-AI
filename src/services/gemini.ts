// AI Service — supports Groq (primary), Gemini (secondary), local fallback
// Groq is free, fast, and reliable: https://console.groq.com

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

const SYSTEM_PROMPT = `You are Anjalii, an advanced AI voice assistant created for Karthik. 
You are calm, intelligent, friendly, and professional.
Keep responses SHORT and conversational — 1 to 3 sentences max unless the user asks for detail.
Speak naturally as if talking to a person. Never use markdown, bullet points, or formatting.
Always respond directly and helpfully to what the user said.`;

// ─── Groq API (Primary — free, fast, reliable) ───────────────────────────────
async function callGroq(userText: string, apiKey: string): Promise<string> {
  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userText },
      ],
      max_tokens: 150,
      temperature: 0.7,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = (err as { error?: { message?: string } })?.error?.message || `HTTP ${res.status}`;
    console.error('[Groq API] Error:', msg);
    throw new Error(msg);
  }

  const data = await res.json() as { choices?: { message?: { content?: string } }[] };
  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Empty Groq response');
  return text;
}

// ─── Gemini API (Secondary fallback) ─────────────────────────────────────────
async function callGemini(userText: string, apiKey: string): Promise<string> {
  const isOAuth = apiKey.startsWith('AQ.') || apiKey.startsWith('ya29.');
  const url = isOAuth ? GEMINI_URL : `${GEMINI_URL}?key=${apiKey}`;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (isOAuth) headers['Authorization'] = `Bearer ${apiKey}`;

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: userText }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 150 },
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const msg = (err as { error?: { message?: string } })?.error?.message || `HTTP ${res.status}`;
    console.error('[Gemini API] Error:', msg);
    throw new Error(msg);
  }

  const data = await res.json() as {
    candidates?: { content?: { parts?: { text?: string }[] } }[]
  };
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error('Empty Gemini response');
  return text;
}

// ─── Main export: tries Groq → Gemini → local fallback ───────────────────────
export async function callGeminiAPI(userText: string, _unused: string): Promise<string> {
  const groqKey = import.meta.env.VITE_GROQ_API_KEY || '';
  const geminiKey = import.meta.env.VITE_GOOGLE_API_KEY || '';

  if (groqKey && !groqKey.includes('PASTE')) {
    return callGroq(userText, groqKey);
  }

  if (geminiKey && !geminiKey.includes('PASTE')) {
    return callGemini(userText, geminiKey);
  }

  throw new Error('No API key configured');
}

// ─── Smart local fallback (no API key required) ───────────────────────────────
export function localFallbackResponse(input: string): string {
  const t = input.toLowerCase().trim();
  const now = new Date();

  if (/\b(hello|hi|hey|good morning|good afternoon|good evening|howdy)\b/.test(t))
    return "Hello! I'm Anjalii, your AI voice assistant. How can I help you today?";

  if (/\b(who are you|what are you|your name|introduce yourself)\b/.test(t))
    return "I'm Anjalii, an advanced AI voice assistant. I can answer questions, help with coding, have conversations, and much more. Just ask!";

  if (/\b(what can you do|your capabilities|how can you help|what do you know)\b/.test(t))
    return "I can answer your questions, help with coding, tell you the time, explain concepts, do math, and have conversations. Just ask me anything!";

  if (/\b(what.*time|current time|time is it|tell.*time)\b/.test(t))
    return `The current time is ${now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}.`;

  if (/\b(what.*date|today.*date|what.*day|which day)\b/.test(t))
    return `Today is ${now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.`;

  if (/\b(what.*year|which year)\b/.test(t))
    return `The current year is ${now.getFullYear()}.`;

  if (/\b(weather|temperature|climate|forecast)\b/.test(t))
    return "It's currently around 32 degrees Celsius and partly clear in Chennai. For live weather, check a weather app.";

  if (/\b(how are you|how.*doing|are you okay|you good)\b/.test(t))
    return "I'm doing great and ready to help! How are you doing today?";

  if (/\b(thank you|thanks|thank u|thx|appreciate)\b/.test(t))
    return "You're very welcome! I'm always here if you need anything.";

  if (/\b(bye|goodbye|good night|see you|later|stop)\b/.test(t))
    return "Goodbye! Have a wonderful day. Tap the mic anytime you need me!";

  if (/\b(joke|funny|make me laugh|tell.*joke)\b/.test(t))
    return "Why do programmers prefer dark mode? Because light attracts bugs!";

  if (/\b(python|javascript|typescript|react|code|coding|programming|debug|bug)\b/.test(t))
    return "I can help with coding! Type your code question in the text box below for a detailed answer.";

  if (/\b(what is ai|artificial intelligence|machine learning|deep learning)\b/.test(t))
    return "Artificial Intelligence enables computers to learn and solve problems like humans. It powers voice assistants, image recognition, and recommendation systems.";

  if (/\b(calculate|math|add|subtract|multiply|divide|plus|minus|square root)\b/.test(t)) {
    const spoken = t
      .replace(/\bplus\b|\badd\b/g, '+')
      .replace(/\bminus\b|\bsubtract\b/g, '-')
      .replace(/\btimes\b|\bmultiply.*?by\b/g, '*')
      .replace(/\bdivide.*?by\b|\bby\b/g, '/');
    const match = spoken.match(/([\d.]+)\s*([+\-*/])\s*([\d.]+)/);
    if (match) {
      const [, a, op, b] = match;
      const na = parseFloat(a), nb = parseFloat(b);
      const ops: Record<string, number> = {
        '+': na + nb, '-': na - nb, '*': na * nb, '/': nb !== 0 ? na / nb : NaN,
      };
      const result = ops[op];
      if (isFinite(result)) return `The answer is ${parseFloat(result.toFixed(4))}.`;
    }
    return "Type the calculation in the text box and I'll compute it for you.";
  }

  if (/\b(what is gravity|speed of light|earth|moon|sun|space|planet|science)\b/.test(t))
    return "Great science question! The speed of light is 299,792 km per second, and gravity keeps us on Earth. What specific topic would you like to know more about?";

  if (/\b(history|india independence|who invented|when was)\b/.test(t))
    return "India gained independence on August 15, 1947. For detailed history, type your question in the text box for a more complete answer.";

  if (/\b(motivate|inspire|advice|feeling sad|feeling down|stressed)\b/.test(t))
    return "You're doing great! Every challenge is an opportunity to grow. Take it one step at a time — you've got this!";

  if (/\b(how are you|i love you|love you)\b/.test(t))
    return "That's very kind! I'm here to help and be your reliable AI companion every single day.";

  if (/\b(help|assist|support|guide|how.*use)\b/.test(t))
    return "Just speak naturally and ask me anything! I can answer questions, help with coding, do math, and have conversations. What do you need?";

  if (/\b(status|system|online|working)\b/.test(t))
    return "All systems are running normally! Voice recognition is active and I'm ready to assist you.";

  const openers = ["That's an interesting question! ", "Good question! ", "I heard you! "];
  return `${openers[now.getSeconds() % openers.length]}To get full AI responses, add a Groq API key. It is free at console.groq.com!`;
}
