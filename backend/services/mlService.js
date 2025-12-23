const axios = require('axios');
const StudentPerformance = require('../models/StudentPerformance');
const MLPrediction = require('../models/MLPrediction');
const AnalyticsSnapshot = require('../models/AnalyticsSnapshot');
const EngagementScore = require('../models/EngagementScore');
const Course = require('../models/Course');
const User = require('../models/User');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Attendance = require('../models/Attendance');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

/**
 * ML Service Integration Layer
 * Communicates with FastAPI ML service and stores predictions in MongoDB
 */

class MLService {
  /**
   * Check if ML service is available
   */
  async healthCheck() {
    try {
      const response = await axios.get(`${ML_SERVICE_URL}/ml/health`, { timeout: 5000 });
      return response.data;
    } catch (error) {
      console.error('ML service health check failed:', error.message);
      return { status: 'unavailable', error: error.message };
    }
  }

  /**
   * Train ML model
   */
  async trainModel(modelType = 'RandomForest') {
    try {
      const response = await axios.post(`${ML_SERVICE_URL}/ml/train`, {
        model_type: modelType
      }, { timeout: 120000 }); // 2 minutes timeout for training
      
      return response.data;
    } catch (error) {
      throw new Error(`ML training failed: ${error.message}`);
    }
  }

  /**
   * Get or create student performance record
   */
  async getStudentPerformance(studentId, courseId) {
    let performance = await StudentPerformance.findOne({ studentId, courseId });
    
    if (!performance) {
      // Create new performance record with default values
      performance = await StudentPerformance.create({
        studentId,
        courseId,
        g1: 0,
        g2: 0,
        g3: 0,
        studyTime: 2,
        failures: 0,
        absences: 0,
        attendancePercentage: 75,
        schoolSupport: false,
        familySupport: true,
        paidClasses: false,
        internet: true,
        goOut: 3,
        romantic: false,
        freeTime: 3,
        motherEducation: 2,
        fatherEducation: 2,
        assignmentsSubmitted: 0,
        totalAssignments: 0,
        assignmentCompletionRate: 0
      });
    }
    
    return performance;
  }

  /**
   * Update student performance data from various sources
   */
  async updateStudentPerformanceData(studentId, courseId) {
    const performance = await this.getStudentPerformance(studentId, courseId);
    
    // Update attendance
    const attendanceRecords = await Attendance.find({
      course: courseId
    }).lean();
    
    let totalClasses = attendanceRecords.length;
    let classesAttended = attendanceRecords.filter(record => 
      record.present && record.present.some(id => id.toString() === studentId.toString())
    ).length;
    
    if (totalClasses > 0) {
      performance.attendancePercentage = (classesAttended / totalClasses) * 100;
      performance.absences = totalClasses - classesAttended;
    }
    
    // Update assignment completion
    const assignments = await Assignment.find({ courseId }).lean();
    const submissions = await Submission.find({
      studentId,
      assignment: { $in: assignments.map(a => a._id) }
    }).lean();
    
    performance.totalAssignments = assignments.length;
    performance.assignmentsSubmitted = submissions.length;
    performance.assignmentCompletionRate = assignments.length > 0
      ? (submissions.length / assignments.length) * 100
      : 0;
    
    // Calculate average marks from submissions
    const markedSubmissions = submissions.filter(s => s.marks !== undefined);
    if (markedSubmissions.length > 0) {
      const avgMarks = markedSubmissions.reduce((sum, s) => sum + s.marks, 0) / markedSubmissions.length;
      performance.averageMarks = avgMarks;
      
      // Use average marks to estimate period grades
      if (performance.g1 === 0) performance.g1 = avgMarks * 0.8; // Slightly lower for mid-term
      if (performance.g2 === 0) performance.g2 = avgMarks * 0.9; // Closer to current
    }
    
    performance.lastUpdated = new Date();
    await performance.save();
    
    return performance;
  }

