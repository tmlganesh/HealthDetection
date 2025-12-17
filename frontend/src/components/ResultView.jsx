import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { formatUtils } from '../services/api';

const ResultView = ({ result, onBackToUpload }) => {
  if (!result) {
    return (
      <div className="card">
        <h2>📊 Analysis Results</h2>
        <p>No results to display.</p>
        <button className="btn btn-primary" onClick={onBackToUpload}>
          📤 Upload New Data
        </button>
      </div>
    );
  }

  const riskLevelFormatted = formatUtils.formatRiskLevel(result.risk_level);
  const vitalSignsData = formatUtils.formatVitalSigns(result.avg_vital_signs);

  // Prepare data for charts
  const riskData = [
    {
      name: 'Low Risk',
      value: result.risk_level === 'Low' ? 100 : 0,
      color: '#27ae60'
    },
    {
      name: 'Moderate Risk',
      value: result.risk_level === 'Moderate' ? 100 : 0,
      color: '#f39c12'
    },
    {
      name: 'High Risk',
      value: result.risk_level === 'High' ? 100 : 0,
      color: '#e74c3c'
    }
  ].filter(item => item.value > 0);

  // Feature contributions chart data
  const contributionsData = result.feature_contributions
    ? Object.entries(result.feature_contributions)
        .slice(0, 6) // Top 6 features
        .map(([feature, importance]) => ({
          feature: feature.replace('_', ' ').toUpperCase(),
          importance: (importance * 100).toFixed(1)
        }))
    : [];

  return (
    <div>
      {/* Header Card */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
          <div>
            <h2>📊 Health Risk Analysis Results</h2>
            <p style={{ color: '#7f8c8d', marginBottom: '1rem' }}>
              Analysis completed on {formatUtils.formatTimestamp(result.uploadTime)}
            </p>
            <p style={{ color: '#7f8c8d' }}>
              File: {result.filename} | Patients: {result.patient_count}
            </p>
          </div>
          <button className="btn btn-secondary" onClick={onBackToUpload}>
            📤 Upload New Data
          </button>
        </div>

        {/* Risk Level Display */}
        <div style={{ textAlign: 'center', margin: '2rem 0' }}>
          <h3 style={{ marginBottom: '1rem' }}>Overall Risk Assessment</h3>
          <div className={`${riskLevelFormatted.className}`} style={{ 
            display: 'inline-block', 
            fontSize: '1.5rem',
            padding: '1rem 2rem',
            borderRadius: '25px',
            margin: '1rem 0'
          }}>
            {riskLevelFormatted.text}
          </div>
          <div style={{ marginTop: '1rem' }}>
            <strong>Confidence:</strong> {formatUtils.formatPercentage(result.confidence)}
          </div>
        </div>

        {/* Overview */}
        <div style={{ background: '#f8f9fa', padding: '1.5rem', borderRadius: '8px', margin: '2rem 0' }}>
          <h3 style={{ marginBottom: '1rem' }}>📝 Analysis Overview</h3>
          <p style={{ lineHeight: '1.6', margin: 0 }}>{result.overview}</p>
        </div>

        {/* Predicted Condition */}
        <div style={{ background: '#e8f4fd', padding: '1.5rem', borderRadius: '8px', margin: '2rem 0' }}>
          <h3 style={{ marginBottom: '1rem', color: '#2980b9' }}>🎯 Prediction Summary</h3>
          <p style={{ lineHeight: '1.6', margin: 0, fontSize: '1.1rem' }}>{result.predicted_condition}</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-2">
        {/* Vital Signs Chart */}
        <div className="card">
          <h3>📈 Average Vital Signs</h3>
          {vitalSignsData.length > 0 ? (
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={vitalSignsData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="label" 
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#3498db" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p>No vital signs data available for visualization.</p>
          )}
        </div>

        {/* Risk Distribution */}
        <div className="card">
          <h3>🎯 Risk Level</h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={riskData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={120}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}%`}
                >
                  {riskData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Feature Contributions */}
      {contributionsData.length > 0 && (
        <div className="card">
          <h3>🔍 Feature Importance</h3>
          <p style={{ color: '#7f8c8d', marginBottom: '1rem' }}>
            Factors that most influenced the risk prediction (higher values indicate greater impact)
          </p>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={contributionsData} layout="horizontal">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="feature" type="category" width={100} />
                <Tooltip />
                <Bar dataKey="importance" fill="#e74c3c" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Detailed Metrics */}
      <div className="card">
        <h3>📋 Detailed Metrics</h3>
        <div className="grid grid-3">
          <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
            <h4 style={{ color: '#2c3e50', marginBottom: '0.5rem' }}>Patients Analyzed</h4>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#3498db' }}>
              {result.patient_count}
            </div>
          </div>
          
          <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
            <h4 style={{ color: '#2c3e50', marginBottom: '0.5rem' }}>Risk Level</h4>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
              <span className={riskLevelFormatted.className}>
                {result.risk_level}
              </span>
            </div>
          </div>
          
          <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
            <h4 style={{ color: '#2c3e50', marginBottom: '0.5rem' }}>Confidence</h4>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#27ae60' }}>
              {formatUtils.formatPercentage(result.confidence)}
            </div>
          </div>
        </div>
      </div>

      {/* Vital Signs Details */}
      {vitalSignsData.length > 0 && (
        <div className="card">
          <h3>🩺 Vital Signs Summary</h3>
          <div className="grid grid-3">
            {vitalSignsData.map((vital, index) => (
              <div key={index} style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
                <h4 style={{ color: '#2c3e50', marginBottom: '0.5rem' }}>{vital.label}</h4>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#34495e' }}>
                  {vital.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="card" style={{ textAlign: 'center' }}>
        <h3>🚀 Next Steps</h3>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1rem' }}>
          <button className="btn btn-primary" onClick={onBackToUpload}>
            📤 Analyze More Data
          </button>
          <button 
            className="btn btn-secondary"
            onClick={() => window.print()}
          >
            🖨️ Print Report
          </button>
        </div>
        
        <div style={{ marginTop: '2rem', padding: '1rem', background: '#fff3cd', borderRadius: '8px' }}>
          <p style={{ margin: 0, color: '#856404' }}>
            <strong>⚠️ Important:</strong> This analysis is for educational and research purposes only. 
            Always consult qualified healthcare professionals for medical decisions and diagnosis.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ResultView;