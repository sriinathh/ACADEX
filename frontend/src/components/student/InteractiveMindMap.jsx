import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Icon components
const BrainIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
  </svg>
);

const ExpandIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
  </svg>
);

const CollapseIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
  </svg>
);

const ZoomInIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
  </svg>
);

const ZoomOutIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM13 10H7" />
  </svg>
);

const ResetIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

// Color palette for nodes
const nodeColors = [
  { bg: 'bg-blue-500', border: 'border-blue-600', light: 'bg-blue-50', text: 'text-blue-700' },
  { bg: 'bg-purple-500', border: 'border-purple-600', light: 'bg-purple-50', text: 'text-purple-700' },
  { bg: 'bg-green-500', border: 'border-green-600', light: 'bg-green-50', text: 'text-green-700' },
  { bg: 'bg-orange-500', border: 'border-orange-600', light: 'bg-orange-50', text: 'text-orange-700' },
  { bg: 'bg-pink-500', border: 'border-pink-600', light: 'bg-pink-50', text: 'text-pink-700' },
  { bg: 'bg-teal-500', border: 'border-teal-600', light: 'bg-teal-50', text: 'text-teal-700' },
  { bg: 'bg-indigo-500', border: 'border-indigo-600', light: 'bg-indigo-50', text: 'text-indigo-700' },
  { bg: 'bg-red-500', border: 'border-red-600', light: 'bg-red-50', text: 'text-red-700' },
];

// Mind Map Node Component
const MindMapNode = ({ node, depth = 0, colorIndex = 0, onNodeClick, expandedNodes, position }) => {
  const isExpanded = expandedNodes.has(node.id);
  const hasChildren = node.children && node.children.length > 0;
  const color = nodeColors[colorIndex % nodeColors.length];
  
  const nodeRadius = depth === 0 ? 80 : depth === 1 ? 60 : 45;
  
  return (
    <g>
      {/* Node circle */}
      <motion.g
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: depth * 0.1, type: 'spring', stiffness: 300 }}
      >
        <circle
          cx={position.x}
          cy={position.y}
          r={nodeRadius}
          className={`${depth === 0 ? 'fill-blue-600' : depth === 1 ? 'fill-purple-500' : 'fill-green-500'} cursor-pointer transition-all hover:opacity-80`}
          onClick={() => onNodeClick(node)}
          filter="url(#shadow)"
        />
        
        {/* Node text */}
        <foreignObject
          x={position.x - nodeRadius + 5}
          y={position.y - nodeRadius / 2}
          width={nodeRadius * 2 - 10}
          height={nodeRadius}
          className="pointer-events-none"
        >
          <div className="flex items-center justify-center h-full">
            <p className={`text-white text-center font-medium ${depth === 0 ? 'text-sm' : 'text-xs'} leading-tight`}>
              {node.name?.length > 20 ? node.name.substring(0, 20) + '...' : node.name}
            </p>
          </div>
        </foreignObject>
        
        {/* Expand/collapse indicator */}
        {hasChildren && (
          <g onClick={(e) => { e.stopPropagation(); onNodeClick(node, true); }}>
            <circle
              cx={position.x + nodeRadius - 10}
              cy={position.y + nodeRadius - 10}
              r={12}
              className="fill-white stroke-gray-300 cursor-pointer hover:fill-gray-100"
            />
            <text
              x={position.x + nodeRadius - 10}
              y={position.y + nodeRadius - 6}
              textAnchor="middle"
              className="text-xs fill-gray-600 pointer-events-none font-bold"
            >
              {isExpanded ? '−' : '+'}
            </text>
          </g>
        )}
      </motion.g>
    </g>
  );
};

