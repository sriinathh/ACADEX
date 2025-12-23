const axios = require('axios');
const fs = require('fs');
const path = require('path');
const LearningPath = require('../models/LearningPath');

const MISTRAL_API_KEY = process.env.MISTRAL_API_KEY;
const MISTRAL_API_URL = 'https://api.mistral.ai/v1/chat/completions';

// Generate Learning Path using Mistral AI
const generateWithMistral = async (topic, context = '') => {
  const systemPrompt = `You are an AI educational curriculum designer. Generate a detailed learning path for the given topic.

Return ONLY valid JSON in this exact format (no markdown, no explanation):
{
  "title": "Learning Path Title",
  "description": "Brief description of the learning path",
  "totalEstimatedTime": "X hours",
  "steps": [
    {
      "id": "step-1",
      "name": "Topic Name",
      "title": "Topic Title",
      "description": "What student will learn",
      "level": "beginner|intermediate|advanced",
      "estimatedTime": "X hours",
      "sequenceOrder": 1,
      "topics": ["subtopic1", "subtopic2"],
      "resources": ["Suggested resource 1", "Suggested resource 2"],
      "examWeighted": true
    }
  ]
}

Create 5-8 logical steps progressing from beginner to advanced. Be specific and educational.`;

  const userPrompt = context 
    ? `Create a learning path for: ${topic}\n\nAdditional context from syllabus:\n${context}`
    : `Create a comprehensive learning path for: ${topic}`;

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

    // Parse JSON response
    const parsed = JSON.parse(content);
    return {
      ...parsed,
      generatedBy: 'mistral'
    };
  } catch (error) {
    console.error('Mistral API error:', error.response?.data || error.message);
    throw error;
  }
};

// Fallback learning path generator
const generateFallbackPath = (topic) => {
  const topicLower = topic.toLowerCase();
  
  const templates = {
    'programming': ['Syntax Basics', 'Control Flow', 'Functions', 'Data Structures', 'OOP', 'Advanced Patterns'],
    'database': ['SQL Basics', 'Table Design', 'Queries', 'Joins', 'Indexing', 'Optimization'],
    'web': ['HTML/CSS', 'JavaScript Basics', 'DOM Manipulation', 'APIs', 'Frameworks', 'Deployment'],
    'data': ['Statistics', 'Data Cleaning', 'Visualization', 'Analysis', 'Machine Learning', 'Projects'],
    'default': ['Fundamentals', 'Core Concepts', 'Intermediate Topics', 'Advanced Concepts', 'Practical Applications', 'Mastery']
  };

  let steps = templates.default;
  for (const [key, value] of Object.entries(templates)) {
    if (topicLower.includes(key)) {
      steps = value;
      break;
    }
  }

  return {
    title: `${topic} Learning Path`,
    description: `Comprehensive learning journey for mastering ${topic}`,
    totalEstimatedTime: `${steps.length * 2} hours`,
    generatedBy: 'fallback',
    steps: steps.map((name, index) => ({
      id: `step-${index + 1}`,
      name,
      title: name,
      description: `Learn about ${name} in ${topic}`,
      level: index < 2 ? 'beginner' : index < 4 ? 'intermediate' : 'advanced',
      estimatedTime: '2 hours',
      sequenceOrder: index + 1,
      topics: [`${name} basics`, `${name} practice`],
      resources: [`${name} tutorial`, `${name} exercises`],
      examWeighted: index < 4,
      status: 'pending',
      progress: 0
    }))
  };
};

// Extract text from PDF (simple extraction)
const extractTextFromPDF = async (filePath) => {
  try {
    const pdfParse = require('pdf-parse');
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text.substring(0, 3000); // Limit context length
  } catch (error) {
    console.error('PDF extraction error:', error);
    return '';
  }
};

// POST /api/student/learning/generate
exports.generateLearningPath = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { type, keyword } = req.body;
    const file = req.file;

    if (!type || (type === 'keyword' && !keyword) || (type === 'pdf' && !file)) {
      return res.status(400).json({ error: 'Invalid input. Provide keyword or PDF file.' });
    }

    let topic = keyword;
    let context = '';
    let sourceFileName = null;

    // Handle PDF upload
    if (type === 'pdf' && file) {
      sourceFileName = file.originalname;
      context = await extractTextFromPDF(file.path);
      topic = context.split('\n').slice(0, 5).join(' ').substring(0, 200) || 'Syllabus Topics';
      
      // Clean up uploaded file
      try {
        fs.unlinkSync(file.path);
      } catch (e) {
        console.warn('Could not delete temp file:', e.message);
      }
    }

    let pathData;

    // Try Mistral AI first
    if (MISTRAL_API_KEY) {
      try {
        pathData = await generateWithMistral(topic, context);
      } catch (error) {
        console.warn('Mistral failed, using fallback:', error.message);
        pathData = generateFallbackPath(topic);
      }
    } else {
      pathData = generateFallbackPath(topic);
    }

    // Add metadata
    pathData.sourceType = type;
    pathData.sourceKeyword = keyword;
    pathData.sourceFileName = sourceFileName;

    // Ensure steps have proper structure
    if (pathData.steps) {
      pathData.steps = pathData.steps.map((step, index) => ({
        ...step,
        id: step.id || `step-${index + 1}`,
        sequenceOrder: step.sequenceOrder || index + 1,
        status: 'pending',
        progress: 0
      }));
    }

    // Save to database
    const { path: savedPath, isNew } = await LearningPath.getOrCreatePath(studentId, pathData);

    res.json({
      success: true,
      isNew,
      learningPath: savedPath
    });

  } catch (error) {
    console.error('Generate learning path error:', error);
    res.status(500).json({ error: error.message });
  }
};

// GET /api/student/learning/path
exports.getLearningPath = async (req, res) => {
  try {
    const studentId = req.user.id;
    
    const paths = await LearningPath.getActivePathsForStudent(studentId);
    
    res.json({
      success: true,
      learningPaths: paths,
      count: paths.length
    });
  } catch (error) {
    console.error('Get learning path error:', error);
    res.status(500).json({ error: error.message });
  }
};

// GET /api/student/learning/path/:id
exports.getLearningPathById = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { id } = req.params;

    const path = await LearningPath.findOne({ _id: id, student: studentId });
    
    if (!path) {
      return res.status(404).json({ error: 'Learning path not found' });
    }

    // Update last accessed
    path.lastAccessedAt = new Date();
    await path.save();

    res.json({
      success: true,
      learningPath: path
    });
  } catch (error) {
    console.error('Get learning path by ID error:', error);
    res.status(500).json({ error: error.message });
  }
};

// PUT /api/student/learning/progress
exports.updateLearningProgress = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { pathId, stepId, progress, status } = req.body;

    if (!pathId || !stepId || progress === undefined) {
      return res.status(400).json({ error: 'pathId, stepId, and progress are required' });
    }

    const path = await LearningPath.findOne({ _id: pathId, student: studentId });
    
    if (!path) {
      return res.status(404).json({ error: 'Learning path not found' });
    }

    const updatedStep = path.updateStepProgress(stepId, progress, status);
    
    if (!updatedStep) {
      return res.status(404).json({ error: 'Step not found in learning path' });
    }

    await path.save();

    res.json({
      success: true,
      step: updatedStep,
      overallProgress: path.overallProgress,
      pathStatus: path.status
    });
  } catch (error) {
    console.error('Update learning progress error:', error);
    res.status(500).json({ error: error.message });
  }
};

// DELETE /api/student/learning/path/:id
exports.deleteLearningPath = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { id } = req.params;

    const path = await LearningPath.findOneAndUpdate(
      { _id: id, student: studentId },
      { status: 'archived' },
      { new: true }
    );

    if (!path) {
      return res.status(404).json({ error: 'Learning path not found' });
    }

    res.json({
      success: true,
      message: 'Learning path archived'
    });
  } catch (error) {
    console.error('Delete learning path error:', error);
    res.status(500).json({ error: error.message });
  }
};

// GET /api/student/learning/stats
exports.getLearningStats = async (req, res) => {
  try {
    const studentId = req.user.id;

    const stats = await LearningPath.aggregate([
      { $match: { student: require('mongoose').Types.ObjectId(studentId) } },
      {
        $group: {
          _id: null,
          totalPaths: { $sum: 1 },
          completedPaths: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          activePaths: {
            $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
          },
          avgProgress: { $avg: '$overallProgress' },
          totalSteps: { $sum: { $size: '$steps' } }
        }
      }
    ]);

    res.json({
      success: true,
      stats: stats[0] || {
        totalPaths: 0,
        completedPaths: 0,
        activePaths: 0,
        avgProgress: 0,
        totalSteps: 0
      }
    });
  } catch (error) {
    console.error('Get learning stats error:', error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = exports;
