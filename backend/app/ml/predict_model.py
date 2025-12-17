"""
Health Risk Predictor - ML Prediction Module
Handles model loading and prediction logic.
"""

import os
import json
import joblib
import numpy as np
import pandas as pd
from pathlib import Path
from typing import Dict, List, Optional
import logging

logger = logging.getLogger(__name__)

class HealthRiskPredictor:
    """Main predictor class for health risk assessment."""
    
    def __init__(self, model_dir: str = "app/models"):
        """
        Initialize the predictor with model directory.
        
        Args:
            model_dir: Directory containing model files
        """
        self.model_dir = Path(model_dir)
        self.model = None
        self.scaler = None
        self.imputer = None
        self.feature_schema = None
        self.model_metadata = None
        
        self._load_model_components()
    
    def _load_model_components(self):
        """Load all required model components."""
        try:
            # Load model
            model_path = self.model_dir / 'health_model.pkl'
            if model_path.exists():
                self.model = joblib.load(model_path)
                logger.info("Model loaded successfully")
            else:
                raise FileNotFoundError(f"Model file not found: {model_path}")
            
            # Load scaler
            scaler_path = self.model_dir / 'scaler.pkl'
            if scaler_path.exists():
                self.scaler = joblib.load(scaler_path)
                logger.info("Scaler loaded successfully")
            else:
                logger.warning("Scaler not found, predictions may be less accurate")
            
            # Load imputer
            imputer_path = self.model_dir / 'imputer.pkl'
            if imputer_path.exists():
                self.imputer = joblib.load(imputer_path)
                logger.info("Imputer loaded successfully")
            else:
                logger.warning("Imputer not found, will handle missing values differently")
            
            # Load feature schema
            schema_path = self.model_dir / 'feature_schema.json'
            if schema_path.exists():
                with open(schema_path, 'r') as f:
                    self.feature_schema = json.load(f)
                logger.info("Feature schema loaded successfully")
            else:
                logger.warning("Feature schema not found")
            
            # Load model metadata
            metadata_path = self.model_dir / 'model_metadata.json'
            if metadata_path.exists():
                with open(metadata_path, 'r') as f:
                    self.model_metadata = json.load(f)
                logger.info("Model metadata loaded successfully")
            
        except Exception as e:
            logger.error(f"Error loading model components: {e}")
            raise
    
    def predict_health_risk(self, df: pd.DataFrame) -> Dict:
        """
        Predict health risk for input data.
        
        Args:
            df: Preprocessed DataFrame with vital signs data
            
        Returns:
            Dictionary with prediction results
        """
        if self.model is None:
            raise ValueError("Model not loaded")
        
        try:
            # Ensure we have the right columns in the right order
            if self.feature_schema:
                required_cols = self.feature_schema['required_columns']
                # Reorder columns to match training data
                df = df[required_cols]
            
            # Handle missing values if imputer is available
            if self.imputer:
                df_imputed = pd.DataFrame(
                    self.imputer.transform(df),
                    columns=df.columns
                )
            else:
                df_imputed = df.fillna(df.median())
            
            # Scale features if scaler is available
            if self.scaler:
                X_scaled = self.scaler.transform(df_imputed)
                X_scaled = pd.DataFrame(X_scaled, columns=df.columns)
            else:
                X_scaled = df_imputed
            
            # Make predictions
            predictions = self.model.predict(X_scaled)
            prediction_proba = self.model.predict_proba(X_scaled)
            
            # Calculate statistics
            risk_count = np.sum(predictions)
            total_count = len(predictions)
            risk_percentage = (risk_count / total_count) * 100
            
            # Determine risk level based on percentage
            if risk_percentage >= 70:
                risk_level = "High"
            elif risk_percentage >= 30:
                risk_level = "Moderate"
            else:
                risk_level = "Low"
            
            # Calculate average confidence for risk predictions
            avg_confidence = np.mean(prediction_proba[:, 1])
            
            # Generate overview
            overview = self._generate_overview(df_imputed, risk_count, total_count, risk_percentage)
            
            # Get feature contributions (for tree-based models)
            feature_contributions = self._get_feature_contributions(X_scaled)
            
            # Calculate average vital signs
            avg_vitals = self._calculate_avg_vitals(df_imputed)
            
            return {
                'overview': overview,
                'risk_level': risk_level,
                'predicted_condition': f"{risk_count}/{total_count} patients at risk ({risk_percentage:.1f}%)",
                'confidence': float(avg_confidence),
                'feature_contributions': feature_contributions,
                'patient_count': total_count,
                'avg_vital_signs': avg_vitals
            }
            
        except Exception as e:
            logger.error(f"Prediction error: {e}")
            raise
    
    def _generate_overview(self, df: pd.DataFrame, risk_count: int, total_count: int, risk_percentage: float) -> str:
        """Generate a human-readable overview of the analysis."""
        if risk_percentage >= 70:
            risk_desc = "high risk"
            concern_level = "significant concern"
        elif risk_percentage >= 30:
            risk_desc = "moderate risk"
            concern_level = "moderate concern"
        else:
            risk_desc = "low risk"
            concern_level = "minimal concern"
        
        overview = f"Analysis of {total_count} patient records shows {risk_desc} health indicators. "
        overview += f"{risk_count} patients ({risk_percentage:.1f}%) show elevated risk factors, "
        overview += f"indicating {concern_level} for the analyzed population. "
        
        # Add insights about vital signs
        if 'heart_rate' in df.columns:
            avg_hr = df['heart_rate'].mean()
            if avg_hr > 100:
                overview += "Average heart rate is elevated (tachycardia). "
            elif avg_hr < 60:
                overview += "Average heart rate is low (bradycardia). "
        
        if 'systolic_bp' in df.columns and 'diastolic_bp' in df.columns:
            avg_sys = df['systolic_bp'].mean()
            avg_dia = df['diastolic_bp'].mean()
            if avg_sys > 140 or avg_dia > 90:
                overview += "Blood pressure readings indicate hypertension risk. "
        
        return overview
    
    def _get_feature_contributions(self, X: pd.DataFrame) -> Optional[Dict]:
        """Get feature importance/contributions if available."""
        try:
            if hasattr(self.model, 'feature_importances_'):
                # For tree-based models
                importances = self.model.feature_importances_
                feature_names = X.columns.tolist()
                
                contributions = dict(zip(feature_names, importances.tolist()))
                # Sort by importance
                contributions = dict(sorted(contributions.items(), 
                                          key=lambda x: x[1], reverse=True))
                return contributions
            
            elif hasattr(self.model, 'coef_'):
                # For linear models
                coefficients = np.abs(self.model.coef_[0])
                feature_names = X.columns.tolist()
                
                contributions = dict(zip(feature_names, coefficients.tolist()))
                # Sort by absolute coefficient value
                contributions = dict(sorted(contributions.items(), 
                                          key=lambda x: x[1], reverse=True))
                return contributions
            
        except Exception as e:
            logger.warning(f"Could not extract feature contributions: {e}")
        
        return None
    
    def _calculate_avg_vitals(self, df: pd.DataFrame) -> Dict:
        """Calculate average vital signs for display."""
        avg_vitals = {}
        
        vital_mapping = {
            'heart_rate': 'Heart Rate (bpm)',
            'systolic_bp': 'Systolic BP (mmHg)',
            'diastolic_bp': 'Diastolic BP (mmHg)',
            'temperature': 'Temperature (°C)',
            'spo2': 'SpO2 (%)',
            'respiratory_rate': 'Respiratory Rate (breaths/min)'
        }
        
        for col, display_name in vital_mapping.items():
            if col in df.columns:
                avg_vitals[display_name] = round(df[col].mean(), 2)
        
        return avg_vitals
    
    def get_template_info(self) -> Dict:
        """Get CSV template information for the frontend."""
        if not self.feature_schema:
            # Default template if schema not available
            return {
                'required_columns': [
                    'heart_rate', 'systolic_bp', 'diastolic_bp', 
                    'temperature', 'spo2', 'respiratory_rate'
                ],
                'column_types': {
                    'heart_rate': 'float64',
                    'systolic_bp': 'float64',
                    'diastolic_bp': 'float64',
                    'temperature': 'float64',
                    'spo2': 'float64',
                    'respiratory_rate': 'float64'
                },
                'sample_data': [
                    {
                        'heart_rate': 72.0,
                        'systolic_bp': 120.0,
                        'diastolic_bp': 80.0,
                        'temperature': 36.5,
                        'spo2': 98.0,
                        'respiratory_rate': 16.0
                    },
                    {
                        'heart_rate': 85.0,
                        'systolic_bp': 140.0,
                        'diastolic_bp': 90.0,
                        'temperature': 37.2,
                        'spo2': 95.0,
                        'respiratory_rate': 18.0
                    }
                ],
                'feature_ranges': {}
            }
        
        # Generate sample data based on feature ranges
        sample_data = []
        required_cols = self.feature_schema['required_columns']
        feature_ranges = self.feature_schema.get('feature_ranges', {})
        
        for i in range(2):
            sample_row = {}
            for col in required_cols:
                if col in feature_ranges:
                    # Use mean as sample value, add some variation
                    mean_val = feature_ranges[col]['mean']
                    variation = mean_val * 0.1 * (1 if i == 0 else -1)
                    sample_row[col] = round(mean_val + variation, 2)
                else:
                    # Default values
                    defaults = {
                        'heart_rate': 75.0,
                        'systolic_bp': 120.0,
                        'diastolic_bp': 80.0,
                        'temperature': 36.8,
                        'spo2': 98.0,
                        'respiratory_rate': 16.0
                    }
                    sample_row[col] = defaults.get(col, 0.0)
            
            sample_data.append(sample_row)
        
        return {
            'required_columns': required_cols,
            'column_types': self.feature_schema['column_types'],
            'sample_data': sample_data,
            'feature_ranges': feature_ranges
        }