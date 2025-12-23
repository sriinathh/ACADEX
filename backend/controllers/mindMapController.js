const axios = require('axios');
const fs = require('fs');
const MindMap = require('../models/MindMap');

const MISTRAL_API_KEY = process.env.MISTRAL_API_KEY;
const MISTRAL_API_URL = 'https://api.mistral.ai/v1/chat/completions';

// Generate Mind Map using Mistral AI
const generateWithMistral = async (topic, context = '') => {
  const systemPrompt = `You are an AI that generates mind maps for educational topics. 
Generate a structured mind map with topics and subtopics.

Return ONLY valid JSON in this exact format (no markdown, no explanation):
{
  "title": "Mind Map Title",
  "subject": "Subject Name",
  "description": "Brief description",
  "topics": [
    {
      "id": "topic-1",
      "name": "Main Topic 1",
      "description": "Description of this topic",
      "subtopics": [
        { "id": "topic-1-sub-1", "name": "Subtopic 1", "description": "..." },
        { "id": "topic-1-sub-2", "name": "Subtopic 2", "description": "..." }
      ]
    },
    {
      "id": "topic-2", 
      "name": "Main Topic 2",
      "description": "Description of this topic",
      "subtopics": [...]
    }
  ]
}

Create 4-6 main topics with 2-4 subtopics each. Make it educational and comprehensive.`;

  const userPrompt = context
    ? `Create a mind map for: ${topic}\n\nContext from syllabus:\n${context}`
    : `Create a comprehensive mind map for: ${topic}`;

  try {
    const response = await axios.post(
      MISTRAL_API_URL,
      {
        model: 'mistral-small-latest',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.7,
        max_tokens: 2000,
        response_format: { type: 'json_object' }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${MISTRAL_API_KEY}`
        },
        timeout: 60000
      }
    );

    const content = response.data?.choices?.[0]?.message?.content;
    if (!content) throw new Error('No response from Mistral');

    return {
      ...JSON.parse(content),
      generatedBy: 'mistral'
    };
  } catch (error) {
    console.error('Mistral API error:', error.response?.data || error.message);
    throw error;
  }
};

// Fallback mind map generator
const generateFallbackMindMap = (topic) => {
  const templates = {
    'data structures': {
      title: 'Data Structures Mind Map',
      subject: 'Data Structures',
      topics: [
        { id: 'topic-1', name: 'Arrays', subtopics: [
          { id: 't1-s1', name: '1D Arrays' }, { id: 't1-s2', name: '2D Arrays' }, { id: 't1-s3', name: 'Dynamic Arrays' }
        ]},
        { id: 'topic-2', name: 'Linked Lists', subtopics: [
          { id: 't2-s1', name: 'Singly Linked' }, { id: 't2-s2', name: 'Doubly Linked' }, { id: 't2-s3', name: 'Circular' }
        ]},
        { id: 'topic-3', name: 'Trees', subtopics: [
          { id: 't3-s1', name: 'Binary Trees' }, { id: 't3-s2', name: 'BST' }, { id: 't3-s3', name: 'AVL Trees' }
        ]},
        { id: 'topic-4', name: 'Graphs', subtopics: [
          { id: 't4-s1', name: 'BFS' }, { id: 't4-s2', name: 'DFS' }, { id: 't4-s3', name: 'Shortest Path' }
        ]}
      ]
    },
    'default': {
      title: `${topic} Mind Map`,
      subject: topic,
      topics: [
        { id: 'topic-1', name: 'Fundamentals', subtopics: [
          { id: 't1-s1', name: 'Basic Concepts' }, { id: 't1-s2', name: 'Key Definitions' }
        ]},
        { id: 'topic-2', name: 'Core Concepts', subtopics: [
          { id: 't2-s1', name: 'Main Theory' }, { id: 't2-s2', name: 'Applications' }
        ]},
        { id: 'topic-3', name: 'Advanced Topics', subtopics: [
          { id: 't3-s1', name: 'Complex Areas' }, { id: 't3-s2', name: 'Special Cases' }
        ]},
        { id: 'topic-4', name: 'Practice', subtopics: [
          { id: 't4-s1', name: 'Exercises' }, { id: 't4-s2', name: 'Examples' }
        ]}
      ]
    }
  };

  const key = Object.keys(templates).find(k => topic.toLowerCase().includes(k)) || 'default';
  return { ...templates[key], generatedBy: 'fallback' };
};

// Extract text from PDF
const extractTextFromPDF = async (filePath) => {
  try {
    const pdfParse = require('pdf-parse');
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text.substring(0, 3000);
  } catch (error) {
    console.error('PDF extraction error:', error);
    return '';
  }
};

// POST /api/student/mindmap/generate
exports.generateMindMap = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { type, keyword } = req.body;
    const file = req.file;

    if (!type || (type === 'keyword' && !keyword) || (type === 'pdf' && !file)) {
      return res.status(400).json({ error: 'Invalid input' });
    }

    let topic = keyword;
    let context = '';
    let sourceFileName = null;

    if (type === 'pdf' && file) {
      sourceFileName = file.originalname;
      context = await extractTextFromPDF(file.path);
      topic = context.split('\n').slice(0, 3).join(' ').substring(0, 100) || 'Syllabus';
      
      try { fs.unlinkSync(file.path); } catch (e) {}
    }

    let mindMapData;

    if (MISTRAL_API_KEY) {
      try {
        mindMapData = await generateWithMistral(topic, context);
      } catch (error) {
        mindMapData = generateFallbackMindMap(topic);
      }
    } else {
      mindMapData = generateFallbackMindMap(topic);
    }

    // Save to database
    const mindMap = new MindMap({
      student: studentId,
      title: mindMapData.title || `${topic} Mind Map`,
      subject: mindMapData.subject || topic,
      description: mindMapData.description,
      sourceType: type,
      sourceKeyword: keyword,
      sourceFileName,
      topics: mindMapData.topics,
      data: mindMapData,
      generatedBy: mindMapData.generatedBy
    });

    await mindMap.save();

    res.json({
      success: true,
      mindMap: mindMap.toObject()
    });

  } catch (error) {
    console.error('Generate mind map error:', error);
    res.status(500).json({ error: error.message });
  }
};

// GET /api/student/mindmaps
exports.getMindMaps = async (req, res) => {
  try {
    const studentId = req.user.id;
    const mindMaps = await MindMap.getStudentMindMaps(studentId);

    res.json({
      success: true,
      mindMaps
    });
  } catch (error) {
    console.error('Get mind maps error:', error);
    res.status(500).json({ error: error.message });
  }
};

// GET /api/student/mindmap/:id
exports.getMindMapById = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { id } = req.params;

    const mindMap = await MindMap.findOne({ _id: id, student: studentId });
    
    if (!mindMap) {
      return res.status(404).json({ error: 'Mind map not found' });
    }

    mindMap.lastAccessedAt = new Date();
    await mindMap.save();

    res.json({
      success: true,
      mindMap
    });
  } catch (error) {
    console.error('Get mind map by ID error:', error);
    res.status(500).json({ error: error.message });
  }
};

// DELETE /api/student/mindmap/:id
exports.deleteMindMap = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { id } = req.params;

    await MindMap.findOneAndUpdate(
      { _id: id, student: studentId },
      { status: 'archived' }
    );

    res.json({ success: true, message: 'Mind map archived' });
  } catch (error) {
    console.error('Delete mind map error:', error);
    res.status(500).json({ error: error.message });
  }
};

// POST /api/student/ai-insights
exports.generateAIInsights = async (req, res) => {
  try {
    const { analytics } = req.body;
    
    if (!MISTRAL_API_KEY) {
      return res.json({
        success: true,
        insights: {
          summary: 'Continue your current study pace. Focus on weak areas.',
          strengths: ['Basic Concepts', 'Regular Attendance'],
          weaknesses: ['Advanced Topics', 'Time Management'],
          recommendations: ['Practice more problems', 'Review weak topics'],
          studyTips: ['Use active recall', 'Take regular breaks']
        }
      });
    }

    const prompt = `Analyze this student's academic data and provide insights:
${JSON.stringify(analytics)}

Return JSON with: summary, strengths (array), weaknesses (array), recommendations (array), studyTips (array)`;

    const response = await axios.post(
      MISTRAL_API_URL,
      {
        model: 'mistral-small-latest',
        messages: [
          { role: 'system', content: 'You are an academic advisor AI. Provide helpful, encouraging insights.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 1000,
        response_format: { type: 'json_object' }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${MISTRAL_API_KEY}`
        }
      }
    );

    const insights = JSON.parse(response.data.choices[0].message.content);

    res.json({ success: true, insights });

  } catch (error) {
    console.error('AI insights error:', error);
    res.json({
      success: true,
      insights: {
        summary: 'You are making good progress. Keep up the consistent effort!',
        strengths: ['Consistent Study Habits', 'Good Quiz Performance'],
        weaknesses: ['Time Management', 'Complex Problem Solving'],
        recommendations: ['Focus on weak areas', 'Practice daily', 'Take mock tests'],
        studyTips: ['Break complex topics into smaller parts', 'Use spaced repetition']
      }
    });
  }
};

module.exports = exports;
