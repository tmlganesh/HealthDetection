# Health Risk Predictor

A full-stack AI-powered health risk prediction application that analyzes vital signs data to assess health risks. Built with React frontend and Python FastAPI backend.

## 🏥 Features

- **CSV Upload & Validation**: Upload vital signs data with real-time validation
- **AI Risk Assessment**: Machine learning models predict health risks from vital signs
- **Interactive Visualizations**: Charts and graphs showing vital signs and risk analysis
- **History Dashboard**: Track and manage previous analyses
- **Template Download**: Get sample CSV format for data uploads
- **Risk Categorization**: Classify patients into Low, Moderate, or High risk categories

## 🚀 Quick Start

### Prerequisites

- Python 3.10 or higher
- Node.js 16 or higher
- npm or yarn

### 1. Clone and Setup

```bash
# If you haven't already, navigate to the project directory
cd HealthDetection25
```

### 2. Train the Model (First Time Only)

```bash
# Install Python dependencies for training
pip install pandas numpy scikit-learn joblib

# Train the model using your datasets
python train.py
```

This will:
- Load and process datasets from `data_set_keggle/`
- Train multiple ML models (RandomForest, LogisticRegression)
- Save the best model to `backend/app/models/`
- Create feature schema and preprocessing components

### 3. Setup Backend

```bash
# Navigate to backend directory
cd backend

# Install dependencies
pip install -r requirements.txt

# Start the FastAPI server
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The backend will be available at: `http://localhost:8000`

### 4. Setup Frontend

```bash
# Open a new terminal and navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start the React development server
npm start
```

The frontend will be available at: `http://localhost:3000`

## 📊 Usage

### 1. Upload Health Data

1. Go to the "Upload Data" tab
2. Download the CSV template to see required format
3. Upload your CSV file with vital signs data
4. The system validates your data automatically

### 2. View Results

1. After upload, view comprehensive risk analysis
2. See risk level (Low/Moderate/High) with confidence scores
3. Analyze vital signs averages and feature importance
4. Review detailed predictions and recommendations

### 3. Dashboard

1. Track analysis history in the Dashboard tab
2. Filter by risk level or search by filename
3. Export analysis history as CSV
4. Quick access to previous results

## 📁 Project Structure

```
HealthDetection25/
│
├── data_set_keggle/              # Training datasets
│   ├── healthcare_iot_target_dataset.csv
│   ├── human_vital_signs_dataset_2024.csv
│   └── wearable_sports_health_dataset.csv
│
├── backend/                      # FastAPI backend
│   ├── app/
│   │   ├── main.py              # FastAPI application
│   │   ├── ml/
│   │   │   ├── predict_model.py # ML prediction logic
│   │   │   └── preprocess.py    # Data preprocessing
│   │   └── models/              # Saved models and schemas
│   │       ├── health_model.pkl
│   │       ├── scaler.pkl
│   │       └── feature_schema.json
│   └── requirements.txt
│
├── frontend/                     # React frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── UploadForm.jsx   # File upload component
│   │   │   ├── ResultView.jsx   # Results display
│   │   │   └── Dashboard.jsx    # History dashboard
│   │   ├── services/
│   │   │   └── api.js           # API communication
│   │   ├── App.js               # Main application
│   │   └── App.css              # Styling
│   ├── public/
│   └── package.json
│
└── train.py                     # Model training script
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the backend directory:

```bash
MODEL_PATH=app/models
API_HOST=0.0.0.0
API_PORT=8000
LOG_LEVEL=INFO
```

### Frontend Configuration

Update `frontend/src/services/api.js` if needed:

```javascript
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';
```

## 📈 Data Format

### Required CSV Columns

Your CSV file should contain these columns (case-insensitive):

- `heart_rate` - Heart rate in BPM
- `systolic_bp` - Systolic blood pressure in mmHg
- `diastolic_bp` - Diastolic blood pressure in mmHg
- `temperature` - Body temperature in Celsius
- `spo2` - Oxygen saturation percentage (optional)
- `respiratory_rate` - Breathing rate per minute (optional)

### Sample Data Format

```csv
heart_rate,systolic_bp,diastolic_bp,temperature,spo2,respiratory_rate
72,120,80,36.5,98,16
85,140,90,37.2,95,18
68,110,75,36.8,99,14
```

## 🔍 API Endpoints

### Backend API

- `GET /` - API information
- `GET /health` - Health check
- `GET /api/template` - Get CSV template information
- `POST /api/predict` - Upload CSV and get predictions

### Example API Usage

```bash
# Health check
curl http://localhost:8000/health

# Get template
curl http://localhost:8000/api/template

# Upload file for prediction
curl -X POST \
  http://localhost:8000/api/predict \
  -F "file=@your_data.csv"
```

## 🚨 Important Notes

### Dataset Column Adaptation

If your datasets have different column names, update the `feature_mapping` in `train.py`:

```python
self.feature_mapping = {
    'Your_Heart_Rate_Column': 'heart_rate',
    'Your_BP_Systolic_Column': 'systolic_bp',
    'Your_BP_Diastolic_Column': 'diastolic_bp',
    'Your_Temperature_Column': 'temperature',
    # Add your mappings here
}
```

### Model Retraining

To retrain with new data:

1. Add new CSV files to `data_set_keggle/`
2. Update column mappings if needed in `train.py`
3. Run `python train.py`
4. Restart the backend server

## 🛠️ Development

### Running Tests

```bash
# Backend tests
cd backend
pytest

# Frontend tests
cd frontend
npm test
```

### Building for Production

```bash
# Build frontend
cd frontend
npm run build

# The build files will be in frontend/build/
# Serve them with any static file server
```

## 📝 Troubleshooting

### Common Issues

1. **Model not found**: Run `python train.py` first
2. **CORS errors**: Check backend CORS configuration
3. **CSV validation fails**: Ensure column names match requirements
4. **Connection refused**: Verify backend is running on port 8000

### Debug Mode

Enable debug logging in backend:

```python
# In app/main.py
import logging
logging.basicConfig(level=logging.DEBUG)
```

## ⚠️ Disclaimer

This application is for **educational and research purposes only**. It should not be used for actual medical diagnosis or treatment decisions. Always consult qualified healthcare professionals for medical advice.

## 📄 License

This project is for educational use. Please ensure compliance with data privacy regulations when using real patient data.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For issues or questions:
1. Check the troubleshooting section
2. Review the API documentation
3. Ensure all dependencies are installed correctly
4. Verify dataset format matches requirements