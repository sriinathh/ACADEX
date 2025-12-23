import React, { useState, useEffect, useRef } from 'react';
import { FaRobot, FaPaperPlane, FaSpinner, FaTimes, FaLightbulb } from 'react-icons/fa';
import axios from 'axios';

export default function AIStudyAssistant({ context, isOpen, onClose }) {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      loadChatHistory();
    }
  }, [isOpen]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadChatHistory = async () => {
    setLoadingHistory(true);
    try {
      const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      const token = localStorage.getItem('token');
      
      const response = await axios.get(`${API_URL}/api/student/ai-assistant/history`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.data && response.data.length > 0) {
        setMessages(response.data);
      } else {
        // Welcome message
        setMessages([
          {
            id: 'welcome',
            role: 'assistant',
            content: '👋 Hi! I\'m your AI Study Assistant. I can help you with:\n\n• Explaining topics\n• Suggesting study strategies\n• Answering questions about your courses\n• Providing learning tips\n\nWhat would you like to know?',
            timestamp: new Date().toISOString(),
          },
        ]);
      }
    } catch (err) {
      console.error('Error loading chat history:', err);
      // Show welcome message anyway
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          content: '👋 Hi! I\'m your AI Study Assistant. I can help you with:\n\n• Explaining topics\n• Suggesting study strategies\n• Answering questions about your courses\n• Providing learning tips\n\nWhat would you like to know?',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSend = async () => {
    if (!inputMessage.trim() || loading) return;

    const userMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputMessage,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    const messageToSend = inputMessage;
    setInputMessage('');
    setLoading(true);

    try {
      const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
      const token = localStorage.getItem('token');
      
      // Try to use Mistral chatbot endpoint first
      const response = await axios.post(
        `${API_URL}/api/chatbot/mistral`,
        { 
          message: messageToSend,
          context: context,
          history: messages
        },
        { 
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      const assistantMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.data?.reply || response.data?.message || response.data?.content || 'I apologize, but I encountered an issue. Please try again.',
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      console.error('Error sending message:', err);
      
      // Fallback to helpful responses based on keywords
      let fallbackResponse = 'I\'m currently experiencing connectivity issues. However, I can still help! Try asking about specific topics like "explain data structures" or "how to prepare for exams".';
      
      const lowerMessage = messageToSend.toLowerCase();
      if (lowerMessage.includes('data structure')) {
        fallbackResponse = '📚 Data Structures are fundamental ways to organize and store data efficiently. Key topics include:\n\n• Arrays & Linked Lists\n• Stacks & Queues\n• Trees & Graphs\n• Hash Tables\n\nWhich specific data structure would you like to learn about?';
      } else if (lowerMessage.includes('algorithm')) {
        fallbackResponse = '🔍 Algorithms are step-by-step procedures to solve problems. Important categories:\n\n• Sorting (QuickSort, MergeSort)\n• Searching (Binary Search)\n• Dynamic Programming\n• Graph Algorithms\n\nWhat algorithm concept interests you?';
      } else if (lowerMessage.includes('exam') || lowerMessage.includes('test')) {
        fallbackResponse = '📝 Exam Preparation Tips:\n\n1. Review your learning path regularly\n2. Practice adaptive quizzes\n3. Watch recommended videos\n4. Focus on exam-weighted topics\n5. Take mock tests\n\nNeed help with a specific subject?';
      } else if (lowerMessage.includes('how') || lowerMessage.includes('what') || lowerMessage.includes('explain')) {
        fallbackResponse = 'I\'d be happy to help explain that! To give you the best answer, could you specify which topic from your learning path you\'re curious about? Check your AI Learning Path section for your current topics.';
      }
      
      const errorMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: fallbackResponse,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const suggestedQuestions = [
    'Explain this topic in simple terms',
    'What should I focus on for exams?',
    'Give me practice questions',
    'Suggest study resources',
  ];

  const handleSuggestedQuestion = (question) => {
    setInputMessage(question);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-96 h-[600px] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-white-500 to-white-600 p-4 text-white flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <span className="text-2xl">🗨️</span>
            </div>
            <div>
              <h3 className="font-bold">AI Study Assistant</h3>
              <p className="text-xs text-blue-100">Always here to help</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center transition-all"
          >
            <FaTimes />
          </button>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 bg-gray-50 space-y-4">
          {loadingHistory ? (
            <div className="flex items-center justify-center h-full">
              <FaSpinner className="animate-spin text-2xl text-blue-600" />
            </div>
          ) : (
            <>
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                      message.role === 'user'
                        ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white'
                        : 'bg-white border border-gray-200 text-gray-800'
                    }`}
                  >
                    {message.role === 'assistant' && (
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-sm">🗨️</span>
                        <span className="text-xs font-semibold text-gray-600">AI Assistant</span>
                      </div>
                    )}
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    <span
                      className={`text-xs mt-1 block ${
                        message.role === 'user' ? 'text-blue-100' : 'text-gray-400'
                      }`}
                    >
                      {new Date(message.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              ))}
              
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-gray-200 rounded-2xl px-4 py-3">
                    <div className="flex items-center space-x-2">
                      <FaSpinner className="animate-spin text-blue-600" />
                      <span className="text-sm text-gray-600">Thinking...</span>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Suggested Questions (only show when no messages) */}
        {messages.length === 1 && messages[0].id === 'welcome' && (
          <div className="px-4 py-2 bg-white border-t border-gray-200">
            <div className="flex items-center text-xs text-gray-500 mb-2">
              <FaLightbulb className="mr-1" />
              <span>Suggested questions:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {suggestedQuestions.map((question, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestedQuestion(question)}
                  className="text-xs bg-blue-50 text-blue-700 px-3 py-1 rounded-full hover:bg-blue-100 transition-all"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="p-4 bg-white border-t border-gray-200">
          <div className="flex items-center space-x-2">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me anything..."
              disabled={loading}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
            <button
              onClick={handleSend}
              disabled={!inputMessage.trim() || loading}
              className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-full flex items-center justify-center hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <FaSpinner className="animate-spin" />
              ) : (
                <FaPaperPlane />
              )}
            </button>
          </div>
          <p className="text-xs text-gray-400 text-center mt-2">
            Press Enter to send • Shift + Enter for new line
          </p>
        </div>
      </div>
    </div>
  );
}