// Main Mind Map Component
const InteractiveMindMap = ({ initialData, onNodeSelect, onGeneratePath }) => {
  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const [mindMapData, setMindMapData] = useState(null);
  const [expandedNodes, setExpandedNodes] = useState(new Set(['root']));
  const [selectedNode, setSelectedNode] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [file, setFile] = useState(null);
  const [inputType, setInputType] = useState('keyword');
  const [error, setError] = useState('');
  const [savedMindMaps, setSavedMindMaps] = useState([]);

  const token = localStorage.getItem('token');

  // Process mind map data into tree structure
  const processData = useCallback((data) => {
    if (!data) return null;
    
    // Handle different data formats
    if (data.nodes || data.topics) {
      const topics = data.topics || data.nodes;
      return {
        id: 'root',
        name: data.title || data.subject || 'Mind Map',
        description: data.description,
        children: topics.map((topic, idx) => ({
          id: `topic-${idx}`,
          name: topic.name || topic.title || topic,
          description: topic.description,
          children: (topic.subtopics || topic.children || []).map((sub, sidx) => ({
            id: `topic-${idx}-sub-${sidx}`,
            name: sub.name || sub.title || sub,
            description: sub.description,
            children: []
          }))
        }))
      };
    }
    
    return data;
  }, []);

  useEffect(() => {
    if (initialData) {
      setMindMapData(processData(initialData));
    }
    fetchSavedMindMaps();
  }, [initialData, processData]);

  // Fetch saved mind maps
  const fetchSavedMindMaps = async () => {
    try {
      const response = await axios.get(`${API_URL}/student/mindmaps`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.success) {
        setSavedMindMaps(response.data.mindMaps || []);
      }
    } catch (err) {
      console.warn('Could not fetch saved mind maps:', err);
    }
  };

  // Generate mind map via AI
  const generateMindMap = async () => {
    if (inputType === 'keyword' && !keyword.trim()) {
      setError('Please enter a topic or keyword');
      return;
    }
    if (inputType === 'pdf' && !file) {
      setError('Please select a PDF file');
      return;
    }

    setLoading(true);
    setError('');

    try {
      let response;
      
      if (inputType === 'keyword') {
        response = await axios.post(
          `${API_URL}/student/mindmap/generate`,
          { type: 'keyword', keyword: keyword.trim() },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      } else {
        const formData = new FormData();
        formData.append('type', 'pdf');
        formData.append('pdf', file);
        
        response = await axios.post(
          `${API_URL}/student/mindmap/generate`,
          formData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'multipart/form-data'
            }
          }
        );
      }

      if (response.data.success || response.data.mindMap) {
        const newMindMap = processData(response.data.mindMap || response.data);
        setMindMapData(newMindMap);
        setExpandedNodes(new Set(['root']));
        setKeyword('');
        setFile(null);
        fetchSavedMindMaps();
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate mind map');
      // Try fallback generation
      generateFallbackMindMap();
    } finally {
      setLoading(false);
    }
  };

  // Fallback mind map generator
  const generateFallbackMindMap = () => {
    const topic = keyword || 'Study Topic';
    const fallbackData = {
      id: 'root',
      name: topic,
      description: `Mind map for ${topic}`,
      children: [
        {
          id: 'topic-1',
          name: 'Fundamentals',
          children: [
            { id: 'topic-1-sub-1', name: 'Basic Concepts', children: [] },
            { id: 'topic-1-sub-2', name: 'Key Definitions', children: [] },
            { id: 'topic-1-sub-3', name: 'Core Principles', children: [] }
          ]
        },
        {
          id: 'topic-2',
          name: 'Core Topics',
          children: [
            { id: 'topic-2-sub-1', name: 'Main Theory', children: [] },
            { id: 'topic-2-sub-2', name: 'Applications', children: [] },
            { id: 'topic-2-sub-3', name: 'Examples', children: [] }
          ]
        },
        {
          id: 'topic-3',
          name: 'Advanced Concepts',
          children: [
            { id: 'topic-3-sub-1', name: 'Complex Topics', children: [] },
            { id: 'topic-3-sub-2', name: 'Special Cases', children: [] }
          ]
        },
        {
          id: 'topic-4',
          name: 'Practice & Review',
          children: [
            { id: 'topic-4-sub-1', name: 'Exercises', children: [] },
            { id: 'topic-4-sub-2', name: 'Past Papers', children: [] },
            { id: 'topic-4-sub-3', name: 'Revision Notes', children: [] }
          ]
        }
      ]
    };
    setMindMapData(fallbackData);
    setError('');
  };

  // Calculate node positions
  const calculatePositions = useCallback((node, centerX, centerY, angle, radius, depth) => {
    const positions = [];
    const isExpanded = expandedNodes.has(node.id);
    
    positions.push({
      node,
      x: centerX,
      y: centerY,
      depth
    });

    if (isExpanded && node.children && node.children.length > 0) {
      const childCount = node.children.length;
      const angleStep = Math.PI * 2 / Math.max(childCount, 1);
      const childRadius = radius * 0.7;
      
      node.children.forEach((child, index) => {
        const childAngle = angle + angleStep * index - Math.PI / 2;
        const childX = centerX + Math.cos(childAngle) * radius;
        const childY = centerY + Math.sin(childAngle) * radius;
        
        positions.push(...calculatePositions(child, childX, childY, childAngle, childRadius, depth + 1));
      });
    }

    return positions;
  }, [expandedNodes]);

  // Calculate all connections
  const calculateConnections = useCallback((node, parentPos, positions) => {
    const connections = [];
    const isExpanded = expandedNodes.has(node.id);
    
    if (isExpanded && node.children && node.children.length > 0) {
      const nodePos = positions.find(p => p.node.id === node.id);
      
      node.children.forEach(child => {
        const childPos = positions.find(p => p.node.id === child.id);
        if (nodePos && childPos) {
          connections.push({
            from: { x: nodePos.x, y: nodePos.y },
            to: { x: childPos.x, y: childPos.y },
            depth: nodePos.depth
          });
          connections.push(...calculateConnections(child, childPos, positions));
        }
      });
    }

    return connections;
  }, [expandedNodes]);

  // Handle node click
  const handleNodeClick = (node, toggleExpand = false) => {
    if (toggleExpand) {
      setExpandedNodes(prev => {
        const newSet = new Set(prev);
        if (newSet.has(node.id)) {
          newSet.delete(node.id);
        } else {
          newSet.add(node.id);
        }
        return newSet;
      });
    } else {
      setSelectedNode(node);
      if (onNodeSelect) {
        onNodeSelect(node);
      }
    }
  };

  // Mouse handlers for panning
  const handleMouseDown = (e) => {
    if (e.target === svgRef.current || e.target.tagName === 'svg') {
      setIsDragging(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Zoom handlers
  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.2, 2));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.2, 0.5));
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Get positions and connections
  const positions = mindMapData ? calculatePositions(mindMapData, 400, 300, 0, 180, 0) : [];
  const connections = mindMapData ? calculateConnections(mindMapData, null, positions) : [];

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-white">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-white/20 rounded-xl">
            <BrainIcon />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Interactive Mind Map</h2>
            <p className="text-indigo-100 text-sm">Visualize your learning topics</p>
          </div>
        </div>
      </div>

      {/* Input Section */}
      <div className="p-6 border-b border-gray-200 bg-gray-50">
        <div className="flex flex-wrap gap-4 items-end">
          {/* Input type toggle */}
          <div className="flex bg-white rounded-lg p-1 border border-gray-200">
            <button
              onClick={() => setInputType('keyword')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                inputType === 'keyword'
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              Keyword
            </button>
            <button
              onClick={() => setInputType('pdf')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                inputType === 'pdf'
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              PDF Upload
            </button>
          </div>

          {/* Input field */}
          {inputType === 'keyword' ? (
            <div className="flex-1 min-w-64">
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Enter topic (e.g., Data Structures, Operating Systems)"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                onKeyPress={(e) => e.key === 'Enter' && generateMindMap()}
              />
            </div>
          ) : (
            <div className="flex-1 min-w-64">
              <input
                type="file"
                accept=".pdf"
                onChange={(e) => setFile(e.target.files[0])}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
              />
            </div>
          )}

          <button
            onClick={generateMindMap}
            disabled={loading}
            className="px-6 py-2.5 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <BrainIcon />
                Generate Mind Map
              </>
            )}
          </button>
        </div>

        {error && (
          <p className="mt-3 text-red-600 text-sm">{error}</p>
        )}
      </div>

      {/* Mind Map Canvas */}
      <div 
        ref={containerRef}
        className="relative bg-gradient-to-br from-gray-50 to-white"
        style={{ height: '500px' }}
      >
        {/* Zoom Controls */}
        <div className="absolute top-4 right-4 z-10 flex flex-col gap-2 bg-white rounded-lg shadow-lg p-2">
          <button
            onClick={handleZoomIn}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            title="Zoom In"
          >
            <ZoomInIcon />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            title="Zoom Out"
          >
            <ZoomOutIcon />
          </button>
          <div className="border-t border-gray-200 my-1" />
          <button
            onClick={handleReset}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            title="Reset View"
          >
            <ResetIcon />
          </button>
        </div>

        {/* Expand All / Collapse All */}
        <div className="absolute top-4 left-4 z-10 flex gap-2">
          <button
            onClick={() => {
              if (mindMapData) {
                const getAllIds = (node) => {
                  const ids = [node.id];
                  if (node.children) {
                    node.children.forEach(child => ids.push(...getAllIds(child)));
                  }
                  return ids;
                };
                setExpandedNodes(new Set(getAllIds(mindMapData)));
              }
            }}
            className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-1 shadow-sm"
          >
            <ExpandIcon /> Expand All
          </button>
          <button
            onClick={() => setExpandedNodes(new Set(['root']))}
            className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-1 shadow-sm"
          >
            <CollapseIcon /> Collapse
          </button>
        </div>

        {mindMapData ? (
          <svg
            ref={svgRef}
            width="100%"
            height="100%"
            viewBox="0 0 800 600"
            className="cursor-move"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <defs>
              <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.2" />
              </filter>
            </defs>
            
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* Connections */}
              {connections.map((conn, idx) => (
                <motion.path
                  key={idx}
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ delay: 0.2, duration: 0.5 }}
                  d={`M ${conn.from.x} ${conn.from.y} Q ${(conn.from.x + conn.to.x) / 2} ${conn.from.y} ${conn.to.x} ${conn.to.y}`}
                  fill="none"
                  stroke={conn.depth === 0 ? '#6366f1' : conn.depth === 1 ? '#a855f7' : '#22c55e'}
                  strokeWidth={3 - conn.depth * 0.5}
                  strokeLinecap="round"
                  className="opacity-60"
                />
              ))}
              
              {/* Nodes */}
              {positions.map((pos, idx) => (
                <MindMapNode
                  key={pos.node.id}
                  node={pos.node}
                  depth={pos.depth}
                  colorIndex={idx}
                  onNodeClick={handleNodeClick}
                  expandedNodes={expandedNodes}
                  position={{ x: pos.x, y: pos.y }}
                />
              ))}
            </g>
          </svg>
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="w-24 h-24 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <BrainIcon className="w-12 h-12 text-indigo-500" />
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">No Mind Map Generated</h3>
              <p className="text-gray-600 mb-6">Enter a topic or upload a PDF to create your mind map</p>
              <div className="flex flex-wrap justify-center gap-2">
                {['Data Structures', 'Operating Systems', 'DBMS', 'Computer Networks'].map((topic) => (
                  <button
                    key={topic}
                    onClick={() => {
                      setInputType('keyword');
                      setKeyword(topic);
                    }}
                    className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-full text-sm font-medium hover:bg-indigo-100 transition-colors"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Selected Node Panel */}
      <AnimatePresence>
        {selectedNode && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="border-t border-gray-200 p-6 bg-gradient-to-r from-indigo-50 to-purple-50"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">{selectedNode.name}</h3>
                {selectedNode.description && (
                  <p className="text-gray-600 mt-1">{selectedNode.description}</p>
                )}
                {selectedNode.children && selectedNode.children.length > 0 && (
                  <p className="text-sm text-gray-500 mt-2">
                    {selectedNode.children.length} subtopic{selectedNode.children.length > 1 ? 's' : ''}
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    if (onGeneratePath) {
                      onGeneratePath(selectedNode.name);
                    }
                  }}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors text-sm"
                >
                  Generate Learning Path
                </button>
                <button
                  onClick={() => setSelectedNode(null)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors text-sm"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Saved Mind Maps */}
      {savedMindMaps.length > 0 && (
        <div className="border-t border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Your Saved Mind Maps</h3>
          <div className="flex flex-wrap gap-2">
            {savedMindMaps.slice(0, 5).map((mm, idx) => (
              <button
                key={mm._id || idx}
                onClick={() => setMindMapData(processData(mm.data || mm))}
                className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200 transition-colors"
              >
                {mm.title || mm.subject || `Mind Map ${idx + 1}`}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default InteractiveMindMap;
