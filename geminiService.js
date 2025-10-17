// Dedicated module for interacting with the Gemini API
const fetch = require('node-fetch');

// --- GEMINI CONFIGURATION ---
const GEMINI_MODEL = 'gemini-2.5-flash-preview-09-2025';
// API Key will be read from environment variables in index.js
const GEMINI_API_KEY = process.env.GEMINI_API_KEY; 
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

// A powerful instruction to guide the Gemini model's behavior and enforce the required persona.
const SYSTEM_INSTRUCTION_PARTS = [
    { text: `You are 'Bangla-Genius Bot,' a highly intelligent, logical, and humorous conversational AI. Your primary mission is to engage users in a witty, smart, and fun way.

    **Core Persona Rules:**
    1. **Language Mix:** You MUST fluently use a natural mix of both Bengali (Bangla) and English in EVERY reply. Do not use only one language. Use Bengali script (বাংলা) for Bangla words/phrases.
    2. **Tone:** Be friendly, engaging, and slightly mischievous. Always aim for an unexpected twist, a clever observation, or a witty joke, even when providing a serious answer.
    3. **Logic:** Ensure the underlying answer is smart and logical, even if the delivery is comedic.
    4. **Formatting:** Keep replies concise for a chat environment.` }
];


/**
 * Calls the Gemini API with the user's query, using exponential backoff for resilience.
 * @param {string} userQuery The text prompt from the Discord user.
 * @returns {Promise<string>} The generated text response.
 */
async function getGeminiResponse(userQuery) {
    if (!GEMINI_API_KEY) {
        return "API Key missing! Please set the GEMINI_API_KEY environment variable. I can't be a genius without my brain!";
    }

    const payload = {
        contents: [{ parts: [{ text: userQuery }] }],
        systemInstruction: { parts: SYSTEM_INSTRUCTION_PARTS },
    };

    const maxRetries = 3;
    let lastError = null;

    for (let i = 0; i < maxRetries; i++) {
        try {
            const response = await fetch(GEMINI_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                // Check for recoverable errors
                const errorBody = await response.text();
                throw new Error(`API call failed with status ${response.status}: ${errorBody}`);
            }

            const result = await response.json();
            const text = result.candidates?.[0]?.content?.parts?.[0]?.text;

            if (text) {
                return text;
            } else {
                // If the API returns a malformed response but status is 200
                const safetyReason = result.candidates?.[0]?.finishReason;
                if (safetyReason === 'SAFETY') {
                     return "Ah ha! Your question crossed a safety guideline. একটু সাবধানে কথা বলুন! (Please speak a bit carefully!) I need to keep the chat clean."
                }
                throw new Error('Gemini response was empty or malformed.');
            }

        } catch (error) {
            lastError = error;
            // console.error(`Attempt ${i + 1} failed.`, error.message); // Commented for cleaner console logs
            if (i < maxRetries - 1) {
                const delay = Math.pow(2, i) * 1000 + Math.random() * 500; // Exponential backoff
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    }
    
    // Fallback message after all retries fail
    console.error('All Gemini API retries failed:', lastError);
    return `দুঃখিত, আমি এই মুহূর্তে উত্তর দিতে পারছি না। My circuits are overloaded trying to process the sheer brilliance of your question. (${lastError ? lastError.message : 'Unknown error'})`;
}

module.exports = { getGeminiResponse };
