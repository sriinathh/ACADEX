# ACADEX ML Service

AI + ML powered student performance prediction service using FastAPI and scikit-learn.

## Features

- **Real ML Models**: Uses UCI Student Performance Dataset
- **Multiple Algorithms**: RandomForest, GradientBoosting, LinearRegression
- **Risk Prediction**: Predicts student performance and risk levels
- **Personalized Recommendations**: AI-generated study suggestions
- **RESTful API**: FastAPI-based endpoints for Node.js integration

## Setup

### 1. Install Python Dependencies

```bash
cd ml-service
pip install -r requirements.txt
```

### 2. Download UCI Dataset

```bash
python download_dataset.py
```

This downloads the official UCI Student Performance dataset. If download fails, the service will use synthetic data.

### 3. Train Initial Model

```bash
python ml_trainer.py
```

This trains a RandomForest model and saves it to `models/` directory.

### 4. Start ML Service

```bash
python main.py
```

Or with uvicorn:

```bash
uvicorn main:app --reload --port 8000
```

The service will be available at `http://localhost:8000`

## API Endpoints

### Health Check
```
GET /ml/health
```

### Train Model
```
POST /ml/train
Body: { "model_type": "RandomForest" }
```

Options: `RandomForest`, `GradientBoosting`, `LinearRegression`

### Predict Single Student
```
POST /ml/predict/student
Body: {
  "studentId": "...",
  "courseId": "...",
  "g1": 45,
  "g2": 50,
  "studyTime": 2,
  "failures": 0,
  "absences": 3,
  "attendancePercentage": 85.0,
  ...
}
```

### Predict Course (Bulk)
```
POST /ml/predict/course
Body: {
  "students": [{ studentData }, ...]
}
```

### Faculty Insights
```
GET /ml/insights/faculty/{facultyId}
```

## Model Training Details

### Dataset
- **Source**: UCI Machine Learning Repository
- **Records**: ~650 students (Math + Portuguese)
- **Features**: 30+ academic, demographic, and social factors

### Features Used
- `g1`, `g2`: Previous period grades
- `studytime`: Weekly study time
- `failures`: Past class failures
- `absences`: Number of absences
- `attendance`: Attendance percentage
- `schoolsup`, `famsup`: School/family support
- `internet`: Internet access
- `Medu`, `Fedu`: Parent education levels
- And more...

### Model Performance
- Random Forest typically achieves ~85-90% R² score
- RMSE: 8-12 points (on 0-100 scale)
- Excellent at identifying at-risk students

## Integration with Node.js Backend

The Node.js backend communicates with this service via HTTP:

```javascript
// Example from mlService.js
const response = await axios.post('http://localhost:8000/ml/predict/student', {
  studentId: student._id,
  courseId: course._id,
  g1: performance.g1,
  g2: performance.g2,
  // ... other features
});
```

## Output Format

Prediction response includes:
- `predictedScore`: Expected final performance (0-100)
- `riskLevel`: LOW, MEDIUM, or HIGH
- `failureProbability`: Chance of failure (0-1)
- `confidence`: Model confidence (0-1)
- `topFactors`: Most important features affecting prediction
- `recommendations`: Personalized study suggestions
- `interventionSuggestion`: Faculty action recommendation

## Development

### Project Structure
```
ml-service/
├── main.py                 # FastAPI application
├── ml_trainer.py          # Model training logic
├── download_dataset.py    # Dataset downloader
├── requirements.txt       # Python dependencies
├── README.md             # This file
├── models/               # Saved models (generated)
│   ├── student_performance_model.joblib
│   ├── scaler.joblib
│   └── feature_names.json
└── data/                 # Dataset files (generated)
    ├── student-mat.csv
    └── student-por.csv
```

### Adding New Models

To add a new algorithm:
1. Import in `ml_trainer.py`
2. Add to model selection logic
3. Train and evaluate
4. Update `model_type` enum in FastAPI

## Troubleshooting

**Model not found error**:
- Run `python ml_trainer.py` to train initial model

**Dataset download fails**:
- Service will auto-generate synthetic data
- Manually download from UCI and place in `data/`

**Port 8000 already in use**:
- Change port in `main.py` or use different port in Node backend

## Production Deployment

For production:
1. Use production-grade WSGI server (Gunicorn + Uvicorn)
2. Set up model versioning
3. Implement model retraining pipeline
4. Add authentication between services
5. Use environment variables for configuration
6. Implement logging and monitoring

## License

Part of ACADEX platform. Educational use only.