  /**
   * Predict performance for a single student
   */
  async predictStudent(studentId, courseId) {
    try {
      // Get/update performance data
      const performance = await this.updateStudentPerformanceData(studentId, courseId);
      
      // Prepare data for ML service
      const studentData = {
        studentId: studentId.toString(),
        courseId: courseId.toString(),
        g1: performance.g1,
        g2: performance.g2,
        studyTime: performance.studyTime,
        failures: performance.failures,
        absences: performance.absences,
        attendancePercentage: performance.attendancePercentage,
        schoolSupport: performance.schoolSupport,
        familySupport: performance.familySupport,
        paidClasses: performance.paidClasses,
        internet: performance.internet,
        goOut: performance.goOut,
        romantic: performance.romantic,
        freeTime: performance.freeTime,
        motherEducation: performance.motherEducation,
        fatherEducation: performance.fatherEducation,
        assignmentsSubmitted: performance.assignmentsSubmitted,
        totalAssignments: performance.totalAssignments,
        assignmentCompletionRate: performance.assignmentCompletionRate
      };
      
      // Call ML service
      const response = await axios.post(
        `${ML_SERVICE_URL}/ml/predict/student`,
        studentData,
        { timeout: 10000 }
      );
      
      const prediction = response.data;
      
      // Save prediction to database
      await MLPrediction.findOneAndUpdate(
        { studentId, courseId },
        {
          studentId,
          courseId,
          predictedScore: prediction.predictedScore,
          riskLevel: prediction.riskLevel,
          failureProbability: prediction.failureProbability,
          modelType: prediction.modelType,
          modelVersion: prediction.modelVersion,
          confidence: prediction.confidence,
          topFactors: prediction.topFactors,
          recommendations: prediction.recommendations,
          interventionRequired: prediction.interventionRequired,
          interventionSuggestion: prediction.interventionSuggestion,
          predictionDate: new Date(),
          dataSnapshot: studentData
        },
        { upsert: true, new: true }
      );
      
      return prediction;
    } catch (error) {
      console.error('Prediction failed:', error.message);
      throw new Error(`Failed to predict student performance: ${error.message}`);
    }
  }

  /**
   * Predict performance for all students in a course
   */
  async predictCourse(courseId, facultyId) {
    try {
      // Get all students enrolled in the course
      const course = await Course.findById(courseId).populate('students');
      
      if (!course) {
        throw new Error('Course not found');
      }
      
      // Prepare data for all students
      const studentsData = await Promise.all(
        course.students.map(async (student) => {
          const performance = await this.updateStudentPerformanceData(student._id, courseId);
          
          return {
            studentId: student._id.toString(),
            courseId: courseId.toString(),
            g1: performance.g1,
            g2: performance.g2,
            studyTime: performance.studyTime,
            failures: performance.failures,
            absences: performance.absences,
            attendancePercentage: performance.attendancePercentage,
            schoolSupport: performance.schoolSupport,
            familySupport: performance.familySupport,
            paidClasses: performance.paidClasses,
            internet: performance.internet,
            goOut: performance.goOut,
            romantic: performance.romantic,
            freeTime: performance.freeTime,
            motherEducation: performance.motherEducation,
            fatherEducation: performance.fatherEducation,
            assignmentsSubmitted: performance.assignmentsSubmitted,
            totalAssignments: performance.totalAssignments,
            assignmentCompletionRate: performance.assignmentCompletionRate
          };
        })
      );
      
      // Call ML service for bulk prediction
      const response = await axios.post(
        `${ML_SERVICE_URL}/ml/predict/course`,
        { students: studentsData },
        { timeout: 30000 }
      );
      
      const result = response.data;
      
      // Save all predictions
      await Promise.all(
        result.predictions.map(pred =>
          MLPrediction.findOneAndUpdate(
            { studentId: pred.studentId, courseId: pred.courseId },
            {
              ...pred,
              predictionDate: new Date()
            },
            { upsert: true, new: true }
          )
        )
      );
      
      // Create analytics snapshot
      const insights = this.generateInsights(result.predictions, course);
      
      await AnalyticsSnapshot.create({
        facultyId,
        courseId,
        snapshotDate: new Date(),
        snapshotType: 'DAILY',
        metrics: {
          totalStudents: result.summary.totalStudents,
          averageAttendance: studentsData.reduce((sum, s) => sum + s.attendancePercentage, 0) / studentsData.length,
          averageGrade: result.summary.averageScore,
          lowRiskCount: result.summary.riskDistribution.LOW,
          mediumRiskCount: result.summary.riskDistribution.MEDIUM,
          highRiskCount: result.summary.riskDistribution.HIGH
        },
        insights
      });
      
      return result;
    } catch (error) {
      console.error('Course prediction failed:', error.message);
      throw new Error(`Failed to predict course performance: ${error.message}`);
    }
  }

