"""
Health Risk Predictor - Data Preprocessing Module
Handles CSV validation and preprocessing for uploaded data.
"""

import pandas as pd
import numpy as np
from typing import Dict, List, Optional
import logging

logger = logging.getLogger(__name__)

def preprocess_uploaded_csv(df: pd.DataFrame, feature_schema: Optional[Dict] = None) -> pd.DataFrame:
    """
    Preprocess uploaded CSV data for prediction.
    
    Args:
        df: Raw DataFrame from uploaded CSV
        feature_schema: Schema containing required columns and types
        
    Returns:
        Preprocessed DataFrame ready for prediction
        
    Raises:
        ValueError: If validation fails
    """
    try:
        # Make a copy to avoid modifying original
        processed_df = df.copy()
        
        # Log initial state
        logger.info(f"Processing CSV with shape: {processed_df.shape}")
        logger.info(f"Columns: {list(processed_df.columns)}")
        
        # Column name mapping for flexibility
        column_mapping = _get_column_mapping()
        
        # Standardize column names
        processed_df = _standardize_column_names(processed_df, column_mapping)
        
        # Validate required columns
        if feature_schema:
            required_columns = feature_schema['required_columns']
            _validate_required_columns(processed_df, required_columns)
        else:
            # Minimum required columns
            min_required = ['heart_rate', 'systolic_bp', 'diastolic_bp']
            _validate_required_columns(processed_df, min_required)
        
        # Data type validation and conversion
        processed_df = _convert_data_types(processed_df)
        
        # Handle outliers and invalid values
        processed_df = _handle_outliers(processed_df)
        
        # Validate data ranges
        processed_df = _validate_data_ranges(processed_df)
        
        # Select only the required columns if schema is available
        if feature_schema:
            required_columns = feature_schema['required_columns']
            available_columns = [col for col in required_columns if col in processed_df.columns]
            processed_df = processed_df[available_columns]
        
        logger.info(f"Preprocessing complete. Final shape: {processed_df.shape}")
        return processed_df
        
    except Exception as e:
        logger.error(f"Preprocessing error: {e}")
        raise

def _get_column_mapping() -> Dict[str, str]:
    """Get mapping from various column names to standard names."""
    return {
        # Heart rate variations
        'heart_rate': 'heart_rate',
        'Heart Rate': 'heart_rate',
        'Heart_Rate': 'heart_rate',
        'Heart_Rate (bpm)': 'heart_rate',
        'hr': 'heart_rate',
        'HR': 'heart_rate',
        'pulse': 'heart_rate',
        'Pulse': 'heart_rate',
        
        # Blood pressure variations
        'systolic_bp': 'systolic_bp',
        'Systolic_BP': 'systolic_bp',
        'Systolic_BP (mmHg)': 'systolic_bp',
        'Systolic Blood Pressure': 'systolic_bp',
        'systolic': 'systolic_bp',
        'Systolic': 'systolic_bp',
        'sbp': 'systolic_bp',
        'SBP': 'systolic_bp',
        
        'diastolic_bp': 'diastolic_bp',
        'Diastolic_BP': 'diastolic_bp',
        'Diastolic_BP (mmHg)': 'diastolic_bp',
        'Diastolic Blood Pressure': 'diastolic_bp',
        'diastolic': 'diastolic_bp',
        'Diastolic': 'diastolic_bp',
        'dbp': 'diastolic_bp',
        'DBP': 'diastolic_bp',
        
        # Temperature variations
        'temperature': 'temperature',
        'Temperature': 'temperature',
        'Temperature (°C)': 'temperature',
        'Body Temperature': 'temperature',
        'temp': 'temperature',
        'Temp': 'temp',
        'body_temp': 'temperature',
        
        # SpO2 variations
        'spo2': 'spo2',
        'SpO2': 'spo2',
        'oxygen_saturation': 'spo2',
        'Oxygen Saturation': 'spo2',
        'O2_Sat': 'spo2',
        'oxygen_sat': 'spo2',
        
        # Respiratory rate variations
        'respiratory_rate': 'respiratory_rate',
        'Respiratory Rate': 'respiratory_rate',
        'Respiratory_Rate': 'respiratory_rate',
        'resp_rate': 'respiratory_rate',
        'RR': 'respiratory_rate',
        'rr': 'respiratory_rate',
        'breathing_rate': 'respiratory_rate',
        
        # Additional features
        'age': 'age',
        'Age': 'age',
        'weight': 'weight',
        'Weight': 'weight',
        'Weight (kg)': 'weight',
        'height': 'height',
        'Height': 'height',
        'Height (m)': 'height',
        'bmi': 'bmi',
        'BMI': 'bmi',
        'Derived_BMI': 'bmi'
    }

def _standardize_column_names(df: pd.DataFrame, column_mapping: Dict[str, str]) -> pd.DataFrame:
    """Standardize column names using the mapping."""
    rename_dict = {}
    
    for col in df.columns:
        if col in column_mapping:
            rename_dict[col] = column_mapping[col]
        else:
            # Try case-insensitive matching
            col_lower = col.lower().strip()
            for map_key, map_value in column_mapping.items():
                if col_lower == map_key.lower().strip():
                    rename_dict[col] = map_value
                    break
    
    if rename_dict:
        df = df.rename(columns=rename_dict)
        logger.info(f"Renamed columns: {rename_dict}")
    
    return df

