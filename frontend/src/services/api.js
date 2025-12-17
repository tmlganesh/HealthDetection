import axios from 'axios';

// API base URL - configurable via environment variable
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // 30 seconds timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log(`Making ${config.method?.toUpperCase()} request to ${config.url}`);
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error('Response error:', error);
    
    // Handle different error scenarios
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response;
      
      switch (status) {
        case 400:
          throw new Error(data.error || 'Invalid data provided');
        case 404:
          throw new Error('API endpoint not found');
        case 422:
          throw new Error(data.detail || 'Data validation failed');
        case 500:
          throw new Error('Server error occurred');
        case 503:
          throw new Error('Service unavailable. Please check if the model is trained.');
        default:
          throw new Error(data.error || `Server error: ${status}`);
      }
    } else if (error.request) {
      // Request made but no response received
      throw new Error('Cannot connect to server. Please check if the backend is running.');
    } else {
      // Something else happened
      throw new Error(error.message || 'An unexpected error occurred');
    }
  }
);

/**
 * Health prediction API functions
 */
export const healthAPI = {
  /**
   * Upload CSV file and get health risk prediction
   * @param {File} file - CSV file to upload
   * @returns {Promise<Object>} Prediction results
   */
  async predictHealthRisk(file) {
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await api.post('/api/predict', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      return {
        ...response.data,
        filename: file.name,
        uploadTime: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Prediction API error:', error);
      throw error;
    }
  },

  /**
   * Get CSV template information
   * @returns {Promise<Object>} Template information
   */
  async getTemplate() {
    try {
      const response = await api.get('/api/template');
      return response.data;
    } catch (error) {
      console.error('Template API error:', error);
      throw error;
    }
  },

  /**
   * Health check endpoint
   * @returns {Promise<Object>} Health status
   */
  async healthCheck() {
    try {
      const response = await api.get('/health');
      return response.data;
    } catch (error) {
      console.error('Health check error:', error);
      throw error;
    }
  },

  /**
   * Get API root information
   * @returns {Promise<Object>} API information
   */
  async getApiInfo() {
    try {
      const response = await api.get('/');
      return response.data;
    } catch (error) {
      console.error('API info error:', error);
      throw error;
    }
  },
};

/**
 * Utility functions for data validation
 */
export const validationUtils = {
  /**
   * Validate CSV file before upload
   * @param {File} file - File to validate
   * @returns {Object} Validation result
   */
  validateCSVFile(file) {
    const result = {
      isValid: true,
      errors: [],
      warnings: [],
    };

    // Check file type
    if (!file.name.toLowerCase().endsWith('.csv')) {
      result.isValid = false;
      result.errors.push('File must be a CSV file (.csv extension)');
    }

    // Check file size (limit to 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      result.isValid = false;
      result.errors.push('File size must be less than 10MB');
    }

    // Check if file is empty
    if (file.size === 0) {
      result.isValid = false;
      result.errors.push('File cannot be empty');
    }

    return result;
  },

  /**
   * Parse CSV content to check structure
   * @param {string} csvContent - CSV content as string
   * @returns {Object} Parsing result
   */
  parseCSVStructure(csvContent) {
    try {
      const lines = csvContent.trim().split('\n');
      
      if (lines.length < 2) {
        throw new Error('CSV must have at least a header row and one data row');
      }

      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
      const sampleRow = lines[1].split(',').map(cell => cell.trim().replace(/"/g, ''));

      return {
        isValid: true,
        headers,
        rowCount: lines.length - 1,
        sampleData: headers.reduce((obj, header, index) => {
          obj[header] = sampleRow[index] || '';
          return obj;
        }, {}),
      };
    } catch (error) {
      return {
        isValid: false,
        error: error.message,
      };
    }
  },
};

/**
 * Local storage utilities for managing upload history
 */
export const storageUtils = {
  /**
   * Save prediction result to local storage
   * @param {Object} result - Prediction result to save
   */
  savePredictionHistory(result) {
    try {
      const history = this.getPredictionHistory();
      const newItem = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        ...result,
      };
      
      const updatedHistory = [newItem, ...history.slice(0, 9)]; // Keep last 10
      localStorage.setItem('healthPredictionHistory', JSON.stringify(updatedHistory));
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
  },

  /**
   * Get prediction history from local storage
   * @returns {Array} Array of prediction results
   */
  getPredictionHistory() {
    try {
      const stored = localStorage.getItem('healthPredictionHistory');
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error reading from localStorage:', error);
      return [];
    }
  },

  /**
   * Clear prediction history
   */
  clearPredictionHistory() {
    try {
      localStorage.removeItem('healthPredictionHistory');
    } catch (error) {
      console.error('Error clearing localStorage:', error);
    }
  },
};

/**
 * Format utilities for displaying data
 */
export const formatUtils = {
  /**
   * Format timestamp for display
   * @param {string} timestamp - ISO timestamp string
   * @returns {string} Formatted date/time
   */
  formatTimestamp(timestamp) {
    try {
      const date = new Date(timestamp);
      return date.toLocaleString();
    } catch (error) {
      return 'Invalid date';
    }
  },

  /**
   * Format risk level with appropriate styling
   * @param {string} riskLevel - Risk level (High/Moderate/Low)
   * @returns {Object} Formatted risk level with className
   */
  formatRiskLevel(riskLevel) {
    const level = riskLevel?.toLowerCase();
    
    switch (level) {
      case 'high':
        return { text: 'High Risk', className: 'risk-high' };
      case 'moderate':
        return { text: 'Moderate Risk', className: 'risk-moderate' };
      case 'low':
        return { text: 'Low Risk', className: 'risk-low' };
      default:
        return { text: riskLevel || 'Unknown', className: '' };
    }
  },

  /**
   * Format percentage values
   * @param {number} value - Percentage value
   * @returns {string} Formatted percentage
   */
  formatPercentage(value) {
    if (typeof value !== 'number') return 'N/A';
    return `${(value * 100).toFixed(1)}%`;
  },

  /**
   * Format vital signs for display
   * @param {Object} vitals - Vital signs object
   * @returns {Array} Formatted vital signs array
   */
  formatVitalSigns(vitals) {
    if (!vitals || typeof vitals !== 'object') return [];
    
    return Object.entries(vitals).map(([key, value]) => ({
      label: key,
      value: typeof value === 'number' ? value.toFixed(1) : value,
    }));
  },
};

export default api;