  /**
   * Generate AI insights from predictions
   */
  generateInsights(predictions, course) {
    const insights = [];
    
    // High risk student warning
    const highRiskStudents = predictions.filter(p => p.riskLevel === 'HIGH');
    if (highRiskStudents.length > 0) {
      insights.push({
        type: 'WARNING',
        message: `${highRiskStudents.length} student(s) at HIGH risk in ${course.title}`,
        priority: 5,
        affectedStudents: highRiskStudents.map(p => p.studentId)
      });
    }
    
    // Attendance correlation
    const lowAttendance = predictions.filter(p => {
      const factor = p.topFactors.find(f => f.feature === 'attendance');
      return factor && factor.value < 75;
    });
    
    if (lowAttendance.length > 3) {
      insights.push({
        type: 'SUGGESTION',
        message: `${lowAttendance.length} students have low attendance affecting performance`,
        priority: 4,
        affectedStudents: lowAttendance.map(p => p.studentId)
      });
    }
    
    // Assignment completion insight
    const lowCompletion = predictions.filter(p => {
      const factor = p.topFactors.find(f => f.feature === 'assignment_rate');
      return factor && factor.value < 70;
    });
    
    if (lowCompletion.length > 0) {
      insights.push({
        type: 'INSIGHT',
        message: `${lowCompletion.length} students need assignment completion support`,
        priority: 3,
        affectedStudents: lowCompletion.map(p => p.studentId)
      });
    }
    
    return insights;
  }

  /**
   * Get faculty insights
   */
  async getFacultyInsights(facultyId) {
    try {
      // Get all courses for faculty
      const courses = await Course.find({ facultyId }).lean();
      
      // Get recent analytics snapshots
      const recentSnapshots = await AnalyticsSnapshot.find({
        facultyId,
        snapshotDate: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } // Last 7 days
      }).sort({ snapshotDate: -1 }).limit(10);
      
      // Get all predictions for faculty's students
      const allPredictions = await MLPrediction.find({
        courseId: { $in: courses.map(c => c._id) },
        predictionDate: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Last 24 hours
      });
      
      // Aggregate insights
      const aggregatedInsights = [];
      recentSnapshots.forEach(snapshot => {
        if (snapshot.insights) {
          aggregatedInsights.push(...snapshot.insights);
        }
      });
      
      // Sort by priority
      aggregatedInsights.sort((a, b) => (b.priority || 0) - (a.priority || 0));
      
      // Calculate overall metrics
      const totalStudents = allPredictions.length;
      const highRisk = allPredictions.filter(p => p.riskLevel === 'HIGH').length;
      const mediumRisk = allPredictions.filter(p => p.riskLevel === 'MEDIUM').length;
      const lowRisk = allPredictions.filter(p => p.riskLevel === 'LOW').length;
      
      return {
        facultyId,
        totalCourses: courses.length,
        totalStudents,
        riskDistribution: {
          HIGH: highRisk,
          MEDIUM: mediumRisk,
          LOW: lowRisk
        },
        insights: aggregatedInsights.slice(0, 10), // Top 10 insights
        lastUpdated: new Date()
      };
    } catch (error) {
      console.error('Failed to get faculty insights:', error.message);
      throw error;
    }
  }
}

module.exports = new MLService();
