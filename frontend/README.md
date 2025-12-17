# Frontend README

## React Health Risk Predictor Frontend

### Setup

1. **Install Dependencies**
```bash
npm install
```

2. **Start Development Server**
```bash
npm start
```

Runs on `http://localhost:3000`

### Components

- `UploadForm.jsx` - File upload and validation
- `ResultView.jsx` - Display analysis results
- `Dashboard.jsx` - History and statistics
- `services/api.js` - Backend communication

### Scripts

```bash
npm start      # Development server
npm build      # Production build
npm test       # Run tests
npm run lint   # ESLint check
```

### Configuration

Backend API URL in `services/api.js`:
```javascript
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';
```

### Dependencies

- React 18.2
- Recharts (charts)
- Axios (HTTP client)
- React Scripts (build tools)