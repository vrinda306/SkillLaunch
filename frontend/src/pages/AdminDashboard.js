import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import API from '../utils/api';
import Chatbot from '../components/Chatbot';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('content');
  const [content, setContent] = useState([]);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [announcement, setAnnouncement] = useState('');
  const [message, setMessage] = useState('');
  const [viewItem, setViewItem] = useState(null);

  // Q&A moderation state
  const [allQuestions, setAllQuestions] = useState([]);
  const [qaFilter, setQaFilter] = useState('all'); // 'all' | 'unanswered' | 'answered' | 'hidden'
  const [qaSearch, setQaSearch] = useState('');

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      const [c, u, r, n] = await Promise.all([
        API.get('/content/all'),
        API.get('/users'),
        API.get('/reports'),
        API.get('/notifications'),
      ]);
      setContent(c.data.data);
      setUsers(u.data.data);
      setReports(r.data.data);
      setNotifications(n.data.data);
    } catch (err) { console.error(err); }
  };

  const fetchAllQuestions = async () => {
    try {
      const res = await API.get('/questions/all');
      setAllQuestions(res.data.data);
    } catch (err) { console.error(err); }
  };

  const reviewContent = async (id, status) => {
    try {
      await API.put(`/content/${id}/review`, { status });
      setMessage(`Content ${status}`);
      setViewItem(null);
      fetchAll();
    } catch (err) { setMessage('Error updating content'); }
  };

  const toggleUser = async (id) => {
    try {
      await API.put(`/users/${id}/toggle`);
      fetchAll();
    } catch (err) { setMessage('Error updating user'); }
  };

  const deleteUser = async (id) => {
    if (!window.confirm('Delete this user?')) return;
    try {
      await API.delete(`/users/${id}`);
      fetchAll();
    } catch (err) { setMessage('Error deleting user'); }
  };

  const sendAnnouncement = async () => {
    if (!announcement.trim()) return;
    try {
      await API.post('/notifications/announce', { message: announcement });
      setAnnouncement('');
      setMessage('Announcement sent!');
    } catch (err) { setMessage('Error sending announcement'); }
  };

  const toggleHideQuestion = async (question_id) => {
    try {
      const res = await API.put(`/questions/${question_id}/hide`);
      setMessage(res.data.message);
      fetchAllQuestions();
    } catch (err) { setMessage('Error updating question'); }
  };

  const deleteQuestion = async (question_id) => {
    if (!window.confirm('Permanently delete this question and its reply?')) return;
    try {
      await API.delete(`/questions/${question_id}`);
      setMessage('Question deleted');
      fetchAllQuestions();
    } catch (err) { setMessage('Error deleting question'); }
  };

  const handleLogout = () => { logout(); navigate('/login'); };
  const statusColor = (s) => s === 'Approved' ? '#1a7f4b' : s === 'Rejected' ? '#c0392b' : '#e07b39';

  const filteredQuestions = allQuestions.filter(q => {
    const matchSearch = !qaSearch ||
      q.question.toLowerCase().includes(qaSearch.toLowerCase()) ||
      q.learner_name.toLowerCase().includes(qaSearch.toLowerCase()) ||
      q.content_title.toLowerCase().includes(qaSearch.toLowerCase()) ||
      q.provider_name.toLowerCase().includes(qaSearch.toLowerCase());
    if (!matchSearch) return false;
    if (qaFilter === 'unanswered') return !q.reply && !q.is_hidden;
    if (qaFilter === 'answered') return !!q.reply && !q.is_hidden;
    if (qaFilter === 'hidden') return !!q.is_hidden;
    return true; // 'all'
  });

  const hiddenCount = allQuestions.filter(q => q.is_hidden).length;
  const unansweredCount = allQuestions.filter(q => !q.reply && !q.is_hidden).length;

  return (
    <div style={styles.container}>

      {/* CONTENT PREVIEW MODAL */}
      {viewItem && (
        <div style={styles.modalOverlay} onClick={() => setViewItem(null)}>
          <div style={styles.modal} onClick={e => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <div>
                <span style={styles.badge}>{viewItem.type}</span>
                <span style={{ ...styles.statusBadge, color: statusColor(viewItem.approval_status), marginLeft: '10px' }}>
                  {viewItem.approval_status}
                </span>
              </div>
              <button style={styles.modalClose} onClick={() => setViewItem(null)}>✕</button>
            </div>
            <div style={styles.modalBody}>
              <h2 style={styles.modalTitle}>{viewItem.title}</h2>
              <p style={styles.modalMeta}>
                Uploaded by <strong>{viewItem.uploader_name}</strong> · {new Date(viewItem.created_at).toLocaleDateString()}
              </p>
              <div style={styles.modalSection}>
                <p style={styles.modalSectionLabel}>DESCRIPTION</p>
                <p style={styles.modalDesc}>{viewItem.description || 'No description provided.'}</p>
              </div>
              {viewItem.file_url && (
                <div style={styles.modalSection}>
                  <p style={styles.modalSectionLabel}>RESOURCE</p>
                  <a href={viewItem.file_url} target="_blank" rel="noreferrer" style={styles.modalLink}>
                    📎 Open Attached File / Link →
                  </a>
                </div>
              )}
            </div>
            <div style={styles.modalFooter}>
              {viewItem.approval_status === 'Pending' ? (
                <>
                  <p style={styles.modalFooterHint}>Review the content above before taking action.</p>
                  <div style={styles.modalActions}>
                    <button style={styles.modalRejectBtn} onClick={() => reviewContent(viewItem.content_id, 'Rejected')}>✕ Reject</button>
                    <button style={styles.modalApproveBtn} onClick={() => reviewContent(viewItem.content_id, 'Approved')}>✓ Approve</button>
                  </div>
                </>
              ) : (
                <p style={{ color: '#888', fontSize: '14px' }}>
                  This content has already been <strong>{viewItem.approval_status}</strong>.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SIDEBAR */}
      <div style={styles.sidebar}>
        <div style={styles.sidebarHeader}>
          <h2 style={styles.sidebarLogo}>SkillLaunch</h2>
          <p style={styles.sidebarRole}>Admin Panel</p>
        </div>
        <nav>
          {[
            ['content', 'Content'],
            ['users', 'Users'],
            ['qa', `Q&A Moderation${unansweredCount > 0 ? ` (${unansweredCount})` : ''}`],
            ['reports', 'Reports'],
            ['notifications', 'Notifications'],
          ].map(([key, label]) => (
            <button
              key={key}
              style={{ ...styles.navBtn, ...(tab === key ? styles.navBtnActive : {}) }}
              onClick={() => {
                setTab(key);
                if (key === 'qa') fetchAllQuestions();
              }}
            >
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

      {/* MAIN */}
      <div style={styles.main}>
        {message && (
          <div style={styles.toast}>
            {message}
            <button style={styles.toastClose} onClick={() => setMessage('')}>×</button>
          </div>
        )}

        {/* CONTENT TAB */}
        {tab === 'content' && (
          <div>
            <h2 style={styles.pageTitle}>Content Management</h2>
            <p style={styles.hintText}>Click "View" to review and approve or reject content.</p>
            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr style={styles.thead}>
                    <th style={styles.th}>Title</th>
                    <th style={styles.th}>Type</th>
                    <th style={styles.th}>Uploader</th>
                    <th style={styles.th}>Status</th>
                    <th style={styles.th}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {content.map(c => (
                    <tr key={c.content_id} style={styles.tr}>
                      <td style={styles.td}>{c.title}</td>
                      <td style={styles.td}><span style={styles.badge}>{c.type}</span></td>
                      <td style={styles.td}>{c.uploader_name}</td>
                      <td style={styles.td}>
                        <span style={{ color: statusColor(c.approval_status), fontWeight: '600' }}>
                          {c.approval_status}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <button style={styles.viewBtn} onClick={() => setViewItem(c)}>View</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* USERS TAB */}
        {tab === 'users' && (
          <div>
            <h2 style={styles.pageTitle}>User Management</h2>
            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr style={styles.thead}>
                    <th style={styles.th}>Name</th>
                    <th style={styles.th}>Email</th>
                    <th style={styles.th}>Role</th>
                    <th style={styles.th}>Status</th>
                    <th style={styles.th}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.user_id} style={styles.tr}>
                      <td style={styles.td}>{u.name}</td>
                      <td style={styles.td}>{u.email}</td>
                      <td style={styles.td}>{u.role}</td>
                      <td style={styles.td}>
                        <span style={{ color: u.status ? '#1a7f4b' : '#c0392b', fontWeight: '600' }}>
                          {u.status ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <button style={styles.approveBtn} onClick={() => toggleUser(u.user_id)}>
                          {u.status ? 'Disable' : 'Enable'}
                        </button>
                        <button style={styles.deleteBtn} onClick={() => deleteUser(u.user_id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Q&A MODERATION TAB */}
        {tab === 'qa' && (
          <div>
            <h2 style={styles.pageTitle}>Q&A Moderation</h2>

            {/* Stats row */}
            <div style={styles.statsRow}>
              <div style={styles.statCard}>
                <div style={styles.statNum}>{allQuestions.length}</div>
                <div style={styles.statLabel}>Total</div>
              </div>
              <div style={styles.statCard}>
                <div style={{ ...styles.statNum, color: '#e07b39' }}>{unansweredCount}</div>
                <div style={styles.statLabel}>Unanswered</div>
              </div>
              <div style={styles.statCard}>
                <div style={{ ...styles.statNum, color: '#1a7f4b' }}>
                  {allQuestions.filter(q => q.reply && !q.is_hidden).length}
                </div>
                <div style={styles.statLabel}>Answered</div>
              </div>
              <div style={styles.statCard}>
                <div style={{ ...styles.statNum, color: '#c0392b' }}>{hiddenCount}</div>
                <div style={styles.statLabel}>Hidden</div>
              </div>
            </div>

            {/* Search + Filter */}
            <div style={styles.qaToolbar}>
              <input
                style={styles.qaSearch}
                placeholder="Search by question, learner, content or provider..."
                value={qaSearch}
                onChange={e => setQaSearch(e.target.value)}
              />
              <div style={styles.filterRow}>
                {[['all', 'All'], ['unanswered', 'Unanswered'], ['answered', 'Answered'], ['hidden', 'Hidden']].map(([key, label]) => (
                  <button
                    key={key}
                    style={{ ...styles.filterBtn, ...(qaFilter === key ? styles.filterBtnActive : {}) }}
                    onClick={() => setQaFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {filteredQuestions.length === 0 && (
              <p style={styles.empty}>No questions match your filter.</p>
            )}

            {filteredQuestions.map(q => (
              <div
                key={q.question_id}
                style={{
                  ...styles.questionCard,
                  borderLeft: q.is_hidden ? '3px solid #c0392b' : q.reply ? '3px solid #1a7f4b' : '3px solid #e07b39',
                  opacity: q.is_hidden ? 0.75 : 1,
                }}
              >
                {/* Header */}
                <div style={styles.questionHeader}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    <span style={styles.contentBadge}>{q.content_title}</span>
                    <span style={styles.learnerName}>👤 {q.learner_name}</span>
                    <span style={{ fontSize: '12px', color: '#888' }}>→ Provider: {q.provider_name}</span>
                    {q.is_hidden && (
                      <span style={styles.hiddenBadge}>🚫 Hidden</span>
                    )}
                  </div>
                  <span style={styles.questionTime}>{new Date(q.asked_at).toLocaleDateString()}</span>
                </div>

                {/* Question text */}
                <p style={styles.questionText}>{q.question}</p>

                {/* Reply */}
                {q.reply ? (
                  <div style={styles.replyBox}>
                    <span style={styles.replyLabel}>💬 Provider Reply</span>
                    <p style={styles.replyText}>{q.reply}</p>
                    {q.replied_at && (
                      <p style={styles.replyTime}>Replied on {new Date(q.replied_at).toLocaleDateString()}</p>
                    )}
                  </div>
                ) : (
                  <div style={styles.pendingReply}>⏳ Awaiting provider reply</div>
                )}

                {/* Admin actions */}
                <div style={styles.adminActions}>
                  <button
                    style={q.is_hidden ? styles.unhideBtn : styles.hideBtn}
                    onClick={() => toggleHideQuestion(q.question_id)}
                  >
                    {q.is_hidden ? '👁 Unhide' : '🚫 Hide'}
                  </button>
                  <button
                    style={styles.deleteBtn}
                    onClick={() => deleteQuestion(q.question_id)}
                  >
                    🗑 Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* REPORTS TAB */}
        {tab === 'reports' && reports && (
          <div>
            <h2 style={styles.pageTitle}>Reports & Analytics</h2>
            <div style={styles.statsRow}>
              {reports.userStats.map(s => (
                <div key={s.role} style={styles.statCard}>
                  <div style={styles.statNum}>{s.count}</div>
                  <div style={styles.statLabel}>{s.role}s</div>
                </div>
              ))}
            </div>
            <h3 style={styles.sectionTitle}>Content Status</h3>
            <div style={styles.statsRow}>
              {reports.contentStats.map(s => (
                <div key={s.approval_status} style={styles.statCard}>
                  <div style={{ ...styles.statNum, color: statusColor(s.approval_status) }}>{s.count}</div>
                  <div style={styles.statLabel}>{s.approval_status}</div>
                </div>
              ))}
            </div>
            <h3 style={styles.sectionTitle}>Recent Content</h3>
            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr style={styles.thead}>
                    <th style={styles.th}>Title</th>
                    <th style={styles.th}>Type</th>
                    <th style={styles.th}>Uploader</th>
                    <th style={styles.th}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.recentContent.map((c, i) => (
                    <tr key={i} style={styles.tr}>
                      <td style={styles.td}>{c.title}</td>
                      <td style={styles.td}>{c.type}</td>
                      <td style={styles.td}>{c.uploader}</td>
                      <td style={styles.td}><span style={{ color: statusColor(c.approval_status) }}>{c.approval_status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* NOTIFICATIONS TAB */}
        {tab === 'notifications' && (
          <div>
            <h2 style={styles.pageTitle}>Notifications & Announcements</h2>
            <div style={styles.card}>
              <h3 style={styles.sectionTitle}>Send Announcement</h3>
              <textarea style={styles.textarea} rows={3} placeholder="Type your announcement..."
                value={announcement} onChange={e => setAnnouncement(e.target.value)} />
              <button style={styles.primaryBtn} onClick={sendAnnouncement}>Send to All Users</button>
            </div>
            <h3 style={styles.sectionTitle}>My Notifications</h3>
            {notifications.length === 0 && <p style={styles.empty}>No notifications</p>}
            {notifications.map(n => (
              <div key={n.notification_id} style={{ ...styles.notif, opacity: n.is_read ? 0.6 : 1 }}>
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
  modalOverlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' },
  modal: { background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '600px', boxShadow: '0 20px 60px rgba(0,0,0,0.3)', display: 'flex', flexDirection: 'column', maxHeight: '90vh', overflow: 'hidden' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid #e2e8f0' },
  modalClose: { background: 'transparent', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#888', padding: '4px 8px' },
  modalBody: { padding: '24px', overflowY: 'auto', flex: 1 },
  modalTitle: { color: '#1e3a5f', fontSize: '22px', marginBottom: '6px' },
  modalMeta: { color: '#888', fontSize: '13px', marginBottom: '20px' },
  modalSection: { marginBottom: '20px' },
  modalSectionLabel: { fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#aaa', marginBottom: '8px', fontWeight: '600' },
  modalDesc: { color: '#444', fontSize: '15px', lineHeight: '1.7', background: '#f7fafc', padding: '14px', borderRadius: '8px' },
  modalLink: { display: 'inline-block', color: '#0d7377', fontSize: '14px', textDecoration: 'none', background: '#e6f7f7', padding: '10px 16px', borderRadius: '8px', fontWeight: '600' },
  modalFooter: { padding: '20px 24px', borderTop: '1px solid #e2e8f0', background: '#f7fafc' },
  modalFooterHint: { color: '#888', fontSize: '13px', marginBottom: '12px' },
  modalActions: { display: 'flex', gap: '12px' },
  modalApproveBtn: { flex: 1, padding: '12px', background: '#1a7f4b', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '15px', fontWeight: '700', cursor: 'pointer' },
  modalRejectBtn: { flex: 1, padding: '12px', background: '#fdecea', color: '#c0392b', border: '1px solid #fcc', borderRadius: '8px', fontSize: '15px', fontWeight: '700', cursor: 'pointer' },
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
  pageTitle: { color: '#1e3a5f', marginBottom: '12px', fontSize: '24px' },
  sectionTitle: { color: '#1e3a5f', fontSize: '18px', margin: '24px 0 12px' },
  hintText: { color: '#888', fontSize: '13px', marginBottom: '12px' },
  statsRow: { display: 'flex', gap: '16px', marginBottom: '24px', flexWrap: 'wrap' },
  statCard: { background: '#fff', padding: '20px 28px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', minWidth: '120px', textAlign: 'center' },
  statNum: { fontSize: '32px', fontWeight: '700', color: '#1e3a5f' },
  statLabel: { color: '#888', fontSize: '13px', marginTop: '4px' },
  tableWrap: { background: '#fff', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', overflow: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse' },
  thead: { background: '#f7fafc' },
  th: { padding: '12px 16px', textAlign: 'left', fontSize: '13px', color: '#555', fontWeight: '600', borderBottom: '1px solid #e2e8f0' },
  tr: { borderBottom: '1px solid #f0f4f8' },
  td: { padding: '12px 16px', fontSize: '14px', color: '#333' },
  badge: { background: '#e8f0fe', color: '#1e3a5f', padding: '3px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: '600' },
  statusBadge: { fontWeight: '600', fontSize: '13px' },
  approveBtn: { padding: '5px 12px', background: '#d4edda', color: '#1a7f4b', border: 'none', borderRadius: '4px', cursor: 'pointer', marginRight: '6px', fontSize: '13px', fontWeight: '600' },
  rejectBtn: { padding: '5px 12px', background: '#fdecea', color: '#c0392b', border: 'none', borderRadius: '4px', cursor: 'pointer', marginRight: '6px', fontSize: '13px', fontWeight: '600' },
  deleteBtn: { padding: '5px 12px', background: '#fff0f0', color: '#c0392b', border: '1px solid #fcc', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' },
  viewBtn: { padding: '5px 12px', background: '#e8f0fe', color: '#1e3a5f', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  card: { background: '#fff', padding: '24px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', marginBottom: '24px' },
  textarea: { width: '100%', padding: '10px', border: '1px solid #cbd5e0', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box', marginBottom: '12px', resize: 'vertical' },
  primaryBtn: { padding: '10px 20px', background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' },
  notif: { background: '#fff', padding: '14px 18px', borderRadius: '8px', marginBottom: '8px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', borderLeft: '3px solid #0d7377' },
  notifMsg: { margin: 0, fontSize: '14px', color: '#333' },
  notifTime: { margin: '4px 0 0', fontSize: '12px', color: '#aaa' },
  empty: { color: '#aaa', fontSize: '14px' },
  toast: { background: '#1e3a5f', color: '#fff', padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  toastClose: { background: 'transparent', border: 'none', color: '#fff', fontSize: '18px', cursor: 'pointer' },
  // Q&A moderation styles
  qaToolbar: { display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' },
  qaSearch: { padding: '10px 14px', border: '1px solid #cbd5e0', borderRadius: '6px', fontSize: '14px', width: '100%', boxSizing: 'border-box' },
  filterRow: { display: 'flex', gap: '8px', flexWrap: 'wrap' },
  filterBtn: { padding: '7px 18px', border: '1px solid #cbd5e0', borderRadius: '20px', background: '#fff', color: '#555', cursor: 'pointer', fontSize: '13px' },
  filterBtnActive: { background: '#1e3a5f', color: '#fff', border: '1px solid #1e3a5f' },
  questionCard: { background: '#fff', padding: '18px 20px', borderRadius: '10px', boxShadow: '0 1px 6px rgba(0,0,0,0.07)', marginBottom: '14px' },
  questionHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' },
  contentBadge: { background: '#e8f0fe', color: '#1e3a5f', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '600' },
  learnerName: { fontSize: '13px', color: '#555', fontWeight: '600' },
  hiddenBadge: { background: '#fdecea', color: '#c0392b', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: '600' },
  questionTime: { color: '#aaa', fontSize: '12px' },
  questionText: { color: '#333', fontSize: '14px', margin: '0 0 12px', lineHeight: '1.5' },
  replyBox: { background: '#f0faf9', border: '1px solid #b2dfdb', borderRadius: '8px', padding: '12px 14px', marginBottom: '10px' },
  replyLabel: { fontSize: '12px', fontWeight: '700', color: '#0d7377', display: 'block', marginBottom: '6px' },
  replyText: { color: '#333', fontSize: '14px', margin: 0, lineHeight: '1.5' },
  replyTime: { color: '#aaa', fontSize: '11px', margin: '6px 0 0' },
  pendingReply: { fontSize: '12px', color: '#e07b39', marginBottom: '10px', fontStyle: 'italic' },
  adminActions: { display: 'flex', gap: '8px', marginTop: '4px' },
  hideBtn: { padding: '5px 14px', background: '#fff3cd', color: '#856404', border: '1px solid #ffc107', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  unhideBtn: { padding: '5px 14px', background: '#d4edda', color: '#1a7f4b', border: '1px solid #c3e6cb', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
};