def _validate_required_columns(df: pd.DataFrame, required_columns: List[str]):
    """Validate that required columns are present."""
    missing_columns = [col for col in required_columns if col not in df.columns]
    
    if missing_columns:
        available_cols = list(df.columns)
        error_msg = f"Missing required columns: {missing_columns}. "
        error_msg += f"Available columns: {available_cols}. "
        error_msg += "Please ensure your CSV contains the required vital signs data."
        raise ValueError(error_msg)

def _convert_data_types(df: pd.DataFrame) -> pd.DataFrame:
    """Convert columns to appropriate numeric types."""
    numeric_columns = [
        'heart_rate', 'systolic_bp', 'diastolic_bp', 'temperature',
        'spo2', 'respiratory_rate', 'age', 'weight', 'height', 'bmi'
    ]
    
    for col in numeric_columns:
        if col in df.columns:
            try:
                # Convert to numeric, errors='coerce' will set invalid values to NaN
                df[col] = pd.to_numeric(df[col], errors='coerce')
            except Exception as e:
                logger.warning(f"Could not convert {col} to numeric: {e}")
    
    return df

def _handle_outliers(df: pd.DataFrame) -> pd.DataFrame:
    """Handle outliers and obviously invalid values."""
    
    # Define reasonable ranges for vital signs
    ranges = {
        'heart_rate': (30, 200),  # Very wide range to accommodate various conditions
        'systolic_bp': (60, 250),
        'diastolic_bp': (30, 150),
        'temperature': (32.0, 42.0),  # In Celsius
        'spo2': (70, 100),  # Oxygen saturation percentage
        'respiratory_rate': (5, 50),
        'age': (0, 120),
        'weight': (0.5, 300),  # In kg
        'height': (0.3, 2.5),  # In meters
        'bmi': (10, 60)
    }
    
    for col, (min_val, max_val) in ranges.items():
        if col in df.columns:
            # Count outliers before handling
            outliers_mask = (df[col] < min_val) | (df[col] > max_val)
            outlier_count = outliers_mask.sum()
            
            if outlier_count > 0:
                logger.warning(f"Found {outlier_count} outliers in {col}")
                # Set outliers to NaN (will be handled by imputation later)
                df.loc[outliers_mask, col] = np.nan
    
    return df

def _validate_data_ranges(df: pd.DataFrame) -> pd.DataFrame:
    """Final validation of data ranges and consistency."""
    
    # Validate blood pressure consistency
    if 'systolic_bp' in df.columns and 'diastolic_bp' in df.columns:
        # Systolic should be higher than diastolic
        invalid_bp = df['systolic_bp'] <= df['diastolic_bp']
        invalid_bp_count = invalid_bp.sum()
        
        if invalid_bp_count > 0:
            logger.warning(f"Found {invalid_bp_count} records with invalid blood pressure readings")
            # Set both to NaN for these records
            df.loc[invalid_bp, ['systolic_bp', 'diastolic_bp']] = np.nan
    
    # Check for completely empty rows
    numeric_cols = df.select_dtypes(include=[np.number]).columns
    empty_rows = df[numeric_cols].isna().all(axis=1)
    empty_count = empty_rows.sum()
    
    if empty_count > 0:
        logger.warning(f"Removing {empty_count} completely empty rows")
        df = df[~empty_rows]
    
    # Check if we have any data left
    if len(df) == 0:
        raise ValueError("No valid data remaining after preprocessing")
    
    return df

def validate_csv_structure(df: pd.DataFrame) -> Dict[str, any]:
    """
    Validate CSV structure and return validation results.
    
    Returns:
        Dictionary with validation results and suggestions
    """
    results = {
        'is_valid': True,
        'errors': [],
        'warnings': [],
        'suggestions': [],
        'detected_columns': list(df.columns),
        'row_count': len(df)
    }
    
    # Check if DataFrame is empty
    if df.empty:
        results['is_valid'] = False
        results['errors'].append("CSV file is empty")
        return results
    
    # Check for standard vital signs columns
    column_mapping = _get_column_mapping()
    standard_columns = set(column_mapping.values())
    detected_standards = set()
    
    for col in df.columns:
        if col in column_mapping:
            detected_standards.add(column_mapping[col])
    
    # Minimum required for basic prediction
    min_required = {'heart_rate', 'systolic_bp', 'diastolic_bp'}
    missing_required = min_required - detected_standards
    
    if missing_required:
        results['warnings'].append(f"Missing recommended columns: {list(missing_required)}")
        results['suggestions'].append("Include heart rate and blood pressure for better predictions")
    
    # Check for completely non-numeric data
    numeric_cols = df.select_dtypes(include=[np.number]).columns
    if len(numeric_cols) == 0:
        # Try to convert some columns
        potential_numeric = []
        for col in df.columns:
            try:
                pd.to_numeric(df[col], errors='coerce')
                potential_numeric.append(col)
            except:
                pass
        
        if not potential_numeric:
            results['is_valid'] = False
            results['errors'].append("No numeric data detected. Please ensure vital signs are numeric values.")
    
    return results