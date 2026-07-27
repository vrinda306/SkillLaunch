import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [editName, setEditName] = useState('');
  const [passwords, setPasswords] = useState({ current: '', newPass: '', confirm: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [section, setSection] = useState('view'); // 'view' | 'editName' | 'changePassword' | 'deleteAccount'
  const [deleteConfirm, setDeleteConfirm] = useState('');

  useEffect(() => {
    API.get('/auth/profile')
      .then(res => {
        setProfile(res.data.data);
        setEditName(res.data.data.name);
      })
      .catch(() => setError('Could not load profile'));
  }, []);

  const handleEditName = async () => {
    if (!editName.trim()) return setError('Name cannot be empty');
    try {
      await API.put('/auth/profile', { name: editName });
      setProfile(p => ({ ...p, name: editName }));
      setMessage('Name updated successfully!');
      setSection('view');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update name');
    }
  };

  const handleChangePassword = async () => {
    if (!passwords.current || !passwords.newPass || !passwords.confirm)
      return setError('All fields are required');
    if (passwords.newPass !== passwords.confirm)
      return setError('New passwords do not match');
    if (passwords.newPass.length < 6)
      return setError('Password must be at least 6 characters');
    try {
      await API.put('/auth/password', {
        currentPassword: passwords.current,
        newPassword: passwords.newPass,
      });
      setMessage('Password changed successfully!');
      setPasswords({ current: '', newPass: '', confirm: '' });
      setSection('view');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password');
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'DELETE') return setError('Type DELETE to confirm');
    try {
      await API.delete('/auth/profile');
      logout();
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete account');
    }
  };

  const roleColor = (r) => r === 'Admin' ? '#c0392b' : r === 'ContentProvider' ? '#0d7377' : '#1e3a5f';
  const roleLabel = (r) => r === 'ContentProvider' ? 'Content Provider' : r;

  const backToDashboard = () => {
    if (!user) return navigate('/login');
    if (user.role === 'Admin') navigate('/admin');
    else if (user.role === 'ContentProvider') navigate('/provider');
    else navigate('/learner');
  };

  return (
    <div style={styles.page}>
      {/* Top bar */}
      <div style={styles.topBar}>
        <button style={styles.backBtn} onClick={backToDashboard}>
          ← Back to Dashboard
        </button>
        <span style={styles.topTitle}>My Profile</span>
      </div>

      <div style={styles.wrapper}>
        {/* Toast messages */}
        {message && (
          <div style={styles.toast}>
            ✓ {message}
            <button style={styles.toastClose} onClick={() => setMessage('')}>×</button>
          </div>
        )}
        {error && (
          <div style={styles.errorToast}>
            {error}
            <button style={styles.toastClose} onClick={() => setError('')}>×</button>
          </div>
        )}

        {/* Profile card */}
        {profile && (
          <div style={styles.profileCard}>
            {/* Avatar */}
            <div style={styles.avatarWrap}>
              <div style={styles.avatar}>
                {profile.name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 style={styles.profileName}>{profile.name}</h2>
                <span style={{ ...styles.roleBadge, background: roleColor(profile.role) + '18', color: roleColor(profile.role) }}>
                  {roleLabel(profile.role)}
                </span>
              </div>
            </div>

            {/* Info rows */}
            <div style={styles.infoGrid}>
              <div style={styles.infoItem}>
                <span style={styles.infoLabel}>📧 Email</span>
                <span style={styles.infoValue}>{profile.email}</span>
              </div>
              <div style={styles.infoItem}>
                <span style={styles.infoLabel}>🎭 Role</span>
                <span style={styles.infoValue}>{roleLabel(profile.role)}</span>
              </div>
              <div style={styles.infoItem}>
                <span style={styles.infoLabel}>📅 Joined</span>
                <span style={styles.infoValue}>{new Date(profile.created_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
              </div>
            </div>

            {/* Action buttons */}
            <div style={styles.actionRow}>
              <button style={styles.actionBtn} onClick={() => setSection(section === 'editName' ? 'view' : 'editName')}>
                ✏️ Edit Name
              </button>
              <button style={styles.actionBtn} onClick={() => setSection(section === 'changePassword' ? 'view' : 'changePassword')}>
                🔑 Change Password
              </button>
              <button style={{ ...styles.actionBtn, ...styles.dangerBtn }} onClick={() => setSection(section === 'deleteAccount' ? 'view' : 'deleteAccount')}>
                🗑️ Delete Account
              </button>
            </div>
          </div>
        )}

        {/* EDIT NAME */}
        {section === 'editName' && (
          <div style={styles.sectionCard}>
            <h3 style={styles.sectionTitle}>Edit Name</h3>
            <div style={styles.field}>
              <label style={styles.label}>New Name</label>
              <input
                style={styles.input}
                value={editName}
                onChange={e => setEditName(e.target.value)}
                placeholder="Enter your new name"
              />
            </div>
            <div style={styles.btnRow}>
              <button style={styles.primaryBtn} onClick={handleEditName}>Save Name</button>
              <button style={styles.cancelBtn} onClick={() => setSection('view')}>Cancel</button>
            </div>
          </div>
        )}

        {/* CHANGE PASSWORD */}
        {section === 'changePassword' && (
          <div style={styles.sectionCard}>
            <h3 style={styles.sectionTitle}>Change Password</h3>
            {[
              { label: 'Current Password', key: 'current', placeholder: 'Enter current password' },
              { label: 'New Password', key: 'newPass', placeholder: 'Enter new password (min 6 chars)' },
              { label: 'Confirm New Password', key: 'confirm', placeholder: 'Re-enter new password' },
            ].map(({ label, key, placeholder }) => (
              <div style={styles.field} key={key}>
                <label style={styles.label}>{label}</label>
                <input
                  style={styles.input}
                  type="password"
                  placeholder={placeholder}
                  value={passwords[key]}
                  onChange={e => setPasswords({ ...passwords, [key]: e.target.value })}
                />
              </div>
            ))}
            <div style={styles.btnRow}>
              <button style={styles.primaryBtn} onClick={handleChangePassword}>Update Password</button>
              <button style={styles.cancelBtn} onClick={() => setSection('view')}>Cancel</button>
            </div>
          </div>
        )}

        {/* DELETE ACCOUNT */}
        {section === 'deleteAccount' && (
          <div style={{ ...styles.sectionCard, borderLeft: '4px solid #c0392b' }}>
            <h3 style={{ ...styles.sectionTitle, color: '#c0392b' }}>⚠️ Delete Account</h3>
            <p style={styles.deleteWarning}>
              This action is <strong>permanent</strong> and cannot be undone. All your data will be deleted.
            </p>
            <div style={styles.field}>
              <label style={styles.label}>Type <strong>DELETE</strong> to confirm</label>
              <input
                style={{ ...styles.input, borderColor: '#c0392b' }}
                value={deleteConfirm}
                onChange={e => setDeleteConfirm(e.target.value)}
                placeholder="Type DELETE here"
              />
            </div>
            <div style={styles.btnRow}>
              <button style={styles.deleteBtn} onClick={handleDeleteAccount}>Delete My Account</button>
              <button style={styles.cancelBtn} onClick={() => { setSection('view'); setDeleteConfirm(''); }}>Cancel</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', background: '#f0f4f8', fontFamily: 'Segoe UI, sans-serif' },
  topBar: { background: '#1e3a5f', padding: '16px 32px', display: 'flex', alignItems: 'center', gap: '20px' },
  backBtn: { background: 'transparent', border: '1px solid rgba(255,255,255,0.3)', color: '#fff', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' },
  topTitle: { color: '#fff', fontSize: '18px', fontWeight: '600' },
  wrapper: { maxWidth: '640px', margin: '40px auto', padding: '0 24px' },
  toast: { background: '#1a7f4b', color: '#fff', padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px' },
  errorToast: { background: '#fdecea', color: '#c0392b', padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px' },
  toastClose: { background: 'transparent', border: 'none', color: 'inherit', fontSize: '18px', cursor: 'pointer' },
  profileCard: { background: '#fff', borderRadius: '14px', padding: '32px', boxShadow: '0 2px 12px rgba(0,0,0,0.08)', marginBottom: '20px' },
  avatarWrap: { display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '28px' },
  avatar: { width: '72px', height: '72px', borderRadius: '50%', background: 'linear-gradient(135deg, #1e3a5f, #0d7377)', color: '#fff', fontSize: '28px', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  profileName: { margin: '0 0 8px', color: '#1e3a5f', fontSize: '22px' },
  roleBadge: { padding: '4px 12px', borderRadius: '20px', fontSize: '13px', fontWeight: '600' },
  infoGrid: { display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '28px' },
  infoItem: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: '#f7fafc', borderRadius: '8px' },
  infoLabel: { color: '#888', fontSize: '14px' },
  infoValue: { color: '#1e3a5f', fontSize: '14px', fontWeight: '600' },
  actionRow: { display: 'flex', gap: '10px', flexWrap: 'wrap' },
  actionBtn: { padding: '10px 18px', background: '#f0f4f8', color: '#1e3a5f', border: '1px solid #cbd5e0', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: '500' },
  dangerBtn: { background: '#fdecea', color: '#c0392b', border: '1px solid #fcc' },
  sectionCard: { background: '#fff', borderRadius: '12px', padding: '24px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', marginBottom: '16px', borderLeft: '4px solid #0d7377' },
  sectionTitle: { color: '#1e3a5f', fontSize: '18px', marginBottom: '20px' },
  field: { marginBottom: '16px' },
  label: { display: 'block', marginBottom: '6px', color: '#555', fontSize: '14px', fontWeight: '600' },
  input: { width: '100%', padding: '10px 12px', border: '1px solid #cbd5e0', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box' },
  btnRow: { display: 'flex', gap: '10px', marginTop: '8px' },
  primaryBtn: { padding: '10px 22px', background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: '600' },
  cancelBtn: { padding: '10px 22px', background: 'transparent', color: '#888', border: '1px solid #cbd5e0', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' },
  deleteBtn: { padding: '10px 22px', background: '#c0392b', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: '600' },
  deleteWarning: { color: '#666', fontSize: '14px', lineHeight: '1.6', marginBottom: '16px', background: '#fdecea', padding: '12px', borderRadius: '6px' },
};