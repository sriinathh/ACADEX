import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score
import os

def load_uci_student_data():
    """
    Load and preprocess UCI Student Performance dataset
    Downloads from data directory or uses pre-loaded data
    """
    
    # Try to load local data files
    math_file = "data/student-mat.csv"
    por_file = "data/student-por.csv"
    
    dataframes = []
    
    if os.path.exists(math_file):
        df_math = pd.read_csv(math_file, sep=';')
        df_math['subject'] = 'math'
        dataframes.append(df_math)
        print(f"✅ Loaded Math dataset: {len(df_math)} records")
    
    if os.path.exists(por_file):
        df_por = pd.read_csv(por_file, sep=';')
        df_por['subject'] = 'portuguese'
        dataframes.append(df_por)
        print(f"✅ Loaded Portuguese dataset: {len(df_por)} records")
    
    if not dataframes:
        # Generate synthetic data for demo purposes
        print("⚠️ UCI dataset files not found. Generating synthetic data for demonstration...")
        df = generate_synthetic_data(500)
        return df
    
    # Combine datasets
    df = pd.concat(dataframes, ignore_index=True)
    print(f"📊 Total dataset size: {len(df)} records")
    
    return df

def generate_synthetic_data(n_samples=500):
    """Generate synthetic student performance data for demo"""
    
    np.random.seed(42)
    
    data = {
        'school': np.random.choice(['GP', 'MS'], n_samples),
        'sex': np.random.choice(['F', 'M'], n_samples),
        'age': np.random.randint(15, 23, n_samples),
        'address': np.random.choice(['U', 'R'], n_samples),
        'famsize': np.random.choice(['LE3', 'GT3'], n_samples),
        'Pstatus': np.random.choice(['T', 'A'], n_samples, p=[0.85, 0.15]),
        'Medu': np.random.randint(0, 5, n_samples),
        'Fedu': np.random.randint(0, 5, n_samples),
        'Mjob': np.random.choice(['teacher', 'health', 'services', 'at_home', 'other'], n_samples),
        'Fjob': np.random.choice(['teacher', 'health', 'services', 'at_home', 'other'], n_samples),
        'reason': np.random.choice(['home', 'reputation', 'course', 'other'], n_samples),
        'guardian': np.random.choice(['mother', 'father', 'other'], n_samples),
        'traveltime': np.random.randint(1, 5, n_samples),
        'studytime': np.random.randint(1, 5, n_samples),
        'failures': np.random.choice([0, 1, 2, 3], n_samples, p=[0.7, 0.2, 0.07, 0.03]),
        'schoolsup': np.random.choice(['yes', 'no'], n_samples),
        'famsup': np.random.choice(['yes', 'no'], n_samples, p=[0.7, 0.3]),
        'paid': np.random.choice(['yes', 'no'], n_samples),
        'activities': np.random.choice(['yes', 'no'], n_samples),
        'nursery': np.random.choice(['yes', 'no'], n_samples),
        'higher': np.random.choice(['yes', 'no'], n_samples, p=[0.9, 0.1]),
        'internet': np.random.choice(['yes', 'no'], n_samples, p=[0.8, 0.2]),
        'romantic': np.random.choice(['yes', 'no'], n_samples),
        'famrel': np.random.randint(1, 6, n_samples),
        'freetime': np.random.randint(1, 6, n_samples),
        'goout': np.random.randint(1, 6, n_samples),
        'Dalc': np.random.randint(1, 6, n_samples),
        'Walc': np.random.randint(1, 6, n_samples),
        'health': np.random.randint(1, 6, n_samples),
        'absences': np.random.poisson(5, n_samples),
    }
    
    # Generate correlated grades
    base_performance = (
        data['studytime'] * 5 +
        data['Medu'] * 3 +
        data['Fedu'] * 3 -
        data['failures'] * 10 -
        data['absences'] * 0.3 +
        np.random.normal(10, 5, n_samples)
    )
    
    data['G1'] = np.clip(base_performance + np.random.normal(0, 2, n_samples), 0, 20).astype(int)
    data['G2'] = np.clip(data['G1'] + np.random.normal(0, 1.5, n_samples), 0, 20).astype(int)
    data['G3'] = np.clip(data['G2'] + np.random.normal(0, 1, n_samples), 0, 20).astype(int)
    
    df = pd.DataFrame(data)
    print(f"✅ Generated {len(df)} synthetic records for demonstration")
    
    return df

