const axios = require('axios');

const MISTRAL_API_KEY = process.env.MISTRAL_API_KEY;
const MISTRAL_API_URL = 'https://api.mistral.ai/v1/chat/completions';

// Mistral AI Chat
exports.chat = async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    if (!MISTRAL_API_KEY) {
      return res.status(500).json({ 
        error: 'Mistral API key not configured',
        reply: 'I apologize, but the AI service is not configured. Please contact your administrator.'
      });
    }

    // Build conversation history for Mistral
    const messages = [
      {
        role: 'system',
        content: 'You are an AI Study Coach for students. Help them with their academic queries, study plans, exam preparation, time management, and provide educational guidance. Be helpful, encouraging, and concise.'
      }
    ];

    // Add conversation history if provided
    if (history && Array.isArray(history)) {
      history.forEach(msg => {
        if (msg.role === 'user') {
          messages.push({ role: 'user', content: msg.content });
        } else if (msg.role === 'assistant') {
          messages.push({ role: 'assistant', content: msg.content });
        }
      });
    }

    // Add current message
    messages.push({ role: 'user', content: message });

    console.log('Calling Mistral API with', messages.length, 'messages');

    // Call Mistral API
    const response = await axios.post(
      MISTRAL_API_URL,
      {
        model: 'mistral-tiny', // Using mistral-tiny for cost-effectiveness
        messages: messages,
        temperature: 0.7,
        max_tokens: 500
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${MISTRAL_API_KEY}`
        },
        timeout: 30000 // 30 second timeout
      }
    );

    const reply = response.data?.choices?.[0]?.message?.content;

    if (!reply) {
      throw new Error('No response from Mistral API');
    }

    console.log('Mistral API response received');

    return res.json({
      reply: reply,
      timestamp: new Date(),
      source: 'mistral'
    });

  } catch (error) {
    console.error('Mistral API error:', error.response?.data || error.message);

    // Provide fallback response
    const fallbackReply = "I'm having trouble connecting to the AI service right now. Here are some general study tips:\n\n1. Create a study schedule and stick to it\n2. Take regular breaks (try the Pomodoro technique)\n3. Practice active recall by testing yourself\n4. Review material regularly to improve retention\n5. Stay organized and prioritize difficult subjects\n\nIs there something specific I can help you with using our basic features?";

    return res.status(200).json({
      reply: fallbackReply,
      timestamp: new Date(),
      source: 'fallback',
      error: 'AI service temporarily unavailable'
    });
  }
};

module.exports = exports;
