import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import API from '../utils/api';
import Chatbot from '../components/Chatbot';

export default function LearnerDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('browse');
  const [content, setContent] = useState([]);
  const [progress, setProgress] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState({ comment: '', rating: 5 });
  const [feedbackList, setFeedbackList] = useState([]);
  const [message, setMessage] = useState('');

  // Q&A state
  const [questions, setQuestions] = useState([]);
  const [newQuestion, setNewQuestion] = useState('');
  const [questionLoading, setQuestionLoading] = useState(false);
  const [myQuestions, setMyQuestions] = useState([]);
  const [qaEnabled, setQaEnabled] = useState(true);

  useEffect(() => { fetchContent(); }, []);

  const fetchContent = async (searchVal = search, typeVal = typeFilter) => {
    try {
      const params = new URLSearchParams();
      if (searchVal) params.append('search', searchVal);
      if (typeVal) params.append('type', typeVal);
      const res = await API.get(`/content?${params}`);
      setContent(res.data.data);
    } catch (err) { console.error(err); }
  };

  const fetchProgress = async () => {
    try {
      const res = await API.get('/progress');
      setProgress(res.data.data);
    } catch (err) { console.error(err); }
  };

  const fetchNotifications = async () => {
    try {
      const res = await API.get('/notifications');
      setNotifications(res.data.data);
    } catch (err) { console.error(err); }
  };

  const fetchContentQuestions = async (content_id) => {
    try {
      const res = await API.get(`/questions/content/${content_id}`);
      setQuestions(res.data.data);
    } catch (err) { console.error(err); }
  };

  const fetchMyQuestions = async () => {
    try {
      const res = await API.get('/questions/mine/learner');
      setMyQuestions(res.data.data);
    } catch (err) { console.error(err); }
  };

  const markNotificationsRead = async () => {
    try { await API.put('/notifications/read'); } catch (err) { console.error(err); }
  };

  const openContent = async (item) => {
  setSelected(item);
  setQuestions([]);
  setNewQuestion('');
  setQaEnabled(item.qa_enabled !== false && item.qa_enabled !== 0);
  try {
    await API.post('/progress', { content_id: item.content_id, status: 'Viewed' });
    // ↑ this now handles view_count increment internally — no separate patch needed
    fetchContent();
    const fb = await API.get(`/feedback/${item.content_id}`);
    setFeedbackList(fb.data.data);
    await fetchContentQuestions(item.content_id);
  } catch (err) { console.error(err); }
};

  const handleDownload = async (item) => {
  try {
    const resourceUrl = resolveResourceUrl(item.file_url);
    if (!resourceUrl) { setMessage('No uploaded file or valid resource link found for this content'); return; }
    await API.post('/progress', { content_id: item.content_id, status: 'Downloaded' });
    // ↑ this now handles download_count increment internally — no separate patch needed
    window.open(resourceUrl, '_blank', 'noopener,noreferrer');
    setMessage('Marked as downloaded!');
  } catch (err) { console.error(err); }
};

  const submitFeedback = async () => {
    try {
      await API.post('/feedback', { content_id: selected.content_id, ...feedback });
      setMessage('Feedback submitted!');
      const fb = await API.get(`/feedback/${selected.content_id}`);
      setFeedbackList(fb.data.data);
      setFeedback({ comment: '', rating: 5 });
      fetchContent();
    } catch (err) { setMessage('Error submitting feedback'); }
  };

  const submitQuestion = async () => {
    if (!newQuestion.trim()) return;
    setQuestionLoading(true);
    try {
      await API.post('/questions', { content_id: selected.content_id, question: newQuestion.trim() });
      setNewQuestion('');
      setMessage("Question submitted! You'll be notified when the provider replies.");
      await fetchContentQuestions(selected.content_id);
    } catch (err) {
      setMessage(err.response?.data?.message || 'Failed to submit question');
    }
    setQuestionLoading(false);
  };

  const handleClear = () => { setSearch(''); setTypeFilter(''); fetchContent('', ''); };
  const handleLogout = () => { logout(); navigate('/login'); };

  const unread = notifications.filter(n => !n.is_read).length;
  const unreadQAReply = notifications.filter(n => !n.is_read && n.message?.toLowerCase().includes('replied')).length;
  const typeColor = (t) => t === 'Journey' ? '#0d7377' : t === 'StudyMaterial' ? '#1e3a5f' : '#e07b39';
  const resolveResourceUrl = (fileUrl) => {
    if (!fileUrl || typeof fileUrl !== 'string') return null;
    const trimmed = fileUrl.trim();
    if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return null;
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
    if (trimmed.startsWith('/uploads/')) return `http://localhost:5000${trimmed}`;
    return null;
  };
  const viewedCount     = progress.filter(p => p.has_viewed     === 1).length;
  const downloadedCount = progress.filter(p => p.has_downloaded === 1).length;
  const getStatusLabel  = (p) => { const parts = []; if (p.has_downloaded) parts.push('Downloaded'); if (p.has_viewed) parts.push('Viewed'); return parts.join(' · ') || '—'; };
  const getStatusColor  = (p) => p.has_downloaded ? '#0d7377' : '#e07b39';

  // Helper: build borderLeft style as full border shorthand to avoid React warning
  const questionBorderStyle = (q) => ({
    borderTop: 'none',
    borderRight: 'none',
    borderBottom: 'none',
    borderLeft: q.is_flagged ? '3px solid #f39c12' : q.reply ? '3px solid #1a7f4b' : '3px solid #e07b39',
  });

  return (
    <div style={styles.container}>
      {/* ── SIDEBAR ── */}
      <div style={styles.sidebar}>
        <div style={styles.sidebarHeader}>
          <h2 style={styles.sidebarLogo}>SkillLaunch</h2>
          <p style={styles.sidebarRole}>Learner</p>
        </div>
        <nav>
          {[
            ['browse',        'Browse Resources'],
            ['progress',      'My Progress'],
            ['myquestions',   `My Questions${unreadQAReply > 0 ? ` 🔔` : ''}`],
            ['notifications', `Notifications${unread > 0 ? ` (${unread})` : ''}`],
          ].map(([key, label]) => (
            <button key={key}
              style={{ ...styles.navBtn, ...(tab === key ? styles.navBtnActive : {}) }}
              onClick={() => {
                setTab(key); setSelected(null);
                if (key === 'progress')      fetchProgress();
                if (key === 'notifications') { fetchNotifications(); markNotificationsRead(); }
                if (key === 'myquestions')   fetchMyQuestions();
              }}>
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
        {message && (
          <div style={styles.toast}>
            {message}
            <button onClick={() => setMessage('')} style={styles.toastClose}>×</button>
          </div>
        )}

        {/* ── BROWSE LIST ── */}
        {tab === 'browse' && !selected && (
          <div>
            <h2 style={styles.pageTitle}>Browse Resources</h2>
            <div style={styles.searchRow}>
              <input style={styles.searchInput} type="text" placeholder="Search by title or description..."
                value={search} onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && fetchContent()} />
              <select style={styles.filterSelect} value={typeFilter}
                onChange={e => { setTypeFilter(e.target.value); fetchContent(search, e.target.value); }}>
                <option value="">All Types</option>
                <option value="Journey">Placement Journey</option>
                <option value="StudyMaterial">Study Material</option>
                <option value="CodingQuestion">Coding Question</option>
              </select>
              <button style={styles.searchBtn} onClick={() => fetchContent()}>Search</button>
              <button style={styles.clearBtn} onClick={handleClear}>Clear</button>
            </div>
            <p style={styles.resultCount}>{content.length} resource{content.length !== 1 ? 's' : ''} found</p>
            <div style={styles.grid}>
              {content.map(c => (
                <div key={c.content_id} style={styles.contentCard}>
                  <div style={styles.contentHeader}>
                    <span style={{ ...styles.typeBadge, background: typeColor(c.type) + '18', color: typeColor(c.type) }}>{c.type}</span>
                    {(c.qa_enabled === false || c.qa_enabled === 0) && (
                      <span style={styles.qaOffChip}>Q&A Off</span>
                    )}
                  </div>
                  <h3 style={styles.contentTitle}>{c.title}</h3>
                  <p style={styles.contentDesc}>{c.description?.slice(0, 80)}{c.description?.length > 80 ? '...' : ''}</p>
                  <p style={styles.uploader}>by {c.uploader_name}</p>
                  <div style={styles.ratingRow}>
                    {c.avg_rating ? (
                      <><span style={styles.stars}>{'⭐'.repeat(Math.round(c.avg_rating))}</span>
                        <span style={styles.ratingText}>{Number(c.avg_rating).toFixed(1)} ({c.review_count} review{c.review_count !== 1 ? 's' : ''})</span></>
                    ) : <span style={styles.ratingText}>No reviews yet</span>}
                    {/* ── VIEW COUNT: shows live count from DB ── */}
                    <span style={styles.viewCount}>
                      👁 {c.view_count > 0 ? c.view_count : 0} view{c.view_count !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <div style={styles.cardActions}>
                    <button style={styles.viewBtn} onClick={() => openContent(c)}>View</button>
                    {resolveResourceUrl(c.file_url) && (
                      <button style={styles.downloadBtn} onClick={() => handleDownload(c)}>Download</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── CONTENT DETAIL ── */}
        {tab === 'browse' && selected && (
          <div>
            <button style={styles.backBtn} onClick={() => setSelected(null)}>← Back to Browse</button>

            <div style={styles.detailCard}>
              <span style={{ ...styles.typeBadge, background: typeColor(selected.type) + '18', color: typeColor(selected.type) }}>{selected.type}</span>
              <h2 style={styles.detailTitle}>{selected.title}</h2>
              <p style={{ color: '#aaa', fontSize: '13px' }}>by {selected.uploader_name}</p>
              <p style={styles.detailDesc}>{selected.description}</p>
              {resolveResourceUrl(selected.file_url) && (
                <a href={resolveResourceUrl(selected.file_url)} target="_blank" rel="noreferrer" style={styles.resourceLink}>
                  📎 Open Resource →
                </a>
              )}
            </div>

            {/* ── Q&A SECTION ── */}
            <div style={styles.section}>
              <div style={styles.sectionTitleRow}>
                <h3 style={styles.sectionTitle}>❓ Questions & Answers</h3>
                {!qaEnabled && <span style={styles.qaDisabledChip}>Q&A disabled by admin</span>}
              </div>

              {qaEnabled ? (
                <>
                  <div style={styles.card}>
                    <label style={styles.label}>Ask the content provider a question</label>
                    <textarea style={styles.textarea} rows={3}
                      placeholder="Type your question here..."
                      value={newQuestion}
                      onChange={e => setNewQuestion(e.target.value)} />
                    <div style={styles.submitRow}>
                      <button
                        style={{ ...styles.primaryBtn, opacity: (questionLoading || !newQuestion.trim()) ? 0.6 : 1 }}
                        onClick={submitQuestion}
                        disabled={questionLoading || !newQuestion.trim()}>
                        {questionLoading ? 'Submitting...' : '📤 Submit Question'}
                      </button>
                      <span style={styles.notifyHint}>🔔 You'll be notified when the provider replies</span>
                    </div>
                  </div>

                  <p style={styles.resultCount}>{questions.length} question{questions.length !== 1 ? 's' : ''}</p>
                  {questions.length === 0 && <p style={styles.empty}>No questions yet. Be the first to ask!</p>}
                  {questions.map(q => (
                    <div key={q.question_id} style={{ ...styles.questionCard, ...questionBorderStyle(q) }}>
                      {q.is_flagged && <div style={styles.flagBanner}>🚩 Flagged for review by admin</div>}
                      <div style={styles.questionMeta}>
                        <span style={styles.questionerName}>🙋 {q.learner_name}</span>
                        <span style={styles.questionTime}>{new Date(q.asked_at).toLocaleDateString()}</span>
                      </div>
                      <p style={styles.questionText}>{q.question}</p>
                      {q.reply ? (
                        <div style={styles.replyBox}>
                          <span style={styles.replyLabel}>💬 Provider Reply</span>
                          <p style={styles.replyText}>{q.reply}</p>
                          {q.replied_at && <p style={styles.replyTime}>{new Date(q.replied_at).toLocaleDateString()}</p>}
                        </div>
                      ) : (
                        <p style={styles.pendingReply}>⏳ Awaiting reply from provider</p>
                      )}
                    </div>
                  ))}
                </>
              ) : (
                <div style={styles.qaDisabledBox}>
                  <p style={styles.qaDisabledText}>The admin has disabled Q&A for this content.</p>
                </div>
              )}
            </div>

            {/* ── FEEDBACK SECTION ── */}
            <div style={styles.section}>
              <div style={styles.card}>
                <h3 style={styles.sectionTitle}>Leave a Review</h3>
                <div style={styles.field}>
                  <label style={styles.label}>Rating</label>
                  <select style={styles.input} value={feedback.rating}
                    onChange={e => setFeedback({ ...feedback, rating: parseInt(e.target.value) })}>
                    {[5, 4, 3, 2, 1].map(r => <option key={r} value={r}>{'⭐'.repeat(r)} ({r}/5)</option>)}
                  </select>
                </div>
                <div style={styles.field}>
                  <label style={styles.label}>Comment</label>
                  <textarea style={styles.textarea} rows={3} placeholder="Share your thoughts..."
                    value={feedback.comment} onChange={e => setFeedback({ ...feedback, comment: e.target.value })} />
                </div>
                <button style={styles.primaryBtn} onClick={submitFeedback}>Submit Review</button>
              </div>
              <h3 style={styles.sectionTitle}>Reviews ({feedbackList.length})</h3>
              {feedbackList.length === 0 && <p style={styles.empty}>No reviews yet. Be the first!</p>}
              {feedbackList.map(f => (
                <div key={f.feedback_id} style={styles.reviewCard}>
                  <div style={styles.reviewHeader}>
                    <span style={styles.reviewName}>{f.user_name}</span>
                    <span>{'⭐'.repeat(f.rating || 0)}</span>
                  </div>
                  <p style={styles.reviewComment}>{f.comment}</p>
                  <p style={styles.reviewTime}>{new Date(f.created_at).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── PROGRESS TAB ── */}
        {tab === 'progress' && (
          <div>
            <h2 style={styles.pageTitle}>My Progress</h2>
            <div style={styles.statsRow}>
              <div style={styles.statCard}><div style={styles.statNum}>{viewedCount}</div><div style={styles.statLabel}>Viewed</div></div>
              <div style={styles.statCard}><div style={styles.statNum}>{downloadedCount}</div><div style={styles.statLabel}>Downloaded</div></div>
            </div>
            {progress.length === 0 && <p style={styles.empty}>Start browsing resources to track your progress!</p>}
            {progress.length > 0 && (
              <div style={styles.tableWrap}>
                <table style={styles.table}>
                  <thead><tr style={styles.thead}>
                    <th style={styles.th}>Resource</th><th style={styles.th}>Type</th>
                    <th style={styles.th}>Status</th><th style={styles.th}>Last Accessed</th>
                  </tr></thead>
                  <tbody>
                    {progress.map(p => (
                      <tr key={p.progress_id} style={styles.tr}>
                        <td style={styles.td}>{p.title}</td>
                        <td style={styles.td}><span style={styles.typeBadge}>{p.type}</span></td>
                        <td style={styles.td}><span style={{ color: getStatusColor(p), fontWeight: '600' }}>{getStatusLabel(p)}</span></td>
                        <td style={styles.td}>{new Date(p.accessed_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── MY QUESTIONS TAB ── */}
        {tab === 'myquestions' && (
          <div>
            <h2 style={styles.pageTitle}>My Questions</h2>
            <div style={styles.statsRow}>
              <div style={styles.statCard}><div style={styles.statNum}>{myQuestions.length}</div><div style={styles.statLabel}>Total Asked</div></div>
              <div style={{ ...styles.statCard, borderTop: '3px solid #1a7f4b' }}>
                <div style={{ ...styles.statNum, color: '#1a7f4b' }}>{myQuestions.filter(q => q.reply).length}</div>
                <div style={styles.statLabel}>Answered</div>
              </div>
              <div style={{ ...styles.statCard, borderTop: '3px solid #e07b39' }}>
                <div style={{ ...styles.statNum, color: '#e07b39' }}>{myQuestions.filter(q => !q.reply).length}</div>
                <div style={styles.statLabel}>Pending</div>
              </div>
            </div>
            {myQuestions.length === 0 && <p style={styles.empty}>No questions yet. Browse a resource and ask away!</p>}
            {myQuestions.map(q => (
              <div key={q.question_id} style={{ ...styles.questionCard, ...questionBorderStyle(q) }}>
                {q.is_flagged && <div style={styles.flagBanner}>🚩 This question has been flagged for review by an admin</div>}
                <div style={styles.questionMeta}>
                  <span style={{ ...styles.typeBadge, background: '#e8f0fe', color: '#1e3a5f' }}>{q.content_title}</span>
                  <span style={{
                    padding: '2px 9px', borderRadius: '12px', fontSize: '12px', fontWeight: '600',
                    background: q.reply ? '#e8f5e9' : '#fff3e0',
                    color: q.reply ? '#1a7f4b' : '#e07b39'
                  }}>
                    {q.reply ? '✓ Answered' : '⏳ Pending'}
                  </span>
                  <span style={{ ...styles.questionTime, marginLeft: 'auto' }}>{new Date(q.asked_at).toLocaleDateString()}</span>
                </div>
                <p style={styles.questionText}>{q.question}</p>
                {q.reply ? (
                  <div style={styles.replyBox}>
                    <span style={styles.replyLabel}>💬 Provider Reply</span>
                    <p style={styles.replyText}>{q.reply}</p>
                    {q.replied_at && <p style={styles.replyTime}>{new Date(q.replied_at).toLocaleDateString()}</p>}
                  </div>
                ) : (
                  <p style={styles.pendingReply}>⏳ Awaiting reply — you'll be notified when the provider responds</p>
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
                style={{
                  ...styles.notif,
                  opacity: n.is_read ? 0.6 : 1,
                  borderTop: 'none',
                  borderRight: 'none',
                  borderBottom: 'none',
                  borderLeft: n.message?.includes('replied') ? '3px solid #1a7f4b'
                            : n.message?.includes('flagged') ? '3px solid #f39c12'
                            : '3px solid #0d7377',
                  cursor: n.content_id ? 'pointer' : 'default'
                }}
                onClick={() => {
                  if (n.content_id) {
                    const c = content.find(x => x.content_id === n.content_id);
                    if (c) { openContent(c); setTab('browse'); }
                  }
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
  searchRow: { display: 'flex', gap: '10px', marginBottom: '12px', flexWrap: 'wrap' },
  searchInput: { flex: 1, padding: '10px 14px', border: '1px solid #cbd5e0', borderRadius: '6px', fontSize: '14px', minWidth: '200px' },
  filterSelect: { padding: '10px 14px', border: '1px solid #cbd5e0', borderRadius: '6px', fontSize: '14px' },
  searchBtn: { padding: '10px 20px', background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' },
  clearBtn: { padding: '10px 16px', background: '#f0f4f8', color: '#555', border: '1px solid #cbd5e0', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' },
  resultCount: { color: '#888', fontSize: '13px', marginBottom: '16px' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' },
  contentCard: { background: '#fff', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)' },
  contentHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' },
  typeBadge: { padding: '3px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: '600' },
  qaOffChip: { padding: '2px 8px', borderRadius: '10px', fontSize: '11px', background: '#fdecea', color: '#c0392b', fontWeight: '600' },
  contentTitle: { margin: '0 0 8px', color: '#1e3a5f', fontSize: '16px' },
  contentDesc: { color: '#666', fontSize: '13px', margin: '0 0 6px' },
  uploader: { color: '#aaa', fontSize: '12px', margin: '0 0 6px' },
  ratingRow: { display: 'flex', alignItems: 'center', gap: '8px', margin: '6px 0 10px', flexWrap: 'wrap' },
  stars: { letterSpacing: '2px' },
  ratingText: { color: '#666', fontSize: '12px' },
  viewCount: { color: '#aaa', fontSize: '12px', marginLeft: 'auto' },
  cardActions: { display: 'flex', gap: '8px', marginTop: '12px' },
  viewBtn: { padding: '6px 14px', background: '#e8f0fe', color: '#1e3a5f', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  downloadBtn: { padding: '6px 14px', background: '#d4f0ed', color: '#0d7377', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  backBtn: { background: 'none', border: 'none', color: '#0d7377', cursor: 'pointer', fontSize: '14px', marginBottom: '16px', padding: 0 },
  detailCard: { background: '#fff', padding: '28px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', marginBottom: '24px' },
  detailTitle: { color: '#1e3a5f', margin: '12px 0 6px', fontSize: '22px' },
  detailDesc: { color: '#555', fontSize: '15px', lineHeight: '1.6', margin: '12px 0' },
  resourceLink: { display: 'inline-block', padding: '10px 20px', background: '#0d7377', color: '#fff', borderRadius: '6px', textDecoration: 'none', fontSize: '14px' },
  section: { marginBottom: '32px' },
  sectionTitleRow: { display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' },
  sectionTitle: { color: '#1e3a5f', fontSize: '18px', margin: '0 0 12px' },
  qaDisabledChip: { padding: '3px 10px', borderRadius: '10px', fontSize: '12px', background: '#fdecea', color: '#c0392b', fontWeight: '600' },
  qaDisabledBox: { background: '#fdecea', border: '1px solid #f5c6c6', borderRadius: '8px', padding: '16px 20px', marginBottom: '12px' },
  qaDisabledText: { color: '#c0392b', fontSize: '14px', margin: 0 },
  card: { background: '#fff', padding: '24px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', marginBottom: '16px' },
  label: { display: 'block', marginBottom: '6px', color: '#555', fontSize: '14px', fontWeight: '600' },
  textarea: { width: '100%', padding: '10px 12px', border: '1px solid #cbd5e0', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box', resize: 'vertical' },
  submitRow: { display: 'flex', alignItems: 'center', gap: '14px', marginTop: '10px', flexWrap: 'wrap' },
  notifyHint: { color: '#888', fontSize: '12px', fontStyle: 'italic' },
  primaryBtn: { padding: '10px 22px', background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' },
  // questionCard has NO borderLeft here — applied dynamically via questionBorderStyle() to avoid React warning
  questionCard: { background: '#fff', padding: '16px 20px', borderRadius: '10px', boxShadow: '0 1px 6px rgba(0,0,0,0.07)', marginBottom: '12px' },
  flagBanner: { background: '#fff8e1', border: '1px solid #ffe082', borderRadius: '6px', padding: '6px 12px', fontSize: '12px', color: '#7d5a00', fontWeight: '600', marginBottom: '10px' },
  questionMeta: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' },
  questionerName: { fontWeight: '600', color: '#1e3a5f', fontSize: '13px' },
  questionTime: { color: '#aaa', fontSize: '12px' },
  questionText: { color: '#333', fontSize: '14px', margin: '0 0 10px', lineHeight: '1.5' },
  replyBox: { background: '#f0faf9', border: '1px solid #b2dfdb', borderRadius: '8px', padding: '12px 14px', marginTop: '6px' },
  replyLabel: { fontSize: '12px', fontWeight: '700', color: '#0d7377', display: 'block', marginBottom: '6px' },
  replyText: { color: '#333', fontSize: '14px', margin: 0, lineHeight: '1.5' },
  replyTime: { color: '#aaa', fontSize: '11px', margin: '6px 0 0' },
  pendingReply: { fontSize: '12px', color: '#e07b39', margin: '8px 0 0', fontStyle: 'italic' },
  field: { marginBottom: '14px' },
  input: { width: '100%', padding: '10px 12px', border: '1px solid #cbd5e0', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box' },
  reviewCard: { background: '#fff', padding: '16px', borderRadius: '8px', marginBottom: '10px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  reviewHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '6px' },
  reviewName: { fontWeight: '600', color: '#1e3a5f', fontSize: '14px' },
  reviewComment: { color: '#555', fontSize: '14px', margin: '0 0 4px' },
  reviewTime: { color: '#aaa', fontSize: '12px', margin: 0 },
  statsRow: { display: 'flex', gap: '16px', marginBottom: '24px', flexWrap: 'wrap' },
  statCard: { background: '#fff', padding: '20px 28px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', minWidth: '120px', textAlign: 'center', borderTop: '3px solid #1e3a5f' },
  statNum: { fontSize: '32px', fontWeight: '700', color: '#1e3a5f' },
  statLabel: { color: '#888', fontSize: '13px', marginTop: '4px' },
  tableWrap: { background: '#fff', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.07)', overflow: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse' },
  thead: { background: '#f7fafc' },
  th: { padding: '12px 16px', textAlign: 'left', fontSize: '13px', color: '#555', fontWeight: '600', borderBottom: '1px solid #e2e8f0' },
  tr: { borderBottom: '1px solid #f0f4f8' },
  td: { padding: '12px 16px', fontSize: '14px', color: '#333' },
  // notif has NO borderLeft here — applied dynamically inline to avoid React warning
  notif: { background: '#fff', padding: '14px 18px', borderRadius: '8px', marginBottom: '8px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' },
  notifMsg: { margin: 0, fontSize: '14px', color: '#333' },
  notifTime: { margin: '4px 0 0', fontSize: '12px', color: '#aaa' },
  empty: { color: '#aaa', fontSize: '14px' },
  toast: { background: '#1e3a5f', color: '#fff', padding: '12px 16px', borderRadius: '8px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  toastClose: { background: 'transparent', border: 'none', color: 'inherit', fontSize: '18px', cursor: 'pointer' },
};