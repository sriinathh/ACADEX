import React, { useState } from 'react';
import { FaUpload, FaKeyboard, FaRocket, FaSpinner, FaTimes } from 'react-icons/fa';
import { generateLearningPath } from '../../api/studentApi';

export default function AILearningEntry({ onPathGenerated }) {
  const [mode, setMode] = useState('keyword'); // 'pdf' or 'keyword'
  const [keyword, setKeyword] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (selectedFile.type !== 'application/pdf') {
        setError('Please upload a PDF file');
        return;
      }
      if (selectedFile.size > 10 * 1024 * 1024) {
        setError('File size must be less than 10MB');
        return;
      }
      setFile(selectedFile);
      setError(null);
    }
  };

  const generateFallbackPath = (topicKeyword) => {
    // Fallback learning path generator
    const learningPaths = {
      'data structures': {
        title: 'Data Structures Mastery Path',
        description: 'Master fundamental and advanced data structures',
        steps: [
          {
            id: 'ds-1',
            name: 'Arrays & Strings',
            title: 'Arrays & Strings',
            difficulty: 'beginner',
            duration: '2 hours',
            description: 'Learn about basic array operations and string manipulation',
            topics: ['Array Basics', 'String Operations', 'Two Pointers'],
            examWeighted: true,
            completed: false,
            resources: ['Video: Array Fundamentals', 'Practice: Array Problems']
          },
          {
            id: 'ds-2',
            name: 'Linked Lists',
            title: 'Linked Lists',
            difficulty: 'beginner',
            duration: '3 hours',
            description: 'Understand singly and doubly linked lists',
            topics: ['Singly Linked List', 'Doubly Linked List', 'Circular Lists'],
            examWeighted: true,
            completed: false,
            resources: ['Video: Linked List Basics', 'Practice: List Operations']
          },
          {
            id: 'ds-3',
            name: 'Stacks & Queues',
            title: 'Stacks & Queues',
            difficulty: 'intermediate',
            duration: '2.5 hours',
            description: 'Master LIFO and FIFO data structures',
            topics: ['Stack Operations', 'Queue Operations', 'Applications'],
            examWeighted: true,
            completed: false,
            resources: ['Video: Stack & Queue', 'Practice: Stack/Queue Problems']
          },
          {
            id: 'ds-4',
            name: 'Trees',
            title: 'Trees',
            difficulty: 'intermediate',
            duration: '4 hours',
            description: 'Learn binary trees, BST, and tree traversals',
            topics: ['Binary Trees', 'BST', 'Tree Traversals', 'AVL Trees'],
            examWeighted: true,
            completed: false,
            resources: ['Video: Tree Structures', 'Practice: Tree Problems']
          },
          {
            id: 'ds-5',
            name: 'Graphs',
            title: 'Graphs',
            difficulty: 'advanced',
            duration: '5 hours',
            description: 'Explore graph representations and algorithms',
            topics: ['Graph Representation', 'BFS', 'DFS', 'Shortest Path'],
            examWeighted: true,
            completed: false,
            resources: ['Video: Graph Theory', 'Practice: Graph Algorithms']
          },
          {
            id: 'ds-6',
            name: 'Hash Tables',
            title: 'Hash Tables',
            difficulty: 'advanced',
            duration: '3 hours',
            description: 'Master hashing and hash table implementations',
            topics: ['Hash Functions', 'Collision Resolution', 'Hash Maps'],
            examWeighted: false,
            completed: false,
            resources: ['Video: Hashing Techniques', 'Practice: Hash Problems']
          }
        ]
      },
      'algorithms': {
        title: 'Algorithm Design & Analysis',
        description: 'Learn essential algorithms and problem-solving techniques',
        steps: [
          {
            id: 'algo-1',
            name: 'Algorithm Basics',
            title: 'Algorithm Basics',
            difficulty: 'beginner',
            duration: '2 hours',
            description: 'Introduction to algorithmic thinking',
            topics: ['Time Complexity', 'Space Complexity', 'Big O Notation'],
            examWeighted: true,
            completed: false
          },
          {
            id: 'algo-2',
            name: 'Sorting Algorithms',
            title: 'Sorting Algorithms',
            difficulty: 'intermediate',
            duration: '3 hours',
            description: 'Master various sorting techniques',
            topics: ['Bubble Sort', 'QuickSort', 'MergeSort', 'HeapSort'],
            examWeighted: true,
            completed: false
          },
          {
            id: 'algo-3',
            name: 'Searching Algorithms',
            title: 'Searching Algorithms',
            difficulty: 'intermediate',
            duration: '2 hours',
            description: 'Learn efficient searching methods',
            topics: ['Linear Search', 'Binary Search', 'Search Optimization'],
            examWeighted: true,
            completed: false
          },
          {
            id: 'algo-4',
            name: 'Dynamic Programming',
            title: 'Dynamic Programming',
            difficulty: 'advanced',
            duration: '5 hours',
            description: 'Solve complex problems with DP',
            topics: ['Memoization', 'Tabulation', 'Classic DP Problems'],
            examWeighted: true,
            completed: false
          }
        ]
      },
      'react': {
        title: 'React Development Mastery',
        description: 'Build modern web applications with React',
        steps: [
          {
            id: 'react-1',
            name: 'React Fundamentals',
            title: 'React Fundamentals',
            difficulty: 'beginner',
            duration: '3 hours',
            description: 'Learn React basics and JSX',
            topics: ['Components', 'JSX', 'Props', 'State'],
            examWeighted: true,
            completed: false
          },
          {
            id: 'react-2',
            name: 'Hooks & State Management',
            title: 'Hooks & State Management',
            difficulty: 'intermediate',
            duration: '4 hours',
            description: 'Master React Hooks',
            topics: ['useState', 'useEffect', 'useContext', 'Custom Hooks'],
            examWeighted: true,
            completed: false
          },
          {
            id: 'react-3',
            name: 'Advanced Patterns',
            title: 'Advanced Patterns',
            difficulty: 'advanced',
            duration: '4 hours',
            description: 'Learn advanced React patterns',
            topics: ['HOCs', 'Render Props', 'Performance', 'Code Splitting'],
            examWeighted: false,
            completed: false
          }
        ]
      },
      'machine learning': {
        title: 'Machine Learning Foundations',
        description: 'Learn ML algorithms and applications',
        steps: [
          {
            id: 'ml-1',
            name: 'ML Basics',
            title: 'ML Basics',
            difficulty: 'beginner',
            duration: '3 hours',
            description: 'Introduction to Machine Learning',
            topics: ['Supervised Learning', 'Unsupervised Learning', 'Model Training'],
            examWeighted: true,
            completed: false
          },
          {
            id: 'ml-2',
            name: 'Regression & Classification',
            title: 'Regression & Classification',
            difficulty: 'intermediate',
            duration: '4 hours',
            description: 'Learn core ML algorithms',
            topics: ['Linear Regression', 'Logistic Regression', 'Decision Trees'],
            examWeighted: true,
            completed: false
          },
          {
            id: 'ml-3',
            name: 'Neural Networks',
            title: 'Neural Networks',
            difficulty: 'advanced',
            duration: '6 hours',
            description: 'Deep learning fundamentals',
            topics: ['Perceptrons', 'Backpropagation', 'CNNs', 'RNNs'],
            examWeighted: true,
            completed: false
          }
        ]
      },
      'database': {
        title: 'Database Systems',
        description: 'Master database design and SQL',
        steps: [
          {
            id: 'db-1',
            name: 'SQL Fundamentals',
            title: 'SQL Fundamentals',
            difficulty: 'beginner',
            duration: '2 hours',
            description: 'Learn SQL basics',
            topics: ['SELECT', 'JOIN', 'WHERE', 'GROUP BY'],
            examWeighted: true,
            completed: false
          },
          {
            id: 'db-2',
            name: 'Database Design',
            title: 'Database Design',
            difficulty: 'intermediate',
            duration: '3 hours',
            description: 'Design efficient databases',
            topics: ['Normalization', 'ERD', 'Indexing', 'Keys'],
            examWeighted: true,
            completed: false
          },
          {
            id: 'db-3',
            name: 'Advanced SQL',
            title: 'Advanced SQL',
            difficulty: 'advanced',
            duration: '4 hours',
            description: 'Master complex queries',
            topics: ['Subqueries', 'Transactions', 'Stored Procedures', 'Optimization'],
            examWeighted: false,
            completed: false
          }
        ]
      },
      'python': {
        title: 'Python Programming',
        description: 'Learn Python from basics to advanced',
        steps: [
          {
            id: 'py-1',
            name: 'Python Basics',
            title: 'Python Basics',
            difficulty: 'beginner',
            duration: '2 hours',
            description: 'Python fundamentals',
            topics: ['Variables', 'Data Types', 'Control Flow', 'Functions'],
            examWeighted: true,
            completed: false
          },
          {
            id: 'py-2',
            name: 'OOP in Python',
            title: 'OOP in Python',
            difficulty: 'intermediate',
            duration: '3 hours',
            description: 'Object-oriented programming',
            topics: ['Classes', 'Inheritance', 'Polymorphism', 'Decorators'],
            examWeighted: true,
            completed: false
          },
          {
            id: 'py-3',
            name: 'Advanced Python',
            title: 'Advanced Python',
            difficulty: 'advanced',
            duration: '4 hours',
            description: 'Advanced Python concepts',
            topics: ['Generators', 'Context Managers', 'Async/Await', 'Metaclasses'],
            examWeighted: false,
            completed: false
          }
        ]
      },
      'default': {
        title: `${topicKeyword} Learning Path`,
        description: `Comprehensive learning path for ${topicKeyword}`,
        steps: [
          {
            id: 'gen-1',
            name: 'Introduction',
            title: 'Introduction',
            difficulty: 'beginner',
            duration: '2 hours',
            description: `Introduction to ${topicKeyword}`,
            topics: ['Fundamentals', 'Core Concepts', 'Basic Terminology'],
            examWeighted: true,
            completed: false
          },
          {
            id: 'gen-2',
            name: 'Intermediate Concepts',
            title: 'Intermediate Concepts',
            difficulty: 'intermediate',
            duration: '3 hours',
            description: `Dive deeper into ${topicKeyword}`,
            topics: ['Advanced Topics', 'Best Practices', 'Common Patterns'],
            examWeighted: true,
            completed: false
          },
          {
            id: 'gen-3',
            name: 'Advanced Topics',
            title: 'Advanced Topics',
            difficulty: 'advanced',
            duration: '4 hours',
            description: `Master advanced ${topicKeyword}`,
            topics: ['Expert Level', 'Real-world Applications', 'Problem Solving'],
            examWeighted: false,
            completed: false
          }
        ]
      }
    };

    const lowerKeyword = topicKeyword.toLowerCase();
    
    // Find matching learning path
    for (const [key, path] of Object.entries(learningPaths)) {
      if (lowerKeyword.includes(key) || key.includes(lowerKeyword)) {
        return path;
      }
    }
    
    return learningPaths.default;
  };

  const handleGenerate = async () => {
    setError(null);

    if (mode === 'keyword' && !keyword.trim()) {
      setError('Please enter a keyword or topic');
      return;
    }

    if (mode === 'pdf' && !file) {
      setError('Please upload a PDF file');
      return;
    }

    setLoading(true);

    try {
      // Try backend API first
      const payload = {
        type: mode,
        ...(mode === 'keyword' ? { keyword: keyword.trim() } : { file }),
      };

      const response = await generateLearningPath(payload);
      
      if (onPathGenerated) {
        onPathGenerated(response);
      }
    } catch (err) {
      console.error('Backend API failed, using fallback:', err);
      
      // Use fallback learning path generator
      const topicKeyword = mode === 'keyword' ? keyword.trim() : 'General Topic';
      const fallbackPath = generateFallbackPath(topicKeyword);
      
      // Simulate API delay for better UX
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      if (onPathGenerated) {
        onPathGenerated(fallbackPath);
      }
    } finally {
      setLoading(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    setError(null);
  };

  return (
    <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-6 shadow-sm border border-blue-100">
      <div className="flex items-center space-x-3 mb-4">
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
          <FaRocket className="text-white text-lg" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-800">AI Learning Path Generator</h3>
          <p className="text-sm text-gray-600">Upload syllabus PDF or enter a keyword to get started</p>
        </div>
      </div>

      {/* Mode Selection */}
      <div className="flex space-x-3 mb-4">
        <button
          className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
            mode === 'keyword'
              ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md'
              : 'bg-white text-gray-600 border border-gray-200 hover:border-blue-300'
          }`}
          onClick={() => setMode('keyword')}
        >
          <FaKeyboard className="inline mr-2" />
          Keyword
        </button>
        <button
          className={`flex-1 py-2 px-4 rounded-lg font-medium transition-all ${
            mode === 'pdf'
              ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md'
              : 'bg-white text-gray-600 border border-gray-200 hover:border-blue-300'
          }`}
          onClick={() => setMode('pdf')}
        >
          <FaUpload className="inline mr-2" />
          PDF Upload
        </button>
      </div>

      {/* Input Area */}
      {mode === 'keyword' ? (
        <div className="mb-4">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="e.g., Data Structures, Machine Learning, React..."
            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all"
            disabled={loading}
          />
        </div>
      ) : (
        <div className="mb-4">
          {!file ? (
            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-400 transition-all bg-white">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <FaUpload className="text-3xl text-gray-400 mb-2" />
                <p className="text-sm text-gray-600">
                  <span className="font-semibold">Click to upload</span> or drag and drop
                </p>
                <p className="text-xs text-gray-500">PDF file (Max 10MB)</p>
              </div>
              <input
                type="file"
                className="hidden"
                accept=".pdf"
                onChange={handleFileChange}
                disabled={loading}
              />
            </label>
          ) : (
            <div className="flex items-center justify-between bg-white p-4 rounded-lg border border-gray-300">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                  <span className="text-red-600 font-bold text-xs">PDF</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">{file.name}</p>
                  <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(2)} KB</p>
                </div>
              </div>
              <button
                onClick={clearFile}
                className="text-gray-400 hover:text-red-500 transition-colors"
                disabled={loading}
              >
                <FaTimes />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Generate Button */}
      <button
        onClick={handleGenerate}
        disabled={loading || (mode === 'keyword' && !keyword.trim()) || (mode === 'pdf' && !file)}
        className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 px-4 rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
      >
        {loading ? (
          <>
            <FaSpinner className="animate-spin" />
            <span>Generating AI Learning Path...</span>
          </>
        ) : (
          <>
            <FaRocket />
            <span>Generate Learning Path</span>
          </>
        )}
      </button>

      <p className="text-xs text-gray-500 text-center mt-3">
        AI will analyze and create a personalized learning roadmap for you
      </p>
    </div>
  );
}
