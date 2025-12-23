const mongoose = require('mongoose');

const mlPredictionSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  
  // Prediction outputs
  predictedScore: { type: Number, min: 0, max: 100 }, // Predicted performance score
  riskLevel: { 
    type: String, 
    enum: ['LOW', 'MEDIUM', 'HIGH'], 
    default: 'LOW' 
  },
  failureProbability: { type: Number, min: 0, max: 1 }, // 0 to 1
  
  // Model information
  modelVersion: { type: String, default: '1.0' },
  modelType: { type: String, default: 'RandomForest' }, // LogisticRegression, RandomForest, GradientBoosting
  confidence: { type: Number, min: 0, max: 1 }, // Prediction confidence
  
  // Feature importance (top 5 factors)
  topFactors: [{
    feature: String,
    importance: Number,
    value: Number
  }],
  
  // Recommendations
  recommendations: [String],
  interventionRequired: { type: Boolean, default: false },
  interventionSuggestion: { type: String },
  
  // Metadata
  predictionDate: { type: Date, default: Date.now },
  dataSnapshot: { type: mongoose.Schema.Types.Mixed } // Store input features used
}, { timestamps: true });

// Index for quick retrieval
mlPredictionSchema.index({ studentId: 1, courseId: 1, predictionDate: -1 });

module.exports = mongoose.model('MLPrediction', mlPredictionSchema);
