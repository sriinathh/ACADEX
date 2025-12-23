import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const API_BASE = 'http://localhost:5000/api';

export default function PlainTextHallTicket() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [studentData, setStudentData] = useState(null);
  const [qrCode, setQrCode] = useState('');
  const [qrText, setQrText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchHallTicket();
  }, []);

  const fetchHallTicket = async () => {
    setLoading(true);
    setError('');
    
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_BASE}/simple-hallticket/my-ticket`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (res.data.success) {
        setStudentData(res.data.student);
        setQrCode(res.data.qrCode);
        setQrText(res.data.qrText);
      } else {
        setError(res.data.message || 'Failed to load hall ticket');
      }
    } catch (err) {
      console.error('Error:', err);
      setError(err.response?.data?.message || 'Failed to load hall ticket');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingText}>Loading Hall Ticket...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.errorBox}>
          <h2 style={styles.errorTitle}>Error</h2>
          <p style={styles.errorText}>{error}</p>
          <button style={styles.retryButton} onClick={fetchHallTicket}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.hallTicket}>
        {/* Header */}
        <div style={styles.header}>
          <h1 style={styles.headerTitle}>HALL TICKET</h1>
          <p style={styles.headerSubtitle}>Examination Admit Card</p>
        </div>

        {/* Content */}
        <div style={styles.content}>
          {/* Left Side - Student Details */}
          <div style={styles.leftSide}>
            <div style={styles.detailRow}>
              <span style={styles.label}>Name:</span>
              <span style={styles.value}>{studentData?.name}</span>
            </div>
            
            <div style={styles.detailRow}>
              <span style={styles.label}>Roll No:</span>
              <span style={styles.value}>{studentData?.rollNo}</span>
            </div>
            
            <div style={styles.detailRow}>
              <span style={styles.label}>Branch:</span>
              <span style={styles.value}>{studentData?.branch}</span>
            </div>
            
            <div style={styles.detailRow}>
              <span style={styles.label}>Year:</span>
              <span style={styles.value}>{studentData?.year}</span>
            </div>
            
            <div style={styles.detailRow}>
              <span style={styles.label}>Section:</span>
              <span style={styles.value}>{studentData?.section}</span>
            </div>
          </div>

          {/* Right Side - QR Code */}
          <div style={styles.rightSide}>
            {qrCode && (
              <div style={styles.qrContainer}>
                <img 
                  src={qrCode} 
                  alt="Hall Ticket QR Code" 
                  style={styles.qrImage}
                />
                <p style={styles.qrHint}>Scan with Google Scanner</p>
              </div>
            )}
          </div>
        </div>

        {/* QR Text Preview */}
        <div style={styles.qrTextPreview}>
          <p style={styles.qrTextLabel}>QR Content (Plain Text):</p>
          <pre style={styles.qrTextContent}>{qrText}</pre>
        </div>

        {/* Footer */}
        <div style={styles.footer}>
          <p style={styles.footerText}>
            This hall ticket is generated from the database.
            QR contains plain text readable by Google Scanner.
          </p>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#FFFFFF',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '20px',
    fontFamily: 'Arial, sans-serif'
  },
  loadingText: {
    fontSize: '18px',
    color: '#333'
  },
  errorBox: {
    textAlign: 'center',
    padding: '40px',
    backgroundColor: '#FFF',
    border: '2px solid #FF0000',
    borderRadius: '8px'
  },
  errorTitle: {
    color: '#FF0000',
    margin: '0 0 10px 0'
  },
  errorText: {
    color: '#333',
    margin: '0 0 20px 0'
  },
  retryButton: {
    padding: '10px 30px',
    backgroundColor: '#000',
    color: '#FFF',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '16px'
  },
  hallTicket: {
    backgroundColor: '#FFFFFF',
    border: '3px solid #000000',
    borderRadius: '0',
    width: '100%',
    maxWidth: '700px',
    overflow: 'hidden'
  },
  header: {
    backgroundColor: '#000000',
    color: '#FFFFFF',
    padding: '20px',
    textAlign: 'center'
  },
  headerTitle: {
    margin: '0',
    fontSize: '28px',
    fontWeight: 'bold',
    letterSpacing: '3px'
  },
  headerSubtitle: {
    margin: '5px 0 0 0',
    fontSize: '14px',
    opacity: '0.8'
  },
  content: {
    display: 'flex',
    padding: '30px',
    gap: '30px'
  },
  leftSide: {
    flex: '1'
  },
  detailRow: {
    display: 'flex',
    marginBottom: '15px',
    borderBottom: '1px solid #EEE',
    paddingBottom: '10px'
  },
  label: {
    fontWeight: 'bold',
    color: '#000000',
    width: '100px',
    fontSize: '16px'
  },
  value: {
    color: '#000000',
    fontSize: '16px',
    fontWeight: '500'
  },
  rightSide: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  qrContainer: {
    textAlign: 'center',
    padding: '15px',
    border: '2px solid #000',
    backgroundColor: '#FFF'
  },
  qrImage: {
    width: '200px',
    height: '200px',
    display: 'block'
  },
  qrHint: {
    margin: '10px 0 0 0',
    fontSize: '12px',
    color: '#666'
  },
  qrTextPreview: {
    margin: '0 30px 20px 30px',
    padding: '15px',
    backgroundColor: '#F5F5F5',
    border: '1px solid #DDD'
  },
  qrTextLabel: {
    margin: '0 0 10px 0',
    fontSize: '12px',
    color: '#666',
    fontWeight: 'bold'
  },
  qrTextContent: {
    margin: '0',
    fontSize: '14px',
    color: '#000',
    fontFamily: 'monospace',
    whiteSpace: 'pre-wrap'
  },
  footer: {
    backgroundColor: '#F9F9F9',
    padding: '15px 30px',
    borderTop: '1px solid #EEE'
  },
  footerText: {
    margin: '0',
    fontSize: '12px',
    color: '#666',
    textAlign: 'center'
  }
};
