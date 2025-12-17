import React, { useState } from 'react';
import UploadForm from './components/UploadForm';
import ResultView from './components/ResultView';
import Dashboard from './components/Dashboard';
import './App.css';

function App() {
  const [currentView, setCurrentView] = useState('upload');
  const [predictionResult, setPredictionResult] = useState(null);
  const [uploadHistory, setUploadHistory] = useState([]);

  const handlePredictionSuccess = (result) => {
    setPredictionResult(result);
    
    // Add to history
    const historyItem = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      result: result,
      filename: result.filename || 'Unknown file'
    };
    
    const updatedHistory = [historyItem, ...uploadHistory.slice(0, 9)]; // Keep last 10
    setUploadHistory(updatedHistory);
    
    // Save to localStorage
    localStorage.setItem('healthPredictionHistory', JSON.stringify(updatedHistory));
    
    setCurrentView('result');
  };

  const handleViewChange = (view) => {
    setCurrentView(view);
  };

  const loadHistoryFromStorage = () => {
    try {
      const stored = localStorage.getItem('healthPredictionHistory');
      if (stored) {
        const history = JSON.parse(stored);
        setUploadHistory(history);
      }
    } catch (error) {
      console.error('Error loading history from localStorage:', error);
    }
  };

  // Load history on component mount
  React.useEffect(() => {
    loadHistoryFromStorage();
  }, []);

  return (
    <div className="App">
      <header className="app-header">
        <div className="header-content">
          <h1>🏥 Health Risk Predictor</h1>
          <p>AI-powered health risk assessment from vital signs data</p>
        </div>
      </header>

      <nav className="navigation">
        <button 
          className={currentView === 'upload' ? 'nav-btn active' : 'nav-btn'}
          onClick={() => handleViewChange('upload')}
        >
          📤 Upload Data
        </button>
        <button 
          className={currentView === 'result' ? 'nav-btn active' : 'nav-btn'}
          onClick={() => handleViewChange('result')}
          disabled={!predictionResult}
        >
          📊 Results
        </button>
        <button 
          className={currentView === 'dashboard' ? 'nav-btn active' : 'nav-btn'}
          onClick={() => handleViewChange('dashboard')}
        >
          📈 Dashboard
        </button>
      </nav>

      <main className="main-content">
        {currentView === 'upload' && (
          <UploadForm onPredictionSuccess={handlePredictionSuccess} />
        )}
        
        {currentView === 'result' && predictionResult && (
          <ResultView 
            result={predictionResult}
            onBackToUpload={() => handleViewChange('upload')}
          />
        )}
        
        {currentView === 'dashboard' && (
          <Dashboard 
            history={uploadHistory}
            onSelectResult={(result) => {
              setPredictionResult(result);
              handleViewChange('result');
            }}
            onClearHistory={() => {
              setUploadHistory([]);
              localStorage.removeItem('healthPredictionHistory');
            }}
          />
        )}
      </main>

      <footer className="app-footer">
        <p>⚠️ This tool is for educational purposes only. Always consult healthcare professionals for medical decisions.</p>
      </footer>
    </div>
  );
}

export default App;