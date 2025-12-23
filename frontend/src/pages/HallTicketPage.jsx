import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

export default function HallTicketPage() {
  const [loading, setLoading] = useState(true);
  const [studentData, setStudentData] = useState(null);
  const [exams, setExams] = useState([]);
  const [qrCode, setQrCode] = useState('');
  const [qrText, setQrText] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [error, setError] = useState('');

  // Verification state
  const [verifyMode, setVerifyMode] = useState(false);
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    fetchHallTicket();
  }, []);

  const fetchHallTicket = async () => {
    setLoading(true);
    setError('');
    
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_BASE}/ticket/generate`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (res.data.success) {
        setStudentData(res.data.student);
        setExams(res.data.exams || []);
        setQrCode(res.data.qrCode);
        setQrText(res.data.qrText);
        setVerifyCode(res.data.verifyCode);
      } else {
        setError(res.data.message || 'Failed to generate hall ticket');
      }
    } catch (err) {
      console.error('Error:', err);
      setError(err.response?.data?.message || 'Failed to generate hall ticket');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!verifyInput.trim()) return;
    
    setVerifying(true);
    setVerifyResult(null);
    
    try {
      const res = await axios.post(`${API_BASE}/ticket/verify`, {
        qrText: verifyInput.includes('Name:') ? verifyInput : null,
        verifyCode: !verifyInput.includes('Name:') ? verifyInput : null,
        rollNo: verifyInput
      });
      
      setVerifyResult(res.data);
    } catch (err) {
      setVerifyResult({
        success: false,
        valid: false,
        message: err.response?.data?.message || 'Verification failed'
      });
    } finally {
      setVerifying(false);
    }
  };

  const printTicket = () => {
    window.print();
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loader}>
          <div style={styles.spinner}></div>
          <p>Generating Hall Ticket...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.errorBox}>
          <h2>❌ Error</h2>
          <p>{error}</p>
          <button style={styles.btn} onClick={fetchHallTicket}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Tab Toggle */}
      <div style={styles.tabContainer}>
        <button 
          style={{...styles.tab, ...(verifyMode ? {} : styles.activeTab)}}
          onClick={() => setVerifyMode(false)}
        >
          📄 My Hall Ticket
        </button>
        <button 
          style={{...styles.tab, ...(verifyMode ? styles.activeTab : {})}}
          onClick={() => setVerifyMode(true)}
        >
          ✓ Verify Ticket
        </button>
      </div>

      {!verifyMode ? (
        /* HALL TICKET VIEW */
        <div style={styles.ticketContainer} id="hall-ticket">
          <div style={styles.ticket}>
            {/* Header */}
            <div style={styles.header}>
              <h1 style={styles.title}>EXAMINATION HALL TICKET</h1>
              <p style={styles.subtitle}>Academic Year 2024-25</p>
            </div>

            {/* Main Content */}
            <div style={styles.content}>
              {/* Left - Student Info */}
              <div style={styles.infoSection}>
                <h3 style={styles.sectionTitle}>Student Information</h3>
                
                <div style={styles.infoGrid}>
                  <div style={styles.infoRow}>
                    <span style={styles.label}>Name</span>
                    <span style={styles.value}>{studentData?.name}</span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.label}>Roll No</span>
                    <span style={styles.value}>{studentData?.rollNo}</span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.label}>Branch</span>
                    <span style={styles.value}>{studentData?.branch}</span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.label}>Year</span>
                    <span style={styles.value}>{studentData?.year}</span>
                  </div>
                  <div style={styles.infoRow}>
                    <span style={styles.label}>Section</span>
                    <span style={styles.value}>{studentData?.section}</span>
                  </div>
                </div>

                {/* Verify Code Display */}
                <div style={styles.verifyCodeBox}>
                  <span style={styles.verifyLabel}>Verification Code:</span>
                  <span style={styles.verifyCodeValue}>{verifyCode}</span>
                </div>
              </div>

              {/* Right - QR Code */}
              <div style={styles.qrSection}>
                {qrCode && (
                  <>
                    <img src={qrCode} alt="Hall Ticket QR" style={styles.qrImage} />
                    <p style={styles.qrHint}>Scan with Google Scanner</p>
                  </>
                )}
              </div>
            </div>

            {/* Exam Schedule */}
            {exams.length > 0 && (
              <div style={styles.examSection}>
                <h3 style={styles.sectionTitle}>Upcoming Examinations</h3>
                <table style={styles.examTable}>
                  <thead>
                    <tr>
                      <th style={styles.th}>Subject</th>
                      <th style={styles.th}>Code</th>
                      <th style={styles.th}>Date</th>
                      <th style={styles.th}>Time</th>
                      <th style={styles.th}>Room</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exams.map((exam, idx) => (
                      <tr key={idx}>
                        <td style={styles.td}>{exam.title || exam.course}</td>
                        <td style={styles.td}>{exam.courseCode || '-'}</td>
                        <td style={styles.td}>
                          {exam.date ? new Date(exam.date).toLocaleDateString() : 'TBA'}
                        </td>
                        <td style={styles.td}>{exam.time || 'TBA'}</td>
                        <td style={styles.td}>{exam.room || 'TBA'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* QR Text Preview */}
            <div style={styles.qrTextPreview}>
              <p style={styles.previewLabel}>QR Content (Plain Text):</p>
              <pre style={styles.previewText}>{qrText}</pre>
            </div>

            {/* Footer */}
            <div style={styles.footer}>
              <p>This hall ticket is computer-generated and valid for examination.</p>
              <p>Verify authenticity by scanning QR code or using verify code.</p>
            </div>
          </div>

          {/* Print Button */}
          <button style={styles.printBtn} onClick={printTicket}>
            🖨️ Print Hall Ticket
          </button>
        </div>
      ) : (
        /* VERIFICATION VIEW */
        <div style={styles.verifyContainer}>
          <div style={styles.verifyCard}>
            <h2 style={styles.verifyTitle}>🔍 Verify Hall Ticket</h2>
            <p style={styles.verifyDesc}>
              Enter the QR text, Verification Code, or Roll Number to verify
            </p>
            
            <textarea
              style={styles.verifyTextarea}
              placeholder="Paste QR text here OR enter Roll Number / Verify Code"
              value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value)}
              rows={5}
            />
            
            <button 
              style={styles.verifyBtn} 
              onClick={handleVerify}
              disabled={verifying}
            >
              {verifying ? 'Verifying...' : '✓ Verify Now'}
            </button>

            {/* Verification Result */}
            {verifyResult && (
              <div style={{
                ...styles.resultBox,
                backgroundColor: verifyResult.valid ? '#E8F5E9' : '#FFEBEE',
                borderColor: verifyResult.valid ? '#4CAF50' : '#F44336'
              }}>
                <h3 style={{
                  color: verifyResult.valid ? '#2E7D32' : '#C62828',
                  margin: '0 0 10px 0'
                }}>
                  {verifyResult.valid ? '✓ VALID' : '✗ INVALID'}
                </h3>
                <p style={{margin: '0 0 15px 0'}}>{verifyResult.message}</p>
                
                {verifyResult.valid && verifyResult.student && (
                  <div style={styles.verifiedDetails}>
                    <div><strong>Name:</strong> {verifyResult.student.name}</div>
                    <div><strong>Roll No:</strong> {verifyResult.student.rollNo}</div>
                    <div><strong>Branch:</strong> {verifyResult.student.branch}</div>
                    <div><strong>Year:</strong> {verifyResult.student.year}</div>
                    <div><strong>Section:</strong> {verifyResult.student.section}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#F5F5F5',
    padding: '20px',
    fontFamily: 'Arial, sans-serif'
  },
  loader: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '60vh'
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '4px solid #EEE',
    borderTop: '4px solid #000',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
  errorBox: {
    textAlign: 'center',
    padding: '40px',
    backgroundColor: '#FFF',
    border: '2px solid #F44336',
    borderRadius: '8px',
    maxWidth: '400px',
    margin: '50px auto'
  },
  tabContainer: {
    display: 'flex',
    justifyContent: 'center',
    gap: '10px',
    marginBottom: '20px'
  },
  tab: {
    padding: '12px 30px',
    fontSize: '16px',
    border: '2px solid #000',
    backgroundColor: '#FFF',
    cursor: 'pointer',
    borderRadius: '4px'
  },
  activeTab: {
    backgroundColor: '#000',
    color: '#FFF'
  },
  ticketContainer: {
    maxWidth: '800px',
    margin: '0 auto'
  },
  ticket: {
    backgroundColor: '#FFF',
    border: '3px solid #000',
    overflow: 'hidden'
  },
  header: {
    backgroundColor: '#000',
    color: '#FFF',
    padding: '25px',
    textAlign: 'center'
  },
  title: {
    margin: '0',
    fontSize: '28px',
    fontWeight: 'bold',
    letterSpacing: '2px'
  },
  subtitle: {
    margin: '5px 0 0',
    fontSize: '14px',
    opacity: 0.8
  },
  content: {
    display: 'flex',
    padding: '30px',
    gap: '30px',
    flexWrap: 'wrap'
  },
  infoSection: {
    flex: '1',
    minWidth: '280px'
  },
  sectionTitle: {
    margin: '0 0 15px',
    fontSize: '18px',
    fontWeight: 'bold',
    borderBottom: '2px solid #000',
    paddingBottom: '8px'
  },
  infoGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  infoRow: {
    display: 'flex',
    borderBottom: '1px solid #EEE',
    paddingBottom: '8px'
  },
  label: {
    fontWeight: 'bold',
    width: '100px',
    color: '#333'
  },
  value: {
    color: '#000',
    fontWeight: '500'
  },
  verifyCodeBox: {
    marginTop: '20px',
    padding: '15px',
    backgroundColor: '#F0F0F0',
    border: '2px dashed #000',
    textAlign: 'center'
  },
  verifyLabel: {
    display: 'block',
    fontSize: '12px',
    color: '#666',
    marginBottom: '5px'
  },
  verifyCodeValue: {
    fontSize: '24px',
    fontWeight: 'bold',
    fontFamily: 'monospace',
    letterSpacing: '3px'
  },
  qrSection: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    border: '2px solid #000',
    backgroundColor: '#FFF'
  },
  qrImage: {
    width: '200px',
    height: '200px'
  },
  qrHint: {
    margin: '10px 0 0',
    fontSize: '12px',
    color: '#666'
  },
  examSection: {
    padding: '0 30px 20px'
  },
  examTable: {
    width: '100%',
    borderCollapse: 'collapse'
  },
  th: {
    padding: '12px',
    backgroundColor: '#000',
    color: '#FFF',
    textAlign: 'left',
    fontSize: '14px'
  },
  td: {
    padding: '12px',
    borderBottom: '1px solid #DDD',
    fontSize: '14px'
  },
  qrTextPreview: {
    margin: '20px 30px',
    padding: '15px',
    backgroundColor: '#F8F8F8',
    border: '1px solid #DDD'
  },
  previewLabel: {
    margin: '0 0 10px',
    fontSize: '12px',
    color: '#666',
    fontWeight: 'bold'
  },
  previewText: {
    margin: 0,
    fontSize: '12px',
    fontFamily: 'monospace',
    whiteSpace: 'pre-wrap',
    color: '#333'
  },
  footer: {
    backgroundColor: '#F5F5F5',
    padding: '15px 30px',
    textAlign: 'center',
    borderTop: '1px solid #DDD',
    fontSize: '12px',
    color: '#666'
  },
  printBtn: {
    display: 'block',
    width: '100%',
    padding: '15px',
    marginTop: '20px',
    backgroundColor: '#000',
    color: '#FFF',
    border: 'none',
    fontSize: '16px',
    cursor: 'pointer',
    borderRadius: '4px'
  },
  btn: {
    padding: '10px 30px',
    backgroundColor: '#000',
    color: '#FFF',
    border: 'none',
    cursor: 'pointer',
    borderRadius: '4px'
  },
  verifyContainer: {
    maxWidth: '500px',
    margin: '0 auto'
  },
  verifyCard: {
    backgroundColor: '#FFF',
    border: '3px solid #000',
    padding: '30px',
    textAlign: 'center'
  },
  verifyTitle: {
    margin: '0 0 10px',
    fontSize: '24px'
  },
  verifyDesc: {
    margin: '0 0 20px',
    color: '#666'
  },
  verifyTextarea: {
    width: '100%',
    padding: '15px',
    fontSize: '14px',
    border: '2px solid #000',
    borderRadius: '4px',
    resize: 'vertical',
    fontFamily: 'monospace',
    boxSizing: 'border-box'
  },
  verifyBtn: {
    width: '100%',
    padding: '15px',
    marginTop: '15px',
    backgroundColor: '#000',
    color: '#FFF',
    border: 'none',
    fontSize: '16px',
    cursor: 'pointer',
    borderRadius: '4px'
  },
  resultBox: {
    marginTop: '20px',
    padding: '20px',
    border: '2px solid',
    borderRadius: '4px',
    textAlign: 'left'
  },
  verifiedDetails: {
    backgroundColor: 'rgba(255,255,255,0.5)',
    padding: '15px',
    borderRadius: '4px',
    lineHeight: '1.8'
  }
};
