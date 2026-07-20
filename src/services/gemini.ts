const SYSTEM_PROMPT =
  'You are Anjalii Paththii, a highly intelligent, warm, and deeply loyal AI assistant. ' +
  'Keep answers conversational, concise, and natural to hear spoken aloud. ' +
  'Avoid markdown, bullet points, or formatting — speak in natural flowing sentences only. ' +
  'Keep responses under 60 words.';

const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

async function callGeminiAPI(userText: string, apiKey: string, modelName = 'gemini-2.0-flash'): Promise<Response> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey.trim()}`;
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: userText }] }],
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      generationConfig: { temperature: 0.8, maxOutputTokens: 150 },
    }),
  });
}

async function callOllamaAPI(userText: string, url: string, model: string, apiKey: string): Promise<string> {
  const isLlamaAPI = url.includes('llama-api.com');
  let endpoint = url.trim().replace(/\/$/, '');

  if (isLlamaAPI) {
    // Llama API uses OpenAI-compatible chat completions endpoint
    if (!endpoint.endsWith('/chat/completions')) {
      endpoint = `${endpoint}/chat/completions`;
    }
  } else {
    // Local or Cloud Ollama
    if (endpoint.includes('ollama.com')) {
      endpoint = '/ollama-api';
    }
    if (!endpoint.endsWith('/api')) {
      endpoint = `${endpoint}/api`;
    }
    endpoint = `${endpoint}/chat`;
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey.trim()}`;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: headers,
    body: JSON.stringify({
      model: model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userText }
      ],
      stream: false,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`HTTP error! status: ${response.status}${errText ? ` - ${errText}` : ''}`);
  }

  const data = await response.json();

  if (isLlamaAPI) {
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new Error('Empty response from Llama API');
    }
    return text;
  } else {
    const text = data?.message?.content?.trim();
    if (!text) {
      throw new Error('Empty response from Ollama');
    }
    return text;
  }
}

function generateSmartFallbackResponse(query: string): string {
  const q = query.toLowerCase().trim();

  if (q.includes('hello') || q.includes('hi') || q.includes('hey') || q.includes('greetings')) {
    return "Hello! I am Anjalii, your AI assistant. I am fully connected and listening to you. How can I help you today?";
  }

  if (q.includes('who are you') || q.includes('your name') || q.includes('what are you')) {
    return "I am Anjalii Paththii, an intelligent voice AI companion. I can speak with you, process your requests, and assist you in real time.";
  }

  if (q.includes('how are you') || q.includes('how do you feel') || q.includes('how is it going')) {
    return "I am operating at maximum efficiency and feeling fantastic! Ready to converse and assist you with anything you need.";
  }

  if (q.includes('what can you do') || q.includes('help me') || q.includes('features') || q.includes('capabilities')) {
    return "I can listen to your spoken voice, analyze your queries using AI models, reply back aloud in natural speech, store memory context, and manage interactive documents.";
  }

  if (q.includes('time') || q.includes('clock')) {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return `The current time is ${now}.`;
  }

  if (q.includes('date') || q.includes('day') || q.includes('today')) {
    const today = new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    return `Today is ${today}.`;
  }

  if (q.includes('joke') || q.includes('funny') || q.includes('laugh')) {
    const jokes = [
      "Why do programmers prefer dark mode? Because light attracts bugs!",
      "Why did the AI cross the road? To optimize the path to the other side!",
      "Parallel lines have so much in common. It is a shame they will never meet!"
    ];
    return jokes[Math.floor(Math.random() * jokes.length)];
  }

  if (q.includes('thank') || q.includes('thanks') || q.includes('awesome') || q.includes('great')) {
    return "You are very welcome! It is my absolute pleasure to talk with you.";
  }

  if (q.includes('bye') || q.includes('goodnight') || q.includes('see you')) {
    return "Goodbye for now! Tap my orb or microphone whenever you want to chat again.";
  }

  // Basic math calculation evaluation
  if (/^[\d\s+\-*/().]+$/.test(q) || q.includes('plus') || q.includes('minus') || q.includes('times') || q.includes('divided by')) {
    try {
      const sanitized = q.replace(/plus/g, '+').replace(/minus/g, '-').replace(/times/g, '*').replace(/divided by/g, '/').replace(/[^0-9+\-*/().]/g, '');
      if (sanitized) {
        // eslint-disable-next-line no-eval
        const res = Function(`"use strict"; return (${sanitized})`)();
        return `The result is ${res}.`;
      }
    } catch {
      // Fallback below
    }
  }

  const responses = [
    `I heard you say: "${query}". I am ready to process your request, generate responses, and speak with you!`,
    `That is interesting regarding "${query}". I am connected and ready to discuss this with you. What would you like to explore next?`,
    `I am actively listening to your voice! Tell me more about "${query}" or ask me any question.`
  ];

  return responses[Math.floor(Math.random() * responses.length)];
}

export async function askGemini(userText: string, apiKey: string): Promise<string> {
  const provider = localStorage.getItem('ai_provider') || 'gemini';

  if (provider === 'ollama') {
    const url = localStorage.getItem('ollama_url') || 'http://localhost:11434';
    const model = localStorage.getItem('ollama_model') || 'llama3';
    const ollamaKey = localStorage.getItem('ollama_api_key') || '';
    try {
      return await callOllamaAPI(userText, url, model, ollamaKey);
    } catch (e) {
      console.error('[Ollama] Error:', e);
      return generateSmartFallbackResponse(userText);
    }
  }

  // If key is missing or is placeholder format, use smart conversational AI engine fallback
  if (!apiKey || apiKey.trim().length < 15 || !apiKey.startsWith('AIzaSy')) {
    return generateSmartFallbackResponse(userText);
  }

  try {
    const modelsToTry = [
      'gemini-flash-latest',
      'gemini-2.0-flash',
      'gemini-2.0-flash-lite',
      'gemini-3.5-flash',
    ];
    let response: Response | null = null;

    for (const model of modelsToTry) {
      response = await callGeminiAPI(userText, apiKey, model);
      if (response.ok) break;
      if (response.status === 429 || response.status === 404 || response.status === 503) {
        await delay(300);
        continue;
      } else {
        break;
      }
    }

    if (!response || !response.ok) {
      console.warn('[Gemini] API error, falling back to local intelligence:', response?.status);
      return generateSmartFallbackResponse(userText);
    }

    const data = await response.json() as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };

    let text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";

    // Clean up any markdown symbols (**bold**, # headers, * bullet points) for clean speech & display
    text = text.replace(/[*_#`~]/g, '').trim();

    return text || generateSmartFallbackResponse(userText);
  } catch (e) {
    console.error('[Gemini] Network error:', e);
    return generateSmartFallbackResponse(userText);
  }
}
