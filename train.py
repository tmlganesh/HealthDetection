"""
Health Risk Predictor - Training Script
Loads datasets, preprocesses data, trains models, and saves the best performing model.
"""

import os
import pandas as pd
import numpy as np
import json
import joblib
from pathlib import Path
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.metrics import classification_report, roc_auc_score, accuracy_score
from sklearn.impute import SimpleImputer
import warnings
warnings.filterwarnings('ignore')

class HealthRiskTrainer:
    def __init__(self, data_dir: str = "data_set_keggle"):
        """Initialize the trainer with data directory path."""
        self.data_dir = Path(data_dir)
        self.models_dir = Path("backend/app/models")
        self.models_dir.mkdir(parents=True, exist_ok=True)
        
        # Standard feature names for consistency
        self.feature_mapping = {
            'Heart Rate': 'heart_rate',
            'Heart_Rate (bpm)': 'heart_rate',
            'Systolic Blood Pressure': 'systolic_bp',
            'Systolic_BP (mmHg)': 'systolic_bp',
            'Diastolic Blood Pressure': 'diastolic_bp', 
            'Diastolic_BP (mmHg)': 'diastolic_bp',
            'Body Temperature': 'temperature',
            'Temperature (°C)': 'temperature',
            'Oxygen Saturation': 'spo2',
            'Respiratory Rate': 'respiratory_rate',
            'Age': 'age',
            'Weight (kg)': 'weight',
            'Height (m)': 'height',
            'Derived_BMI': 'bmi',
            'Derived_MAP': 'map_pressure',
            'Derived_Pulse_Pressure': 'pulse_pressure'
        }
        
        # Target column mapping
        self.target_mapping = {
            'Risk Category': 'target',
            'Target_Health_Status': 'target'
        }
        
    def load_and_combine_datasets(self) -> pd.DataFrame:
        """Load and combine all available datasets."""
        combined_data = pd.DataFrame()
        
        for csv_file in self.data_dir.glob("*.csv"):
            print(f"Loading {csv_file.name}...")
            try:
                df = pd.read_csv(csv_file)
                print(f"  - Shape: {df.shape}")
                print(f"  - Columns: {list(df.columns)[:5]}...")
                
                # Process each dataset based on its structure
                if 'healthcare_iot' in csv_file.name:
                    df = self._process_iot_dataset(df)
                elif 'human_vital_signs' in csv_file.name:
                    df = self._process_vital_signs_dataset(df)
                elif 'wearable_sports' in csv_file.name:
                    df = self._process_wearable_dataset(df)
                    
                if not df.empty:
                    combined_data = pd.concat([combined_data, df], ignore_index=True)
                    
            except Exception as e:
                print(f"Error loading {csv_file.name}: {e}")
                continue
                
        print(f"\nCombined dataset shape: {combined_data.shape}")
        return combined_data
    
    def _process_iot_dataset(self, df: pd.DataFrame) -> pd.DataFrame:
        """Process IoT healthcare dataset."""
        # Rename columns to standard names
        df_processed = df.copy()
        
        # Map columns to standard names
        column_mapping = {}
        for col in df.columns:
            if col in self.feature_mapping:
                column_mapping[col] = self.feature_mapping[col]
        
        df_processed = df_processed.rename(columns=column_mapping)
        
        # Process target variable
        if 'Target_Health_Status' in df.columns:
            # Convert Healthy/Unhealthy to binary
            df_processed['target'] = (df['Target_Health_Status'] == 'Unhealthy').astype(int)
        
        # Select relevant features
        feature_cols = [col for col in df_processed.columns if col in [
            'heart_rate', 'systolic_bp', 'diastolic_bp', 'temperature', 'target'
        ]]
        
        return df_processed[feature_cols].dropna()
    
    def _process_vital_signs_dataset(self, df: pd.DataFrame) -> pd.DataFrame:
        """Process human vital signs dataset."""
        df_processed = df.copy()
        
        # Map columns to standard names
        column_mapping = {}
        for col in df.columns:
            if col in self.feature_mapping:
                column_mapping[col] = self.feature_mapping[col]
        
        df_processed = df_processed.rename(columns=column_mapping)
        
        # Process target variable
        if 'Risk Category' in df.columns:
            # Convert risk categories to binary (High Risk = 1, others = 0)
            df_processed['target'] = (df['Risk Category'] == 'High Risk').astype(int)
        
        # Select relevant features
        feature_cols = [col for col in df_processed.columns if col in [
            'heart_rate', 'systolic_bp', 'diastolic_bp', 'temperature', 'spo2', 
            'respiratory_rate', 'age', 'weight', 'height', 'bmi', 'map_pressure', 'target'
        ]]
        
        return df_processed[feature_cols].dropna()
    
    def _process_wearable_dataset(self, df: pd.DataFrame) -> pd.DataFrame:
        """Process wearable sports dataset - examine structure first."""
        # This will be implemented based on the actual structure
        print(f"Wearable dataset columns: {list(df.columns)}")
        # For now, return empty DataFrame
        return pd.DataFrame()
    
    def preprocess_data(self, df: pd.DataFrame) -> tuple:
        """Preprocess the combined dataset."""
        print("\nPreprocessing data...")
        
        # Separate features and target
        if 'target' not in df.columns:
            raise ValueError("Target column not found in dataset")
            
        X = df.drop('target', axis=1)
        y = df['target']
        
        print(f"Features: {list(X.columns)}")
        print(f"Target distribution: {y.value_counts().to_dict()}")
        
        # Handle missing values
        imputer = SimpleImputer(strategy='median')
        X_imputed = pd.DataFrame(
            imputer.fit_transform(X),
            columns=X.columns
        )
        
        # Scale features
        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X_imputed)
        X_scaled = pd.DataFrame(X_scaled, columns=X.columns)
        
        # Save feature schema
        feature_schema = {
            'required_columns': list(X.columns),
            'column_types': {col: 'float64' for col in X.columns},
            'feature_ranges': {
                col: {
                    'min': float(X[col].min()),
                    'max': float(X[col].max()),
                    'mean': float(X[col].mean())
                } for col in X.columns
            }
        }
        
        with open(self.models_dir / 'feature_schema.json', 'w') as f:
            json.dump(feature_schema, f, indent=2)
        
        # Save preprocessing objects
        joblib.dump(scaler, self.models_dir / 'scaler.pkl')
        joblib.dump(imputer, self.models_dir / 'imputer.pkl')
        
        return X_scaled, y, scaler, imputer
    
    def train_models(self, X: pd.DataFrame, y: pd.Series) -> dict:
        """Train and evaluate multiple models."""
        print("\nSplitting data for training...")
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )
        
        print(f"Training set: {X_train.shape}")
        print(f"Test set: {X_test.shape}")
        
        models = {
            'RandomForest': RandomForestClassifier(
                n_estimators=100,
                max_depth=10,
                random_state=42,
                n_jobs=-1
            ),
            'LogisticRegression': LogisticRegression(
                random_state=42,
                max_iter=1000
            )
        }
        
        results = {}
        
        for name, model in models.items():
            print(f"\nTraining {name}...")
            
            # Train model
            model.fit(X_train, y_train)
            
            # Predictions
            y_pred = model.predict(X_test)
            y_pred_proba = model.predict_proba(X_test)[:, 1]
            
            # Metrics
            accuracy = accuracy_score(y_test, y_pred)
            roc_auc = roc_auc_score(y_test, y_pred_proba)
            
            print(f"  Accuracy: {accuracy:.4f}")
            print(f"  ROC-AUC: {roc_auc:.4f}")
            print(f"  Classification Report:")
            print(classification_report(y_test, y_pred, target_names=['Normal', 'Risk']))
            
            results[name] = {
                'model': model,
                'accuracy': accuracy,
                'roc_auc': roc_auc,
                'y_test': y_test,
                'y_pred': y_pred,
                'y_pred_proba': y_pred_proba
            }
        
        return results
    
    def save_best_model(self, results: dict) -> str:
        """Save the best performing model."""
        # Choose best model based on ROC-AUC
        best_model_name = max(results.keys(), key=lambda k: results[k]['roc_auc'])
        best_model = results[best_model_name]['model']
        best_roc_auc = results[best_model_name]['roc_auc']
        
        print(f"\nBest model: {best_model_name} (ROC-AUC: {best_roc_auc:.4f})")
        
        # Save model
        model_path = self.models_dir / 'health_model.pkl'
        joblib.dump(best_model, model_path)
        
        # Save model metadata
        metadata = {
            'model_type': best_model_name,
            'roc_auc_score': best_roc_auc,
            'accuracy': results[best_model_name]['accuracy'],
            'training_date': pd.Timestamp.now().isoformat(),
            'features_used': list(best_model.feature_names_in_) if hasattr(best_model, 'feature_names_in_') else None
        }
        
        with open(self.models_dir / 'model_metadata.json', 'w') as f:
            json.dump(metadata, f, indent=2)
        
        print(f"Model saved to: {model_path}")
        return best_model_name

def main():
    """Main training pipeline."""
    print("=== Health Risk Predictor Training ===")
    
    trainer = HealthRiskTrainer()
    
    # Load and combine datasets
    df = trainer.load_and_combine_datasets()
    
    if df.empty:
        print("No data available for training!")
        return
    
    # Preprocess data
    X, y, scaler, imputer = trainer.preprocess_data(df)
    
    # Train models
    results = trainer.train_models(X, y)
    
    # Save best model
    best_model = trainer.save_best_model(results)
    
    print(f"\n=== Training Complete ===")
    print(f"Best model: {best_model}")
    print(f"Models saved to: {trainer.models_dir}")
    print(f"Ready for prediction API!")

if __name__ == "__main__":
    main()