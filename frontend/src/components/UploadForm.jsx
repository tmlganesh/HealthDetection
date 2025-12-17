import React, { useState, useRef } from 'react';
import { healthAPI, validationUtils } from '../services/api';

const UploadForm = ({ onPredictionSuccess }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [validationResult, setValidationResult] = useState(null);
  const [templateInfo, setTemplateInfo] = useState(null);
  const fileInputRef = useRef(null);

  // Load template info on component mount
  React.useEffect(() => {
    loadTemplate();
  }, []);

  const loadTemplate = async () => {
    try {
      const template = await healthAPI.getTemplate();
      setTemplateInfo(template);
    } catch (error) {
      console.error('Failed to load template:', error);
    }
  };

  const handleFileSelect = (selectedFile) => {
    setError(null);
    setValidationResult(null);

    if (!selectedFile) {
      setFile(null);
      return;
    }

    // Validate file
    const validation = validationUtils.validateCSVFile(selectedFile);
    setValidationResult(validation);

    if (validation.isValid) {
      setFile(selectedFile);
      // Read file content for preview
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target.result;
        const structure = validationUtils.parseCSVStructure(content);
        setValidationResult({
          ...validation,
          structure
        });
      };
      reader.readAsText(selectedFile);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    
    const droppedFiles = Array.from(e.dataTransfer.files);
    if (droppedFiles.length > 0) {
      handleFileSelect(droppedFiles[0]);
    }
  };

  const handleFileInputChange = (e) => {
    const selectedFile = e.target.files[0];
    handleFileSelect(selectedFile);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!file) {
      setError('Please select a CSV file');
      return;
    }

    if (validationResult && !validationResult.isValid) {
      setError('Please fix validation errors before uploading');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await healthAPI.predictHealthRisk(file);
      onPredictionSuccess(result);
      
      // Reset form
      setFile(null);
      setValidationResult(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    if (!templateInfo) return;

    // Create CSV content
    const headers = templateInfo.required_columns;
    const sampleData = templateInfo.sample_data || [];
    
    let csvContent = headers.join(',') + '\n';
    sampleData.forEach(row => {
      const values = headers.map(header => row[header] || '');
      csvContent += values.join(',') + '\n';
    });

    // Download file
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'health_data_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="card">
      <h2>📤 Upload Health Data</h2>
      <p>Upload a CSV file containing vital signs data for health risk analysis.</p>

      {/* Template Information */}
      {templateInfo && (
        <div className="form-group">
          <div className="status-message status-info">
            <strong>Required Columns:</strong> {templateInfo.required_columns.join(', ')}
            <br />
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={downloadTemplate}
              style={{ marginTop: '0.5rem' }}
            >
              📥 Download Template CSV
            </button>
          </div>
        </div>
      )}

      {/* File Upload Area */}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <div
            className={`upload-area ${dragOver ? 'dragover' : ''} ${
              validationResult && !validationResult.isValid ? 'error' : ''
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileInputChange}
              style={{ display: 'none' }}
            />
            
            {file ? (
              <div>
                <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>📄</div>
                <h3>{file.name}</h3>
                <p>Size: {(file.size / 1024).toFixed(1)} KB</p>
                <p>Click to select a different file or drag & drop here</p>
              </div>
            ) : (
              <div>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📤</div>
                <h3>Drop your CSV file here</h3>
                <p>or click to browse files</p>
                <p style={{ fontSize: '0.9rem', color: '#7f8c8d' }}>
                  Supported format: CSV files up to 10MB
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Validation Results */}
        {validationResult && (
          <div className="form-group">
            {validationResult.isValid ? (
              <div className="status-message status-success">
                ✅ File validation passed
                {validationResult.structure && (
                  <div style={{ marginTop: '0.5rem' }}>
                    <strong>Detected columns:</strong> {validationResult.structure.headers?.join(', ')}
                    <br />
                    <strong>Rows:</strong> {validationResult.structure.rowCount}
                  </div>
                )}
              </div>
            ) : (
              <div className="status-message status-error">
                ❌ Validation failed:
                <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
                  {validationResult.errors?.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="status-message status-error">
            ❌ {error}
          </div>
        )}

        {/* Submit Button */}
        <div className="form-group">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading || !file || (validationResult && !validationResult.isValid)}
            style={{ width: '100%' }}
          >
            {loading ? (
              <>
                <span className="loading-spinner"></span>
                Analyzing Data...
              </>
            ) : (
              '🔍 Analyze Health Risk'
            )}
          </button>
        </div>
      </form>

      {/* Instructions */}
      <div className="form-group">
        <h3>📋 Instructions</h3>
        <ul style={{ paddingLeft: '1.5rem' }}>
          <li>Upload a CSV file containing patient vital signs data</li>
          <li>Ensure your CSV includes the required columns shown above</li>
          <li>Data should contain numeric values for vital signs</li>
          <li>Multiple patient records can be included in the same file</li>
          <li>The system will analyze risk patterns across all patients</li>
        </ul>
      </div>

      {/* Sample Data Format */}
      {templateInfo && templateInfo.sample_data && (
        <div className="form-group">
          <h3>📊 Sample Data Format</h3>
          <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px', overflow: 'auto' }}>
            <table style={{ width: '100%', fontSize: '0.9rem' }}>
              <thead>
                <tr>
                  {templateInfo.required_columns.map(col => (
                    <th key={col} style={{ padding: '0.5rem', borderBottom: '1px solid #ddd' }}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {templateInfo.sample_data.slice(0, 2).map((row, index) => (
                  <tr key={index}>
                    {templateInfo.required_columns.map(col => (
                      <td key={col} style={{ padding: '0.5rem', borderBottom: '1px solid #eee' }}>
                        {row[col]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default UploadForm;