import React, { useState } from 'react';
import { formatUtils } from '../services/api';

const Dashboard = ({ history, onSelectResult, onClearHistory }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRisk, setFilterRisk] = useState('all');

  // Filter history based on search and risk level
  const filteredHistory = history.filter(item => {
    const matchesSearch = !searchTerm || 
      item.filename?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.predicted_condition?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRisk = filterRisk === 'all' || 
      item.risk_level?.toLowerCase() === filterRisk.toLowerCase();
    
    return matchesSearch && matchesRisk;
  });

  // Calculate statistics
  const stats = {
    total: history.length,
    highRisk: history.filter(item => item.risk_level === 'High').length,
    moderateRisk: history.filter(item => item.risk_level === 'Moderate').length,
    lowRisk: history.filter(item => item.risk_level === 'Low').length,
    totalPatients: history.reduce((sum, item) => sum + (item.patient_count || 0), 0)
  };

  const handleExportHistory = () => {
    if (history.length === 0) return;

    // Create CSV content from history
    const headers = [
      'Timestamp',
      'Filename',
      'Patient Count',
      'Risk Level',
      'Confidence',
      'Predicted Condition'
    ];

    const csvContent = [
      headers.join(','),
      ...history.map(item => [
        formatUtils.formatTimestamp(item.uploadTime || item.timestamp),
        item.filename || 'Unknown',
        item.patient_count || 0,
        item.risk_level || 'Unknown',
        formatUtils.formatPercentage(item.confidence || 0),
        `"${item.predicted_condition || 'N/A'}"`
      ].join(','))
    ].join('\n');

    // Download file
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `health_analysis_history_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div>
      {/* Dashboard Header */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2>📈 Analysis Dashboard</h2>
            <p>View and manage your health risk analysis history</p>
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            {history.length > 0 && (
              <>
                <button className="btn btn-secondary" onClick={handleExportHistory}>
                  📥 Export History
                </button>
                <button className="btn btn-danger" onClick={onClearHistory}>
                  🗑️ Clear History
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-2">
        <div className="card">
          <h3>📊 Analysis Statistics</h3>
          <div className="grid grid-2" style={{ gap: '1rem', marginTop: '1rem' }}>
            <div style={{ background: '#e8f4fd', padding: '1rem', borderRadius: '8px', textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#3498db' }}>
                {stats.total}
              </div>
              <div style={{ color: '#2980b9' }}>Total Analyses</div>
            </div>
            <div style={{ background: '#e8f6f3', padding: '1rem', borderRadius: '8px', textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#27ae60' }}>
                {stats.totalPatients}
              </div>
              <div style={{ color: '#229954' }}>Total Patients</div>
            </div>
          </div>
        </div>

        <div className="card">
          <h3>🎯 Risk Distribution</h3>
          <div style={{ marginTop: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span className="risk-high">High Risk</span>
              <span style={{ fontWeight: 'bold' }}>{stats.highRisk}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span className="risk-moderate">Moderate Risk</span>
              <span style={{ fontWeight: 'bold' }}>{stats.moderateRisk}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="risk-low">Low Risk</span>
              <span style={{ fontWeight: 'bold' }}>{stats.lowRisk}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      {history.length > 0 && (
        <div className="card">
          <h3>🔍 Filter Results</h3>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '1rem' }}>
            <div style={{ flex: 1 }}>
              <input
                type="text"
                className="form-control"
                placeholder="Search by filename or condition..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div>
              <select
                className="form-control"
                value={filterRisk}
                onChange={(e) => setFilterRisk(e.target.value)}
              >
                <option value="all">All Risk Levels</option>
                <option value="high">High Risk</option>
                <option value="moderate">Moderate Risk</option>
                <option value="low">Low Risk</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* History List */}
      <div className="card">
        <h3>📋 Analysis History</h3>
        
        {filteredHistory.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            {history.length === 0 ? (
              <>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📭</div>
                <h4>No analyses yet</h4>
                <p>Upload your first health data file to see results here.</p>
              </>
            ) : (
              <>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔍</div>
                <h4>No results match your filters</h4>
                <p>Try adjusting your search terms or risk level filter.</p>
              </>
            )}
          </div>
        ) : (
          <div style={{ marginTop: '1rem' }}>
            {filteredHistory.map((item, index) => {
              const riskFormatted = formatUtils.formatRiskLevel(item.risk_level);
              
              return (
                <div
                  key={item.id || index}
                  style={{
                    border: '1px solid #ecf0f1',
                    borderRadius: '8px',
                    padding: '1.5rem',
                    marginBottom: '1rem',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                  className="history-item"
                  onClick={() => onSelectResult(item)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#f8f9fa';
                    e.currentTarget.style.borderColor = '#3498db';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'white';
                    e.currentTarget.style.borderColor = '#ecf0f1';
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <h4 style={{ marginBottom: '0.5rem', color: '#2c3e50' }}>
                        📄 {item.filename || 'Unknown File'}
                      </h4>
                      <p style={{ color: '#7f8c8d', marginBottom: '0.5rem' }}>
                        {formatUtils.formatTimestamp(item.uploadTime || item.timestamp)}
                      </p>
                      <p style={{ marginBottom: '0.5rem' }}>
                        <strong>Patients:</strong> {item.patient_count || 0} | 
                        <strong> Confidence:</strong> {formatUtils.formatPercentage(item.confidence || 0)}
                      </p>
                      <p style={{ marginBottom: '0' }}>
                        {item.predicted_condition || 'No condition details'}
                      </p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className={riskFormatted.className} style={{ marginBottom: '0.5rem' }}>
                        {riskFormatted.text}
                      </div>
                      <small style={{ color: '#7f8c8d' }}>Click to view details</small>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      {history.length > 0 && (
        <div className="card">
          <h3>⚡ Quick Actions</h3>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button
              className="btn btn-primary"
              onClick={() => {
                const lastResult = history[0];
                if (lastResult) onSelectResult(lastResult);
              }}
            >
              📊 View Latest Analysis
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => {
                const highRiskItems = history.filter(item => item.risk_level === 'High');
                if (highRiskItems.length > 0) {
                  onSelectResult(highRiskItems[0]);
                }
              }}
              disabled={stats.highRisk === 0}
            >
              ⚠️ View High Risk Cases
            </button>
            <button className="btn btn-secondary" onClick={handleExportHistory}>
              📈 Generate Report
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;