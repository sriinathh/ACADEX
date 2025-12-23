/**
 * Hall Ticket Verification Page
 * PUBLIC - No login required
 * Opens when QR code is scanned with Google Lens
 */
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default function HallTicketVerify() {
  const { ticketId } = useParams();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!ticketId) {
      setError('No ticket ID provided');
      setLoading(false);
      return;
    }

    fetch(`${API_URL}/api/halltickets/verify/${ticketId}`)
      .then(res => res.json())
      .then(result => {
        if (result.success && result.valid) {
          setData(result.verification);
        } else {
          setError(result.message || 'Invalid Hall Ticket');
        }
      })
      .catch(err => {
        setError('Failed to verify hall ticket');
      })
      .finally(() => setLoading(false));
  }, [ticketId]);

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.spinner}></div>
          <p style={{ textAlign: 'center', color: '#666' }}>Verifying Hall Ticket...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.container}>
        <div style={{ ...styles.card, borderTop: '4px solid #ef4444' }}>
          <div style={styles.iconError}>✕</div>
          <h1 style={{ ...styles.title, color: '#ef4444' }}>Invalid Ticket</h1>
          <p style={styles.errorText}>{error}</p>
        </div>
      </div>
    );
  }

  const { student, exam, venue, status } = data;

  return (
    <div style={styles.container}>
      <div style={{ ...styles.card, borderTop: '4px solid #22c55e' }}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.iconSuccess}>✓</div>
          <h1 style={styles.title}>ACADEX</h1>
          <p style={styles.subtitle}>Hall Ticket Verification</p>
        </div>

        {/* Status Badge */}
        <div style={styles.statusBadge}>
          {status === 'VALID' ? '✓ VERIFIED' : '✕ INVALID'}
        </div>

        {/* Student Info */}
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>Student Details</h2>
          <div style={styles.row}>
            <span style={styles.label}>Name</span>
            <span style={styles.value}>{student?.name || 'N/A'}</span>
          </div>
          <div style={styles.row}>
            <span style={styles.label}>Student ID</span>
            <span style={styles.value}>{student?.id || 'N/A'}</span>
          </div>
          <div style={styles.row}>
            <span style={styles.label}>Email</span>
            <span style={styles.value}>{student?.email || 'N/A'}</span>
          </div>
          <div style={styles.row}>
            <span style={styles.label}>Department</span>
            <span style={styles.value}>{student?.department || 'N/A'}</span>
          </div>
        </div>

        {/* Exam Info */}
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>Exam Details</h2>
          <div style={styles.row}>
            <span style={styles.label}>Exam</span>
            <span style={styles.value}>{exam?.name || 'N/A'}</span>
          </div>
          <div style={styles.row}>
            <span style={styles.label}>Subject</span>
            <span style={styles.value}>{exam?.subject || 'N/A'}</span>
          </div>
          <div style={styles.row}>
            <span style={styles.label}>Date</span>
            <span style={styles.value}>
              {exam?.date ? new Date(exam.date).toLocaleDateString('en-IN', { 
                day: 'numeric', month: 'long', year: 'numeric' 
              }) : 'TBA'}
            </span>
          </div>
          <div style={styles.row}>
            <span style={styles.label}>Time</span>
            <span style={styles.value}>{exam?.time || 'As per schedule'}</span>
          </div>
        </div>

        {/* Venue */}
        <div style={styles.section}>
          <h2 style={styles.sectionTitle}>Venue</h2>
          <div style={styles.row}>
            <span style={styles.label}>Room</span>
            <span style={styles.value}>{venue?.room || 'TBA'}</span>
          </div>
          <div style={styles.row}>
            <span style={styles.label}>Building</span>
            <span style={styles.value}>{venue?.building || 'TBA'}</span>
          </div>
          <div style={styles.row}>
            <span style={styles.label}>Seat</span>
            <span style={styles.value}>{venue?.seat || 'TBA'}</span>
          </div>
        </div>

        {/* Ticket ID */}
        <div style={styles.footer}>
          <p>Ticket ID: <strong>{data?.ticketId}</strong></p>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    fontFamily: 'Arial, sans-serif'
  },
  card: {
    background: 'white',
    borderRadius: '16px',
    padding: '30px',
    maxWidth: '450px',
    width: '100%',
    boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
  },
  header: {
    textAlign: 'center',
    marginBottom: '20px'
  },
  iconSuccess: {
    width: '60px',
    height: '60px',
    background: '#22c55e',
    color: 'white',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '30px',
    margin: '0 auto 15px'
  },
  iconError: {
    width: '60px',
    height: '60px',
    background: '#ef4444',
    color: 'white',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '30px',
    margin: '0 auto 15px'
  },
  title: {
    margin: '0',
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#1e3a8a'
  },
  subtitle: {
    margin: '5px 0 0',
    color: '#666',
    fontSize: '14px'
  },
  statusBadge: {
    background: '#22c55e',
    color: 'white',
    padding: '10px 20px',
    borderRadius: '25px',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: '16px',
    marginBottom: '25px'
  },
  section: {
    marginBottom: '20px',
    padding: '15px',
    background: '#f8fafc',
    borderRadius: '10px'
  },
  sectionTitle: {
    margin: '0 0 12px 0',
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  row: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 0',
    borderBottom: '1px solid #e2e8f0'
  },
  label: {
    color: '#64748b',
    fontSize: '14px'
  },
  value: {
    color: '#1e293b',
    fontWeight: '600',
    fontSize: '14px'
  },
  footer: {
    textAlign: 'center',
    paddingTop: '15px',
    borderTop: '1px solid #e2e8f0',
    color: '#64748b',
    fontSize: '12px'
  },
  errorText: {
    textAlign: 'center',
    color: '#666',
    marginTop: '10px'
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '4px solid #e2e8f0',
    borderTop: '4px solid #667eea',
    borderRadius: '50%',
    margin: '0 auto 15px',
    animation: 'spin 1s linear infinite'
  }
};
