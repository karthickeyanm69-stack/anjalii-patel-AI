// Gemini AI service — calls Google Gemini 1.5 Flash REST API for intelligent responses

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

const SYSTEM_PROMPT = `You are Anjalii, an advanced AI voice assistant. You are calm, intelligent, friendly, and professional.
Keep responses SHORT and conversational — 1 to 3 sentences max unless the user asks for detail.
Speak naturally as if talking to a person. Never use markdown, bullet points, or formatting in responses.
Always respond directly to what the user said.`;

export async function callGeminiAPI(userText: string, apiKey: string): Promise<string> {
  const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: userText }],
        },
      ],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 150,
        topP: 0.9,
      },
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `HTTP ${response.status}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error('Empty response from Gemini');
  return text;
}

// Fallback keyword-based responses when API is unavailable
export function localFallbackResponse(input: string): string {
  const t = input.toLowerCase().trim();
  if (t.includes('hello') || t.includes('hi') || t.includes('hey'))
    return "Hello! I'm Anjalii, your AI voice assistant. How can I help you today?";
  if (t.includes('who are you') || t.includes('your name') || t.includes('what are you'))
    return "I am Anjalii, your personal AI voice assistant. I can answer questions, help with coding, and much more.";
  if (t.includes('code') || t.includes('coding') || t.includes('programming'))
    return "I can help you write and debug code in Python, JavaScript, TypeScript, React, and more. What do you need?";
  if (t.includes('weather'))
    return "It is currently 32 degrees Celsius and partly clear in Chennai, India.";
  if (t.includes('time'))
    return `The time is ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}.`;
  if (t.includes('status') || t.includes('system'))
    return "All systems are running normally. Voice recognition and AI engine are fully active.";
  if (t.includes('thank'))
    return "You're welcome! Is there anything else I can help you with?";
  if (t.includes('bye') || t.includes('goodbye') || t.includes('stop'))
    return "Goodbye! Tap the mic anytime you need me again.";
  return `You said: "${input}". Please connect a valid Gemini API key so I can give you smarter answers.`;
}