def preprocess_data(df):
    """Preprocess the dataset for ML training"""
    
    # Convert binary yes/no to 1/0
    binary_cols = ['schoolsup', 'famsup', 'paid', 'activities', 'nursery', 'higher', 'internet', 'romantic']
    for col in binary_cols:
        if col in df.columns:
            df[col] = df[col].map({'yes': 1, 'no': 0})
    
    # Select important features for prediction
    feature_cols = [
        'studytime', 'failures', 'absences', 'schoolsup', 'famsup', 
        'paid', 'internet', 'goout', 'romantic', 'freetime', 
        'Medu', 'Fedu'
    ]
    
    # Add G1 and G2 as features (to predict G3)
    if 'G1' in df.columns and 'G2' in df.columns:
        feature_cols = ['G1', 'G2'] + feature_cols
    
    # Ensure all feature columns exist
    available_features = [col for col in feature_cols if col in df.columns]
    
    # Add derived features
    if 'absences' in df.columns:
        # Convert absences to attendance percentage (assume 100 total classes)
        df['attendance'] = 100 - np.clip((df['absences'] / 1.0), 0, 100)
        available_features.append('attendance')
    
    # Add assignment completion rate (synthetic for now)
    df['assignment_rate'] = np.random.uniform(40, 100, len(df))
    available_features.append('assignment_rate')
    
    # Target variable - scale G3 to 0-100 range
    if 'G3' in df.columns:
        df['target'] = (df['G3'] / 20) * 100  # Convert from 0-20 to 0-100
    else:
        # Fallback: create target from other features
        df['target'] = np.random.uniform(0, 100, len(df))
    
    # Remove rows with missing values
    df_clean = df[available_features + ['target']].dropna()
    
    X = df_clean[available_features]
    y = df_clean['target']
    
    return X, y, available_features

def train_student_performance_model(model_type='RandomForest'):
    """
    Train a machine learning model to predict student performance
    
    Args:
        model_type: Type of model to train (LogisticRegression, RandomForest, GradientBoosting)
    
    Returns:
        model: Trained model
        scaler: Fitted scaler
        feature_names: List of feature names
        metrics: Dictionary of evaluation metrics
    """
    
    print(f"\n{'='*60}")
    print(f"🎓 Training {model_type} Model for Student Performance Prediction")
    print(f"{'='*60}\n")
    
    # Load data
    df = load_uci_student_data()
    
    # Preprocess
    X, y, feature_names = preprocess_data(df)
    
    print(f"\n📊 Dataset Summary:")
    print(f"   - Total samples: {len(X)}")
    print(f"   - Features: {len(feature_names)}")
    print(f"   - Feature list: {', '.join(feature_names)}")
    print(f"   - Target range: [{y.min():.2f}, {y.max():.2f}]")
    
    # Split data
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    
    # Scale features
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    # Select and train model
    if model_type == 'RandomForest':
        model = RandomForestRegressor(
            n_estimators=100,
            max_depth=10,
            min_samples_split=5,
            random_state=42,
            n_jobs=-1
        )
    elif model_type == 'GradientBoosting':
        model = GradientBoostingRegressor(
            n_estimators=100,
            max_depth=5,
            learning_rate=0.1,
            random_state=42
        )
    elif model_type == 'LinearRegression':
        model = Ridge(alpha=1.0)
    else:
        raise ValueError(f"Unknown model type: {model_type}")
    
    print(f"\n🔧 Training {model_type} model...")
    model.fit(X_train_scaled, y_train)
    
    # Evaluate model
    y_pred_train = model.predict(X_train_scaled)
    y_pred_test = model.predict(X_test_scaled)
    
    # Clip predictions to valid range
    y_pred_train = np.clip(y_pred_train, 0, 100)
    y_pred_test = np.clip(y_pred_test, 0, 100)
    
    # Calculate metrics
    train_rmse = np.sqrt(mean_squared_error(y_train, y_pred_train))
    test_rmse = np.sqrt(mean_squared_error(y_test, y_pred_test))
    train_mae = mean_absolute_error(y_train, y_pred_train)
    test_mae = mean_absolute_error(y_test, y_pred_test)
    train_r2 = r2_score(y_train, y_pred_train)
    test_r2 = r2_score(y_test, y_pred_test)
    
    # Cross-validation score
    cv_scores = cross_val_score(model, X_train_scaled, y_train, cv=5, 
                                 scoring='neg_mean_squared_error', n_jobs=-1)
    cv_rmse = np.sqrt(-cv_scores.mean())
    
    metrics = {
        'train_rmse': float(train_rmse),
        'test_rmse': float(test_rmse),
        'train_mae': float(train_mae),
        'test_mae': float(test_mae),
        'train_r2': float(train_r2),
        'test_r2': float(test_r2),
        'cv_rmse': float(cv_rmse),
        'train_accuracy': float(train_r2 * 100),
        'test_accuracy': float(test_r2 * 100)
    }
    
    print(f"\n✅ Model Training Complete!")
    print(f"\n📈 Performance Metrics:")
    print(f"   Train RMSE: {train_rmse:.2f}")
    print(f"   Test RMSE:  {test_rmse:.2f}")
    print(f"   Train MAE:  {train_mae:.2f}")
    print(f"   Test MAE:   {test_mae:.2f}")
    print(f"   Train R²:   {train_r2:.3f}")
    print(f"   Test R²:    {test_r2:.3f}")
    print(f"   CV RMSE:    {cv_rmse:.2f}")
    
    # Feature importance (if available)
    if hasattr(model, 'feature_importances_'):
        importances = model.feature_importances_
        indices = np.argsort(importances)[::-1]
        
        print(f"\n🎯 Top 5 Feature Importances:")
        for i in range(min(5, len(feature_names))):
            idx = indices[i]
            print(f"   {i+1}. {feature_names[idx]}: {importances[idx]:.4f}")
    
    print(f"\n{'='*60}\n")
    
    return model, scaler, feature_names, metrics

if __name__ == "__main__":
    # Test training
    model, scaler, features, metrics = train_student_performance_model('RandomForest')
    print("Training completed successfully!")
