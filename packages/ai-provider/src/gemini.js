/**
 * @family-ai/ai-provider — Gemini Wrapper
 * Google Gemini 2.5 Flash integration untuk SAVIA.
 */
const { GoogleGenerativeAI } = require('@google/generative-ai');

let genAI = null;
let model = null;

/**
 * Initialize Gemini client (singleton).
 */
function initGemini() {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      throw new Error('❌ GEMINI_API_KEY belum diset di .env!');
    }

    genAI = new GoogleGenerativeAI(apiKey);
    model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    });

    console.log(`🤖 Gemini initialized: ${process.env.GEMINI_MODEL || 'gemini-2.5-flash'}`);
  }

  return model;
}

/**
 * Chat dengan Gemini — kirim system prompt + user message.
 *
 * @param {string} systemPrompt - System instruction (karakter + memory + context)
 * @param {string} userMessage - Pesan dari user
 * @returns {Promise<{text: string, latencyMs: number}>}
 */
async function chat(systemPrompt, userMessage) {
  const gemini = initGemini();
  const startTime = Date.now();

  try {
    const chatSession = gemini.startChat({
      systemInstruction: systemPrompt,
      history: [],
      generationConfig: {
        maxOutputTokens: 500,   // Jawaban singkat padat
        temperature: 0.7,       // Sedikit kreatif tapi tetap fokus
        topP: 0.9,
      },
    });

    const result = await chatSession.sendMessage(userMessage);
    const response = result.response;
    const text = response.text();
    const latencyMs = Date.now() - startTime;

    return { text, latencyMs };
  } catch (err) {
    const latencyMs = Date.now() - startTime;

    console.error('❌ Gemini error:', err.message);

    // Fallback response
    return {
      text: 'Maaf, SAVIA lagi gangguan sebentar. Coba lagi ya beberapa saat lagi 🙏',
      latencyMs,
      error: err.message,
    };
  }
}

module.exports = { chat, initGemini };
