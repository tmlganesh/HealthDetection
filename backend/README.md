# Backend README

## FastAPI Health Risk Predictor Backend

### Setup

1. **Install Dependencies**
```bash
pip install -r requirements.txt
```

2. **Train Model (First time)**
```bash
# From project root
python train.py
```

3. **Start Server**
```bash
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### API Endpoints

- `GET /` - API info
- `GET /health` - Health check
- `GET /api/template` - CSV template
- `POST /api/predict` - File upload and prediction

### Environment Variables

```bash
MODEL_PATH=app/models
API_HOST=0.0.0.0
API_PORT=8000
```

### Project Structure

```
backend/
├── app/
│   ├── main.py              # FastAPI app
│   ├── ml/
│   │   ├── predict_model.py # ML logic
│   │   └── preprocess.py    # Data preprocessing
│   └── models/              # Saved models
└── requirements.txt
```