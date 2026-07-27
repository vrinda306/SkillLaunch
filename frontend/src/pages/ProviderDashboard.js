import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import API from '../utils/api';
import Chatbot from '../components/Chatbot';

export default function ProviderDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('upload');
  const [myContent, setMyContent] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', type: 'Journey', file_url: '' });
  const [selectedFile, setSelectedFile] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Q&A state
  const [questions, setQuestions] = useState([]);
  const [replyText, setReplyText] = useState({});
  const [replyLoading, setReplyLoading] = useState({});
  const [qaFilter, setQaFilter] = useState('all');

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [c, n] = await Promise.all([API.get('/content/mine'), API.get('/notifications')]);
      setMyContent(c.data.data);
      setNotifications(n.data.data);
    } catch (err) { console.error(err); }
  };

  const fetchMyQuestions = async () => {
    try {
      const res = await API.get('/questions/mine');
      setQuestions(res.data.data);
    } catch (err) { console.error(err); }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setLoading(true); setError(''); setMessage('');
    try {
      const payload = new FormData();
      payload.append('title', form.title);
      payload.append('description', form.description);
      payload.append('type', form.type);
      if (form.file_url)   payload.append('file_url', form.file_url);
      if (selectedFile)    payload.append('file', selectedFile);
      await API.post('/content/upload', payload, { headers: { 'Content-Type': 'multipart/form-data' } });
      setMessage('Content uploaded successfully! Awaiting admin approval.');
      setForm({ title: '', description: '', type: 'Journey', file_url: '' });
      setSelectedFile(null);
      if (e.target?.reset) e.target.reset();
      fetchData();
    } catch (err) { setError(err.response?.data?.message || 'Upload failed'); }
    setLoading(false);
  };

  const deleteContent = async (id) => {
    if (!window.confirm('Delete this content?')) return;
    try { await API.delete(`/content/${id}`); setMessage('Content deleted'); fetchData(); }
    catch (err) { setError('Delete failed'); }
  };

  const submitReply = async (question_id) => {
    const reply = replyText[question_id]?.trim();
    if (!reply) return;
    setReplyLoading(prev => ({ ...prev, [question_id]: true }));
    try {
      await API.put(`/questions/${question_id}/reply`, { reply });
      setMessage('Reply sent!');
      setReplyText(prev => ({ ...prev, [question_id]: '' }));
      await fetchMyQuestions();
    } catch (err) { setError(err.response?.data?.message || 'Failed to send reply'); }
    setReplyLoading(prev => ({ ...prev, [question_id]: false }));
  };

  const filteredQuestions = questions.filter(q => {
    if (qaFilter === 'unanswered') return !q.reply;
    if (qaFilter === 'answered')   return !!q.reply;
    if (qaFilter === 'flagged')    return !!q.is_flagged;
    return true;
  });

  const handleLogout  = () => { logout(); navigate('/login'); };
  const statusColor   = (s) => s === 'Approved' ? '#1a7f4b' : s === 'Rejected' ? '#c0392b' : '#e07b39';
  const unread        = notifications.filter(n => !n.is_read).length;
  const unanswered    = questions.filter(q => !q.reply).length;
  const flaggedCount  = questions.filter(q => q.is_flagged).length;

  // Helper: avoids mixing border shorthand + borderLeft which causes React warning
  const questionBorderStyle = (q) => ({
    borderTop: 'none',
    borderRight: 'none',
    borderBottom: 'none',
    borderLeft: q.is_flagged ? '3px solid #f39c12' : q.reply ? '3px solid #1a7f4b' : '3px solid #e07b39',
  });

  const notifBorderStyle = (n) => ({
    borderTop: 'none',
    borderRight: 'none',
    borderBottom: 'none',
    borderLeft: n.message?.includes('question') ? '3px solid #0d7377'
              : n.message?.includes('flagged')  ? '3px solid #f39c12'
              : '3px solid #0d7377',
  });

  return (
    <div style={styles.container}>
      {/* ── SIDEBAR ── */}
      <div style={styles.sidebar}>
        <div style={styles.sidebarHeader}>
          <h2 style={styles.sidebarLogo}>SkillLaunch</h2>
          <p style={styles.sidebarRole}>Content Provider</p>
        </div>
        <nav>
          {[
            ['upload',        'Upload Content'],
            ['mystuff',       'My Content'],
            ['qa',            `Q&A${unanswered > 0 ? ` (${unanswered})` : ''}`],
            ['notifications', `Notifications${unread > 0 ? ` (${unread})` : ''}`],
          ].map(([key, label]) => (
            <button key={key}
              style={{ ...styles.navBtn, ...(tab === key ? styles.navBtnActive : {}) }}
              onClick={() => { setTab(key); if (key === 'qa') fetchMyQuestions(); }}>
              {label}
            </button>
          ))}
        </nav>
        <div style={styles.sidebarFooter}>
          <button style={styles.profileBtn} onClick={() => navigate('/profile')}>
            <div style={styles.profileAvatar}>{user?.name?.charAt(0).toUpperCase()}</div>
            <div style={styles.profileInfo}>
              <p style={styles.userName}>{user?.name}</p>
              <p style={styles.profileHint}>View Profile →</p>
            </div>
          </button>
          <button style={styles.logoutBtn} onClick={handleLogout}>Logout</button>
        </div>
      </div>

      {/* ── MAIN ── */}
      <div style={styles.main}>
        {message && <div style={styles.toast}>{message}<button onClick={() => setMessage('')} style={styles.toastClose}>×</button></div>}
        {error   && <div style={styles.errorToast}>{error}<button onClick={() => setError('')}   style={styles.toastClose}>×</button></div>}

        {/* ── UPLOAD TAB ── */}
        {tab === 'upload' && (
          <div>
            <h2 style={styles.pageTitle}>Upload Content</h2>
            <div style={styles.card}>
              <form onSubmit={handleUpload}>
                <div style={styles.field}>
                  <label style={styles.label}>Title *</label>
                  <input style={styles.input} type="text" placeholder="e.g. My Google Interview Experience"
                    value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Description</label>
                  <textarea style={styles.textarea} rows={4} placeholder="Describe your content..."
                    value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Content Type *</label>
                  <select style={styles.input} value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                    <option value="Journey">Placement Journey</option>
                    <option value="StudyMaterial">Study Material</option>
                    <option value="CodingQuestion">Coding Question</option>
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>File / Resource URL</label>
                  <input style={styles.input} type="text" placeholder="https://drive.google.com/..."
                    value={form.file_url} onChange={e => setForm({ ...form, file_url: e.target.value })} />
                  <p style={styles.helperText}>You can paste a link, upload a file, or use both.</p>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Upload File</label>
                  <input style={styles.fileInput} type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.jpg,.jpeg,.png"
                    onChange={e => setSelectedFile(e.target.files?.[0] || null)} />
                  <p style={styles.helperText}>Allowed: PDF, DOC, DOCX, PPT, PPTX, TXT, JPG, PNG. Max 10MB.</p>
                  {selectedFile && <p style={styles.fileName}>Selected: {selectedFile.name}</p>}
                </div>
                <button style={styles.primaryBtn} type="submit" disabled={loading}>
                  {loading ? 'Uploading...' : 'Submit for Approval'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ── MY CONTENT TAB ── */}
        {tab === 'mystuff' && (
          <div>
            <h2 style={styles.pageTitle}>My Content</h2>
            {myContent.length === 0 && <p style={styles.empty}>You haven't uploaded anything yet.</p>}
            <div style={styles.grid}>
              {myContent.map(c => (
                <div key={c.content_id} style={styles.contentCard}>
                  <div style={styles.contentHeader}>
                    <span style={styles.typeBadge}>{c.type}</span>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      {(c.qa_enabled === false || c.qa_enabled === 0) && (
                        <span style={styles.qaOffChip}>Q&A Off</span>
                      )}
                      <span style={{ ...styles.statusBadge, color: statusColor(c.approval_status) }}>{c.approval_status}</span>
                    </div>
                  </div>
                  <h3 style={styles.contentTitle}>{c.title}</h3>
                  <p style={styles.contentDesc}>{c.description || 'No description'}</p>
                  {/* ── VIEW COUNT on provider's own content ── */}
                  <p style={styles.viewCount}>👁 {c.view_count || 0} view{c.view_count !== 1 ? 's' : ''}</p>
                  {c.file_url && <a href={c.file_url} target="_blank" rel="noreferrer" style={styles.link}>View Resource →</a>}
                  <div style={styles.contentFooter}>
                    <span style={styles.date}>{new Date(c.created_at).toLocaleDateString()}</span>
                    <button style={styles.deleteBtn} onClick={() => deleteContent(c.content_id)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Q&A TAB ── */}
        {tab === 'qa' && (
          <div>
            <h2 style={styles.pageTitle}>Questions & Answers</h2>

            {/* Stats */}
            <div style={styles.statsRow}>
              <div style={styles.statCard}>
                <div style={styles.statNum}>{questions.length}</div>
                <div style={styles.statLabel}>Total</div>
              </div>
              <div style={{ ...styles.statCard, borderTop: '3px solid #e07b39' }}>
                <div style={{ ...styles.statNum, color: '#e07b39' }}>{unanswered}</div>
                <div style={styles.statLabel}>Unanswered</div>
              </div>
              <div style={{ ...styles.statCard, borderTop: '3px solid #1a7f4b' }}>
                <div style={{ ...styles.statNum, color: '#1a7f4b' }}>{questions.length - unanswered}</div>
                <div style={styles.statLabel}>Answered</div>
              </div>
              {flaggedCount > 0 && (
                <div style={{ ...styles.statCard, borderTop: '3px solid #f39c12' }}>
                  <div style={{ ...styles.statNum, color: '#f39c12' }}>{flaggedCount}</div>
                  <div style={styles.statLabel}>Flagged</div>
                </div>
              )}
            </div>

            {/* Filter pills */}
            <div style={styles.filterRow}>
              {[['all', 'All'], ['unanswered', 'Unanswered'], ['answered', 'Answered'], ['flagged', '🚩 Flagged']].map(([val, label]) => (
                <button key={val}
                  style={{ ...styles.filterBtn, ...(qaFilter === val ? styles.filterBtnActive : {}) }}
                  onClick={() => setQaFilter(val)}>
                  {label}
                </button>
              ))}
            </div>

            {filteredQuestions.length === 0 && (
              <p style={styles.empty}>
                {qaFilter === 'unanswered' ? 'All caught up! No unanswered questions. 🎉' :
                 qaFilter === 'answered'   ? 'No answered questions yet.' :
                 qaFilter === 'flagged'    ? 'No flagged questions.' :
                 'No questions on your content yet.'}
              </p>
            )}

            {filteredQuestions.map(q => (
              <div key={q.question_id} style={{ ...styles.questionCard, ...questionBorderStyle(q) }}>
                {q.is_flagged && (
                  <div style={styles.flagBanner}>🚩 This question has been flagged by an admin for review</div>
                )}

                <div style={styles.questionHeader}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    <span style={styles.contentChip}>{q.content_title}</span>
                    <span style={styles.learnerName}>🙋 {q.learner_name}</span>
                    <span style={styles.questionTime}>{new Date(q.asked_at).toLocaleDateString()}</span>
                  </div>
                  <span style={{
                    padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: '600',
                    background: q.reply ? '#e8f5e9' : '#fff3e0',
                    color:      q.reply ? '#1a7f4b' : '#e07b39',
                  }}>
                    {q.reply ? '✓ Answered' : '⏳ Pending'}
                  </span>
                </div>

                <p style={styles.questionText}>{q.question}</p>

                {q.reply ? (
                  <div style={styles.replyBox}>
                    <span style={styles.replyLabel}>Your Reply</span>
                    <p style={styles.replyText}>{q.reply}</p>
                    {q.replied_at && <p style={styles.replyTime}>Replied {new Date(q.replied_at).toLocaleDateString()}</p>}
                  </div>
                ) : (
                  <div style={styles.replyForm}>
                    <textarea
                      style={styles.replyInput}
                      rows={2}
                      placeholder="Type your reply..."
                      value={replyText[q.question_id] || ''}
                      onChange={e => setReplyText(prev => ({ ...prev, [q.question_id]: e.target.value }))}
                    />
                    <button
                      style={{ ...styles.replyBtn, opacity: (replyLoading[q.question_id] || !replyText[q.question_id]?.trim()) ? 0.6 : 1 }}
                      onClick={() => submitReply(q.question_id)}
                      disabled={replyLoading[q.question_id] || !replyText[q.question_id]?.trim()}>
                      {replyLoading[q.question_id] ? 'Sending...' : 'Send Reply'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ── NOTIFICATIONS TAB ── */}
        {tab === 'notifications' && (
          <div>
            <h2 style={styles.pageTitle}>Notifications</h2>
            {notifications.length === 0 && <p style={styles.empty}>No notifications yet.</p>}
            {notifications.map(n => (
              <div key={n.notification_id}
                onClick={async () => {
                  await API.put('/notifications/read');
                  fetchData();
                  if (n.message?.toLowerCase().includes('question') && n.content_id) {
                    setTab('qa'); fetchMyQuestions();
                  }
                  if (n.message?.toLowerCase().includes('feedback') && n.content_id) {
                    navigate(`/content/${n.content_id}`);
                  }
                }}
                style={{
                  ...styles.notif,
                  ...notifBorderStyle(n),
                  opacity: n.is_read ? 0.6 : 1,
                  cursor: 'pointer',
                }}>
                <p style={styles.notifMsg}>{n.message}</p>
                <p style={styles.notifTime}>{new Date(n.created_at).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>
      <Chatbot />
    </div>
  );
}

const styles = {
  container: { display: 'flex', minHeight: '100vh', fontFamily: 'Segoe UI, sans-serif', background: '#f0f4f8' },
  sidebar: { width: '220px', background: '#1e3a5f', display: 'flex', flexDirection: 'column', position: 'fixed', height: '100vh' },
  sidebarHeader: { padding: '24px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)' },
  sidebarLogo: { color: '#fff', margin: 0, fontSize: '20px' },
  sidebarRole: { color: '#0d7377', margin: '4px 0 0', fontSize: '12px' },
  navBtn: { display: 'block', width: '100%', padding: '12px 16px', background: 'transparent', border: 'none', color: '#a0b4c8', textAlign: 'left', cursor: 'pointer', fontSize: '14px' },
  navBtnActive: { background: 'rgba(13,115,119,0.3)', color: '#fff', borderLeft: '3px solid #0d7377' },
  sidebarFooter: { marginTop: 'auto', padding: '16px', borderTop: '1px solid rgba(255,255,255,0.1)' },
  profileBtn: { display: 'flex', alignItems: 'center', gap: '10px', width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '10px', cursor: 'pointer', marginBottom: '10px', textAlign: 'left' },
  profileAvatar: { width: '36px', height: '36px', borderRadius: '50%', background: 'linear-gradient(135deg, #0d7377, #1e3a5f)', color: '#fff', fontSize: '16px', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  profileInfo: { overflow: 'hidden' },
  userName: { color: '#fff', fontSize: '13px', margin: 0, fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  profileHint: { color: '#0d7377', fontSize: '11px', margin: '2px 0 0' },
  logoutBtn: { width: '100%', padding: '8px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' },
  main: { marginLeft: '220px', padding: '32px', flex: 1 },
  pageTitle: { color: '#1e3a5f', marginBottom: '24px', fontSize: '24px' },
  card: { background: '#fff', padding: '28px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', maxWidth: '640px' },
  field: { marginBottom: '18px' },
  label: { display: 'block', marginBottom: '6px', color: '#555', fontSize: '14px', fontWeight: '600' },
  input: { width: '100%', padding: '10px 12px', border: '1px solid #cbd5e0', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box' },
  fileInput: { width: '100%', padding: '10px 0', fontSize: '14px', boxSizing: 'border-box' },
  textarea: { width: '100%', padding: '10px 12px', border: '1px solid #cbd5e0', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box', resize: 'vertical' },
  helperText: { margin: '6px 0 0', color: '#718096', fontSize: '12px' },
  fileName: { margin: '8px 0 0', color: '#1e3a5f', fontSize: '13px', fontWeight: '600' },
  primaryBtn: { padding: '11px 24px', background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '15px' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' },
  contentCard: { background: '#fff', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)' },
  contentHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' },
  typeBadge: { background: '#e8f0fe', color: '#1e3a5f', padding: '3px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: '600' },
  qaOffChip: { padding: '2px 8px', borderRadius: '10px', fontSize: '11px', background: '#fdecea', color: '#c0392b', fontWeight: '600' },
  statusBadge: { fontWeight: '600', fontSize: '13px' },
  contentTitle: { margin: '0 0 8px', color: '#1e3a5f', fontSize: '16px' },
  contentDesc: { color: '#666', fontSize: '13px', margin: '0 0 6px' },
  viewCount: { color: '#aaa', fontSize: '12px', margin: '0 0 8px' },
  link: { color: '#0d7377', fontSize: '13px', textDecoration: 'none' },
  contentFooter: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' },
  date: { color: '#aaa', fontSize: '12px' },
  deleteBtn: { padding: '4px 10px', background: '#fdecea', color: '#c0392b', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' },
  statsRow: { display: 'flex', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' },
  statCard: { background: '#fff', padding: '16px 24px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', minWidth: '110px', textAlign: 'center', borderTop: '3px solid #1e3a5f' },
  statNum: { fontSize: '28px', fontWeight: '700', color: '#1e3a5f' },
  statLabel: { color: '#888', fontSize: '12px', marginTop: '4px' },
  filterRow: { display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' },
  filterBtn: { padding: '7px 18px', border: '1px solid #cbd5e0', borderRadius: '20px', background: '#fff', color: '#555', cursor: 'pointer', fontSize: '13px' },
  filterBtnActive: { background: '#1e3a5f', color: '#fff', border: '1px solid #1e3a5f' },
  // questionCard has NO borderLeft here — applied via questionBorderStyle() to avoid React warning
  questionCard: { background: '#fff', padding: '18px 20px', borderRadius: '10px', boxShadow: '0 1px 6px rgba(0,0,0,0.07)', marginBottom: '14px' },
  flagBanner: { background: '#fff8e1', border: '1px solid #ffe082', borderRadius: '6px', padding: '6px 12px', fontSize: '12px', color: '#7d5a00', fontWeight: '600', marginBottom: '10px' },
  questionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' },
  contentChip: { background: '#e8f0fe', color: '#1e3a5f', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '600' },
  learnerName: { fontSize: '13px', color: '#555', fontWeight: '600' },
  questionTime: { color: '#aaa', fontSize: '12px' },
  questionText: { color: '#333', fontSize: '14px', margin: '0 0 12px', lineHeight: '1.5' },
  replyBox: { background: '#f0faf9', border: '1px solid #b2dfdb', borderRadius: '8px', padding: '12px 14px' },
  replyLabel: { fontSize: '12px', fontWeight: '700', color: '#0d7377', display: 'block', marginBottom: '6px' },
  replyText: { color: '#333', fontSize: '14px', margin: 0, lineHeight: '1.5' },
  replyTime: { color: '#aaa', fontSize: '11px', margin: '6px 0 0' },
  replyForm: { display: 'flex', gap: '10px', alignItems: 'flex-end' },
  replyInput: { flex: 1, padding: '8px 12px', border: '1px solid #cbd5e0', borderRadius: '6px', fontSize: '14px', resize: 'vertical', minHeight: '60px' },
  replyBtn: { padding: '10px 18px', background: '#0d7377', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', whiteSpace: 'nowrap' },
  // notif has NO borderLeft here — applied via notifBorderStyle() to avoid React warning
  notif: { background: '#fff', padding: '14px 18px', borderRadius: '8px', marginBottom: '8px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  notifMsg: { margin: 0, fontSize: '14px', color: '#333' },
  notifTime: { margin: '4px 0 0', fontSize: '12px', color: '#aaa' },
  empty: { color: '#aaa', fontSize: '14px' },
  toast: { background: '#1e3a5f', color: '#fff', padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  errorToast: { background: '#fdecea', color: '#c0392b', padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  toastClose: { background: 'transparent', border: 'none', color: 'inherit', fontSize: '18px', cursor: 'pointer' },
};