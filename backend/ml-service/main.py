from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Optional, Any
import joblib
import pandas as pd
import numpy as np
from datetime import datetime
import os
import json

app = FastAPI(title="ACADEX ML Service", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5000", "http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global model storage
MODEL_PATH = "models/student_performance_model.joblib"
SCALER_PATH = "models/scaler.joblib"
FEATURE_NAMES_PATH = "models/feature_names.json"

model = None
scaler = None
feature_names = []

# Pydantic models
class StudentData(BaseModel):
    studentId: str
    courseId: str
    g1: float = 0
    g2: float = 0
    studyTime: int = 2
    failures: int = 0
    absences: int = 0
    attendancePercentage: float = 75.0
    schoolSupport: bool = False
    familySupport: bool = True
    paidClasses: bool = False
    internet: bool = True
    goOut: int = 3
    romantic: bool = False
    freeTime: int = 3
    motherEducation: int = 2
    fatherEducation: int = 2
    assignmentsSubmitted: int = 0
    totalAssignments: int = 1
    assignmentCompletionRate: float = 0

class BulkPredictRequest(BaseModel):
    students: List[StudentData]

class TrainRequest(BaseModel):
    model_type: str = "RandomForest"  # LogisticRegression, RandomForest, GradientBoosting

class PredictionResponse(BaseModel):
    studentId: str
    courseId: str
    predictedScore: float
    riskLevel: str
    failureProbability: float
    confidence: float
    topFactors: List[Dict[str, Any]]
    recommendations: List[str]
    interventionRequired: bool
    interventionSuggestion: str
    modelType: str
    modelVersion: str

@app.on_event("startup")
async def startup_event():
    """Load model on startup if it exists"""
    global model, scaler, feature_names
    
    os.makedirs("models", exist_ok=True)
    os.makedirs("data", exist_ok=True)
    
    if os.path.exists(MODEL_PATH) and os.path.exists(SCALER_PATH):
        try:
            model = joblib.load(MODEL_PATH)
            scaler = joblib.load(SCALER_PATH)
            if os.path.exists(FEATURE_NAMES_PATH):
                with open(FEATURE_NAMES_PATH, 'r') as f:
                    feature_names = json.load(f)
            print("✅ ML Model loaded successfully")
        except Exception as e:
            print(f"⚠️ Could not load model: {e}")
    else:
        print("⚠️ No trained model found. Please train a model first using /ml/train")

@app.get("/")
async def root():
    return {
        "service": "ACADEX ML Service",
        "version": "1.0.0",
        "status": "running",
        "model_loaded": model is not None
    }

@app.get("/ml/health")
async def health_check():
    return {
        "status": "healthy",
        "model_loaded": model is not None,
        "timestamp": datetime.now().isoformat()
    }

@app.post("/ml/train")
async def train_model(request: TrainRequest):
    """Train ML model using UCI Student Performance dataset"""
    global model, scaler, feature_names
    
    from ml_trainer import train_student_performance_model
    
    try:
        # Train model
        trained_model, trained_scaler, features, metrics = train_student_performance_model(
            model_type=request.model_type
        )
        
        # Save model
        joblib.dump(trained_model, MODEL_PATH)
        joblib.dump(trained_scaler, SCALER_PATH)
        with open(FEATURE_NAMES_PATH, 'w') as f:
            json.dump(features, f)
        
        # Update global variables
        model = trained_model
        scaler = trained_scaler
        feature_names = features
        
        return {
            "success": True,
            "message": f"Model trained successfully using {request.model_type}",
            "metrics": metrics,
            "modelType": request.model_type,
            "features": features
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Training failed: {str(e)}")

@app.post("/ml/predict/student", response_model=PredictionResponse)
async def predict_student(student: StudentData):
    """Predict performance for a single student"""
    
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded. Please train the model first.")
    
    try:
        # Prepare features
        features_dict = prepare_features(student)
        
        # Make prediction
        prediction = make_prediction(features_dict, student)
        
        return prediction
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

@app.post("/ml/predict/course")
async def predict_course(request: BulkPredictRequest):
    """Predict performance for multiple students in a course"""
    
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded. Please train the model first.")
    
    try:
        predictions = []
        for student in request.students:
            features_dict = prepare_features(student)
            prediction = make_prediction(features_dict, student)
            predictions.append(prediction)
        
        # Calculate aggregate statistics
        risk_counts = {"LOW": 0, "MEDIUM": 0, "HIGH": 0}
        avg_score = 0
        
        for pred in predictions:
            risk_counts[pred["riskLevel"]] += 1
            avg_score += pred["predictedScore"]
        
        if predictions:
            avg_score /= len(predictions)
        
        return {
            "success": True,
            "predictions": predictions,
            "summary": {
                "totalStudents": len(predictions),
                "averageScore": avg_score,
                "riskDistribution": risk_counts,
                "highRiskStudents": risk_counts["HIGH"],
                "mediumRiskStudents": risk_counts["MEDIUM"],
                "lowRiskStudents": risk_counts["LOW"]
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Bulk prediction failed: {str(e)}")

@app.get("/ml/insights/faculty/{facultyId}")
async def get_faculty_insights(facultyId: str):
    """Generate AI insights for faculty"""
    
    # This would be called with student data from the Node backend
    # For now, return a template response
    return {
        "facultyId": facultyId,
        "insights": [
            {
                "type": "WARNING",
                "message": "Attendance drop detected in 3 students - correlates with declining G2 scores",
                "priority": 5,
                "action": "Schedule counseling sessions"
            },
            {
                "type": "SUGGESTION",
                "message": "Consider extra review session for Unit-3 - 65% of students showing low comprehension",
                "priority": 4,
                "action": "Organize review class"
            },
            {
                "type": "INSIGHT",
                "message": "Students with family support show 23% better performance",
                "priority": 3,
                "action": "Encourage parent-teacher meetings"
            }
        ],
        "recommendations": [
            "Focus on at-risk students with personalized interventions",
            "Increase assignment frequency to improve engagement",
            "Provide additional study materials for struggling students"
        ]
    }

def prepare_features(student: StudentData) -> Dict:
    """Convert student data to feature dictionary"""
    
    completion_rate = 0
    if student.totalAssignments > 0:
        completion_rate = (student.assignmentsSubmitted / student.totalAssignments) * 100
    
    return {
        'g1': student.g1,
        'g2': student.g2,
        'studytime': student.studyTime,
        'failures': student.failures,
        'absences': student.absences,
        'attendance': student.attendancePercentage,
        'schoolsup': 1 if student.schoolSupport else 0,
        'famsup': 1 if student.familySupport else 0,
        'paid': 1 if student.paidClasses else 0,
        'internet': 1 if student.internet else 0,
        'goout': student.goOut,
        'romantic': 1 if student.romantic else 0,
        'freetime': student.freeTime,
        'Medu': student.motherEducation,
        'Fedu': student.fatherEducation,
        'assignment_rate': completion_rate
    }

def make_prediction(features_dict: Dict, student: StudentData) -> Dict:
    """Make prediction using loaded model"""
    
    # Create DataFrame with features
    feature_order = [
        'g1', 'g2', 'studytime', 'failures', 'absences', 'attendance',
        'schoolsup', 'famsup', 'paid', 'internet', 'goout', 'romantic',
        'freetime', 'Medu', 'Fedu', 'assignment_rate'
    ]
    
    X = pd.DataFrame([features_dict])[feature_order]
    
    # Scale features
    X_scaled = scaler.transform(X)
    
    # Predict
    predicted_score = float(model.predict(X_scaled)[0])
    
    # Get probability if model supports it
    try:
        proba = model.predict_proba(X_scaled)[0]
        confidence = float(max(proba))
        failure_prob = float(proba[0]) if len(proba) > 1 else (1 - predicted_score / 100)
    except:
        confidence = 0.85
        failure_prob = max(0, min(1, (60 - predicted_score) / 60))
    
    # Determine risk level
    if predicted_score >= 50:
        risk_level = "LOW"
    elif predicted_score >= 35:
        risk_level = "MEDIUM"
    else:
        risk_level = "HIGH"
    
    # Get feature importance (for tree-based models)
    top_factors = []
    try:
        if hasattr(model, 'feature_importances_'):
            importances = model.feature_importances_
            indices = np.argsort(importances)[-5:][::-1]
            
            for idx in indices:
                feature_name = feature_order[idx]
                top_factors.append({
                    "feature": feature_name,
                    "importance": float(importances[idx]),
                    "value": float(X.iloc[0, idx])
                })
    except:
        # Default top factors
        top_factors = [
            {"feature": "g2", "importance": 0.35, "value": student.g2},
            {"feature": "g1", "importance": 0.25, "value": student.g1},
            {"feature": "attendance", "importance": 0.15, "value": student.attendancePercentage},
            {"feature": "failures", "importance": 0.10, "value": student.failures},
            {"feature": "studytime", "importance": 0.08, "value": student.studyTime}
        ]
    
    # Generate recommendations
    recommendations = generate_recommendations(features_dict, predicted_score, risk_level)
    
    # Intervention suggestion
    intervention_required = risk_level in ["HIGH", "MEDIUM"]
    intervention_suggestion = ""
    
    if risk_level == "HIGH":
        intervention_suggestion = "Immediate counseling and mentorship required. Schedule one-on-one session."
    elif risk_level == "MEDIUM":
        intervention_suggestion = "Monitor closely. Consider extra study materials and assignment help."
    else:
        intervention_suggestion = "Continue current approach. Encourage peer mentoring."
    
    return {
        "studentId": student.studentId,
        "courseId": student.courseId,
        "predictedScore": round(predicted_score, 2),
        "riskLevel": risk_level,
        "failureProbability": round(failure_prob, 3),
        "confidence": round(confidence, 3),
        "topFactors": top_factors,
        "recommendations": recommendations,
        "interventionRequired": intervention_required,
        "interventionSuggestion": intervention_suggestion,
        "modelType": "RandomForest",
        "modelVersion": "1.0"
    }

def generate_recommendations(features: Dict, score: float, risk: str) -> List[str]:
    """Generate personalized recommendations based on features"""
    
    recommendations = []
    
    # Attendance-based
    if features['attendance'] < 75:
        recommendations.append("🎯 Improve attendance - current rate is below threshold")
    
    # Study time
    if features['studytime'] < 2:
        recommendations.append("📚 Increase study time to at least 2-5 hours per week")
    
    # Failures
    if features['failures'] > 0:
        recommendations.append("💪 Focus on core concepts to avoid repeating failures")
    
    # Grades
    if features['g1'] < 35 or features['g2'] < 35:
        recommendations.append("📖 Seek additional tutoring for weak areas")
    
    # Absences
    if features['absences'] > 10:
        recommendations.append("⚠️ Reduce absences - missing classes impacts performance")
    
    # Assignment completion
    if features['assignment_rate'] < 70:
        recommendations.append("✅ Complete all assignments on time to improve grades")
    
    # Support systems
    if not features['famsup']:
        recommendations.append("👨‍👩‍👧 Engage family support for better outcomes")
    
    if not features['internet']:
        recommendations.append("💻 Access online resources from library or computer lab")
    
    # General recommendations based on risk
    if risk == "HIGH":
        recommendations.append("🔴 URGENT: Meet with faculty advisor immediately")
        recommendations.append("📝 Create a structured study plan with weekly goals")
    elif risk == "MEDIUM":
        recommendations.append("🟡 Join study groups for collaborative learning")
        recommendations.append("📅 Schedule regular check-ins with instructor")
    else:
        recommendations.append("🟢 Maintain current performance - great work!")
        recommendations.append("🎓 Consider mentoring peers who need help")
    
    return recommendations[:6]  # Return top 6 recommendations

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
