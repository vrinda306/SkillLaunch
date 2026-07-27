import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Forgot password states
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotStep, setForgotStep] = useState('email'); // 'email' | 'reset'
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await API.post('/auth/login', form);
      login(res.data.user, res.data.token);
      const role = res.data.user.role;
      if (role === 'Admin') navigate('/admin');
      else if (role === 'ContentProvider') navigate('/provider');
      else navigate('/learner');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    }
    setLoading(false);
  };

  // Step 1: verify email exists
  const handleForgotEmail = async () => {
    if (!forgotEmail.trim()) return setForgotError('Please enter your email');
    setForgotLoading(true);
    setForgotError('');
    try {
      await API.post('/auth/forgot-password/verify', { email: forgotEmail });
      setForgotStep('reset');
      setForgotMsg('Email verified! Enter your new password below.');
    } catch (err) {
      setForgotError(err.response?.data?.message || 'Email not found');
    }
    setForgotLoading(false);
  };

  // Step 2: reset password
  const handleResetPassword = async () => {
    if (!newPassword || !confirmPassword) return setForgotError('Please fill all fields');
    if (newPassword.length < 6) return setForgotError('Password must be at least 6 characters');
    if (newPassword !== confirmPassword) return setForgotError('Passwords do not match');
    setForgotLoading(true);
    setForgotError('');
    try {
      await API.post('/auth/forgot-password/reset', { email: forgotEmail, newPassword });
      setForgotMsg('Password reset successful! You can now sign in.');
      setForgotStep('done');
    } catch (err) {
      setForgotError(err.response?.data?.message || 'Reset failed');
    }
    setForgotLoading(false);
  };

  const closeForgot = () => {
    setShowForgot(false);
    setForgotEmail('');
    setForgotStep('email');
    setNewPassword('');
    setConfirmPassword('');
    setForgotMsg('');
    setForgotError('');
  };

  return (
    <div style={styles.container}>

      {/* FORGOT PASSWORD MODAL */}
      {showForgot && (
        <div style={styles.modalOverlay} onClick={closeForgot}>
          <div style={styles.modal} onClick={e => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>Reset Password</h3>
              <button style={styles.modalClose} onClick={closeForgot}>✕</button>
            </div>

            {forgotMsg && <div style={styles.successMsg}>{forgotMsg}</div>}
            {forgotError && <div style={styles.errorMsg}>{forgotError}</div>}

            {/* Step 1: Enter email */}
            {forgotStep === 'email' && (
              <div>
                <p style={styles.modalSubtitle}>Enter your registered email address to reset your password.</p>
                <div style={styles.field}>
                  <label style={styles.label}>Email Address</label>
                  <input
                    style={styles.input}
                    type="email"
                    placeholder="you@example.com"
                    value={forgotEmail}
                    onChange={e => setForgotEmail(e.target.value)}
                  />
                </div>
                <button style={styles.button} onClick={handleForgotEmail} disabled={forgotLoading}>
                  {forgotLoading ? 'Verifying...' : 'Verify Email'}
                </button>
              </div>
            )}

            {/* Step 2: Enter new password */}
            {forgotStep === 'reset' && (
              <div>
                <div style={styles.field}>
                  <label style={styles.label}>New Password</label>
                  <input
                    style={styles.input}
                    type="password"
                    placeholder="Min 6 characters"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                  />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Confirm New Password</label>
                  <input
                    style={styles.input}
                    type="password"
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                  />
                </div>
                <button style={styles.button} onClick={handleResetPassword} disabled={forgotLoading}>
                  {forgotLoading ? 'Resetting...' : 'Reset Password'}
                </button>
              </div>
            )}

            {/* Step 3: Done */}
            {forgotStep === 'done' && (
              <button style={styles.button} onClick={closeForgot}>Back to Sign In</button>
            )}
          </div>
        </div>
      )}

      {/* LOGIN CARD */}
      <div style={styles.card}>
        <h1 style={styles.logo}>SkillLaunch</h1>
        <p style={styles.subtitle}>Placement Preparation Platform</p>
        <h2 style={styles.title}>Sign In</h2>
        {error && <div style={styles.error}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <div style={styles.field}>
            <label style={styles.label}>Email</label>
            <input style={styles.input} type="email" placeholder="you@example.com"
              value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <input style={styles.input} type="password" placeholder="••••••••"
              value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
          </div>
          {/* Forgot Password link */}
          <div style={{ textAlign: 'right', marginBottom: '8px' }}>
            <button
              type="button"
              style={styles.forgotLink}
              onClick={() => setShowForgot(true)}
            >
              Forgot Password?
            </button>
          </div>
          <button style={styles.button} type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <p style={styles.link}>Don't have an account? <Link to="/register">Register</Link></p>
      </div>
    </div>
  );
}

const styles = {
  container: { minHeight: '100vh', background: '#f0f4f8', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  card: { background: '#fff', padding: '40px', borderRadius: '12px', boxShadow: '0 4px 24px rgba(0,0,0,0.1)', width: '100%', maxWidth: '420px' },
  logo: { color: '#1e3a5f', margin: '0 0 4px', fontSize: '28px', textAlign: 'center' },
  subtitle: { color: '#0d7377', textAlign: 'center', margin: '0 0 24px', fontSize: '14px' },
  title: { color: '#333', marginBottom: '20px', fontSize: '20px' },
  error: { background: '#fdecea', color: '#c0392b', padding: '10px', borderRadius: '6px', marginBottom: '16px', fontSize: '14px' },
  field: { marginBottom: '16px' },
  label: { display: 'block', marginBottom: '6px', color: '#555', fontSize: '14px', fontWeight: '600' },
  input: { width: '100%', padding: '10px 12px', border: '1px solid #cbd5e0', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box', outline: 'none' },
  button: { width: '100%', padding: '12px', background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '16px', cursor: 'pointer', marginTop: '8px' },
  link: { textAlign: 'center', marginTop: '16px', fontSize: '14px', color: '#555' },
  forgotLink: { background: 'transparent', border: 'none', color: '#0d7377', fontSize: '13px', cursor: 'pointer', textDecoration: 'underline', padding: 0 },

  // Modal
  modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' },
  modal: { background: '#fff', borderRadius: '12px', padding: '28px', width: '100%', maxWidth: '400px', boxShadow: '0 8px 32px rgba(0,0,0,0.2)' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' },
  modalTitle: { color: '#1e3a5f', fontSize: '18px', margin: 0 },
  modalClose: { background: 'transparent', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#888' },
  modalSubtitle: { color: '#666', fontSize: '14px', marginBottom: '16px', lineHeight: '1.5' },
  successMsg: { background: '#d4edda', color: '#1a7f4b', padding: '10px', borderRadius: '6px', marginBottom: '14px', fontSize: '14px' },
  errorMsg: { background: '#fdecea', color: '#c0392b', padding: '10px', borderRadius: '6px', marginBottom: '14px', fontSize: '14px' },
};