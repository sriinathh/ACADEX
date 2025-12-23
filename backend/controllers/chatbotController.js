// Simple AI Chatbot Controller
// Integrates with Google Generative Language (Gemini) if GEMINI_API_KEY is provided.
const axios = require('axios');

const callGemini = async (message, apiKey) => {
  // Uses Google's Generative Language REST endpoint (v1beta2). If this fails,
  // caller should fall back to rule-based responses.
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta2/models/text-bison-001:generate?key=${apiKey}`;
    const body = {
      prompt: {
        text: message
      },
      temperature: 0.2,
      maxOutputTokens: 512,
      candidateCount: 1
    };

    const resp = await axios.post(url, body, { timeout: 10000 });
    const data = resp.data || {};
    // Try common response fields used by the API
    const candidate = data.candidates && data.candidates[0];
    if (candidate) {
      // candidate.content may be an array of parts or a string depending on API version
      if (typeof candidate.output === 'string' && candidate.output.length > 0) return candidate.output;
      if (candidate.content) {
        if (Array.isArray(candidate.content)) {
          const part = candidate.content.find(p => p.type === 'text') || candidate.content[0];
          if (part && (part.text || part.content)) return part.text || part.content;
        }
        if (typeof candidate.content === 'string') return candidate.content;
      }
    }

    // fallback to possible top-level text field
    if (data.outputText) return data.outputText;
    if (data.result && data.result.output) return data.result.output;

    return null;
  } catch (err) {
    console.warn('Gemini call failed:', err?.message || err);
    return null;
  }
};

exports.chat = async (req, res) => {
  try {
    console.log('chatbotController.chat called - path:', req.path);
    console.log('Auth header present:', !!req.headers.authorization);
    console.log('req.user (from auth):', req.user ? { id: req.user.id, email: req.user.email } : null);
    const { message, context } = req.body;
    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

    // If we have an API key, prefer calling Gemini/Generative Language
    if (apiKey) {
      console.log('Using Gemini API key, invoking model');
      const aiReply = await callGemini(message, apiKey);
      console.log('Gemini reply (raw):', aiReply ? aiReply.substring(0, 200) : null);
      if (aiReply) {
        return res.json({ message: aiReply, timestamp: new Date(), source: 'gemini' });
      }
      // if Gemini failed, continue to rule-based fallback
    }

    // Rule-based fallback (existing behavior)
    let response = '';
    const lowerMsg = (message || '').toLowerCase();

    if (lowerMsg.includes('hello') || lowerMsg.includes('hi')) {
      response = "Hello! I'm your AI study assistant. How can I help you today? I can help with:\n• Study tips\n• Exam preparation\n• Quiz creation\n• Doubt clarification\n• Study plans";
    } else if (lowerMsg.includes('exam') || lowerMsg.includes('test')) {
      response = "For exam preparation, I recommend:\n1. Create a study schedule\n2. Review previous quizzes\n3. Practice mock tests\n4. Focus on weak topics\n5. Get adequate rest before exams\n\nWould you like me to create a personalized study plan?";
    } else if (lowerMsg.includes('study plan') || lowerMsg.includes('schedule')) {
      response = "Here's a suggested study plan:\n\n📅 Monday-Friday:\n• 6:00 PM - Subject revision (2 hours)\n• 8:00 PM - Practice problems (1 hour)\n\n📅 Saturday:\n• Morning: Mock test\n• Afternoon: Weak topic focus\n\n📅 Sunday:\n• Review and relaxation\n\nShall I customize this based on your subjects?";
    } else if (lowerMsg.includes('quiz') || lowerMsg.includes('mcq')) {
      response = "I can help you practice with quizzes! Which subject would you like to quiz on?\n• Data Structures\n• Algorithms\n• Database Systems\n• Operating Systems\n• Computer Networks\n\nJust let me know and I'll generate questions for you.";
    } else if (lowerMsg.includes('notes') || lowerMsg.includes('summary')) {
      response = "I can help summarize topics! Please specify:\n• Which subject?\n• Which unit/chapter?\n• What level of detail do you need?\n\nI'll create a concise summary for you.";
    } else if (lowerMsg.includes('certificate') || lowerMsg.includes('achievement')) {
      response = "Great question! You can earn certificates by:\n✅ Completing course quizzes with passing marks\n✅ Achieving high attendance (>85%)\n✅ Participating in events\n✅ Maintaining consistent performance\n\nCheck your Profile to see earned certificates!";
    } else if (lowerMsg.includes('attendance') || lowerMsg.includes('absent')) {
      response = "Maintaining good attendance is crucial! Here's why:\n• Minimum 75% required for exams\n• Better understanding through lectures\n• Participation points\n\nCurrent attendance: Check your dashboard.\nNeed help improving attendance?";
    } else if (lowerMsg.includes('assignment') || lowerMsg.includes('homework')) {
      response = "For assignments, follow these steps:\n1. Read instructions carefully\n2. Plan your work early\n3. Research thoroughly\n4. Submit before deadline\n5. Review feedback\n\nCheck your dashboard for pending assignments!";
    } else if (lowerMsg.includes('help') || lowerMsg.includes('what can you do')) {
      response = "I'm your AI study companion! I can:\n\n🎓 Academic Support:\n• Create study plans\n• Generate quizzes\n• Summarize topics\n• Explain concepts\n\n📊 Performance:\n• Track progress\n• Provide recommendations\n• Predict outcomes\n\n📚 Resources:\n• Suggest study materials\n• Time management tips\n• Exam strategies\n\nJust ask me anything!";
    } else {
      response = `I understand you're asking about "${message}". While I'm still learning, I can help with:\n• Study schedules\n• Exam preparation\n• Quiz practice\n• Topic summaries\n• Performance tracking\n\nCould you rephrase your question or ask about one of these topics?`;
    }

    res.json({ message: response, timestamp: new Date(), source: 'fallback' });

  } catch (err) {
    console.error('chatbotController.chat error:', err);
    res.status(500).json({ message: "Chat error", error: err.message });
  }
};

// Get chat history
exports.getChatHistory = async (req, res) => {
  try {
    // In production, store chat history in database
    // For now, return empty array
    res.json([]);
  } catch (err) {
    res.status(500).json({ message: "Error fetching chat history", error: err.message });
  }
};

module.exports = exports;
