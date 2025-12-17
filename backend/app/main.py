"""
Health Risk Predictor - FastAPI Backend
Main application with prediction and template endpoints.
"""

import os
import json
import logging
from pathlib import Path
from typing import Optional
import pandas as pd
from fastapi import FastAPI, File, UploadFile, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import uvicorn

from app.ml.predict_model import HealthRiskPredictor
from app.ml.preprocess import preprocess_uploaded_csv

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Health Risk Predictor API",
    description="API for predicting health risks from vital signs data",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize ML predictor
predictor = None

@app.on_event("startup")
async def startup_event():
    """Initialize the ML predictor on startup."""
    global predictor
    try:
        model_path = os.getenv('MODEL_PATH', 'app/models')
        predictor = HealthRiskPredictor(model_path)
        logger.info("Health Risk Predictor initialized successfully")
    except Exception as e:
        logger.error(f"Failed to initialize predictor: {e}")
        predictor = None

# Pydantic models for API responses
class PredictionResponse(BaseModel):
    overview: str
    risk_level: str
    predicted_condition: str
    confidence: float
    feature_contributions: Optional[dict] = None
    patient_count: int
    avg_vital_signs: dict

class TemplateResponse(BaseModel):
    required_columns: list
    column_types: dict
    sample_data: list
    feature_ranges: dict

class ErrorResponse(BaseModel):
    error: str
    details: Optional[str] = None

@app.get("/")
async def root():
    """Root endpoint with API information."""
    return {
        "message": "Health Risk Predictor API",
        "version": "1.0.0",
        "endpoints": {
            "predict": "/api/predict",
            "template": "/api/template",
            "health": "/health"
        }
    }

@app.get("/health")
async def health_check():
    """Health check endpoint."""
    status = "healthy" if predictor is not None else "unhealthy"
    return {
        "status": status,
        "predictor_loaded": predictor is not None
    }

@app.get("/api/template", response_model=TemplateResponse)
async def get_csv_template():
    """Get CSV template with required columns and sample data."""
    try:
        if predictor is None:
            raise HTTPException(
                status_code=503,
                detail="Predictor not initialized. Please check if model files exist."
            )
        
        template_info = predictor.get_template_info()
        return TemplateResponse(**template_info)
        
    except Exception as e:
        logger.error(f"Error getting template: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/predict", response_model=PredictionResponse)
async def predict_health_risk(
    file: UploadFile = File(..., description="CSV file with vital signs data")
):
    """
    Predict health risk from uploaded CSV file.
    
    The CSV should contain columns for vital signs like:
    - heart_rate
    - systolic_bp
    - diastolic_bp
    - temperature
    - spo2 (optional)
    - respiratory_rate (optional)
    """
    try:
        if predictor is None:
            raise HTTPException(
                status_code=503,
                detail="Predictor not initialized. Please train the model first."
            )
        
        # Validate file type
        if not file.filename.lower().endswith('.csv'):
            raise HTTPException(
                status_code=400,
                detail="Only CSV files are supported"
            )
        
        # Read and validate CSV
        try:
            contents = await file.read()
            df = pd.read_csv(pd.io.common.StringIO(contents.decode('utf-8')))
        except Exception as e:
            raise HTTPException(
                status_code=400,
                detail=f"Error reading CSV file: {str(e)}"
            )
        
        if df.empty:
            raise HTTPException(
                status_code=400,
                detail="CSV file is empty"
            )
        
        # Preprocess the data
        try:
            processed_df = preprocess_uploaded_csv(df, predictor.feature_schema)
        except ValueError as e:
            raise HTTPException(
                status_code=400,
                detail=f"Data validation error: {str(e)}"
            )
        except Exception as e:
            raise HTTPException(
                status_code=400,
                detail=f"Data preprocessing error: {str(e)}"
            )
        
        # Make predictions
        try:
            prediction_result = predictor.predict_health_risk(processed_df)
            
            return PredictionResponse(**prediction_result)
            
        except Exception as e:
            logger.error(f"Prediction error: {e}")
            raise HTTPException(
                status_code=500,
                detail=f"Prediction failed: {str(e)}"
            )
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unexpected error in predict endpoint: {e}")
        raise HTTPException(
            status_code=500,
            detail="Internal server error occurred"
        )

@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    """Custom HTTP exception handler."""
    return JSONResponse(
        status_code=exc.status_code,
        content=ErrorResponse(
            error=exc.detail,
            details=f"Error occurred at {request.url}"
        ).dict()
    )

@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    """General exception handler for unexpected errors."""
    logger.error(f"Unexpected error: {exc}")
    return JSONResponse(
        status_code=500,
        content=ErrorResponse(
            error="Internal server error",
            details="An unexpected error occurred"
        ).dict()
    )

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )