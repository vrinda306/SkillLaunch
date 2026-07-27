import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import API from "../utils/api";

function ContentWithFeedback() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [content, setContent] = useState(null);
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      API.get(`/content/${id}`),
      API.get(`/feedback/${id}`)
    ])
      .then(([contentRes, feedbackRes]) => {
        setContent(contentRes.data.data);
        setFeedback(feedbackRes.data.data);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div style={styles.center}>Loading...</div>;
  if (!content) return <div style={styles.center}>Content not found.</div>;

  const avgRating = feedback.length
    ? (feedback.reduce((sum, f) => sum + (f.rating || 0), 0) / feedback.length).toFixed(1)
    : null;

  return (
    <div style={styles.page}>
      {/* Back Button */}
      <button style={styles.backBtn} onClick={() => navigate(-1)}>← Back</button>

      {/* Content Card */}
      <div style={styles.card}>
        <span style={styles.badge}>{content.type}</span>
        <h2 style={styles.title}>{content.title}</h2>
        <p style={styles.desc}>{content.description || "No description provided."}</p>
        {content.file_url && (
          <a href={content.file_url} target="_blank" rel="noreferrer" style={styles.link}>
            View Resource →
          </a>
        )}
        <p style={styles.meta}>
          Uploaded on {new Date(content.created_at).toLocaleDateString()}
        </p>
      </div>

      {/* Feedback Section */}
      <div style={styles.feedbackSection}>
        <div style={styles.feedbackHeader}>
          <h3 style={styles.sectionTitle}>
            Feedback ({feedback.length})
          </h3>
          {avgRating && (
            <span style={styles.avgRating}>⭐ {avgRating} avg</span>
          )}
        </div>

        {feedback.length === 0 ? (
          <div style={styles.empty}>No feedback received yet.</div>
        ) : (
          feedback.map(f => (
            <div key={f.feedback_id} style={styles.feedbackCard}>
              <div style={styles.feedbackTop}>
                <span style={styles.userName}>{f.user_name}</span>
                {f.rating && (
                  <span style={styles.rating}>
                    {"⭐".repeat(f.rating)} ({f.rating}/5)
                  </span>
                )}
              </div>
              <p style={styles.comment}>{f.comment || <em>No comment</em>}</p>
              <p style={styles.feedbackDate}>
                {new Date(f.created_at).toLocaleString()}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

const styles = {
  page: { padding: "32px", maxWidth: "760px", margin: "0 auto", fontFamily: "Segoe UI, sans-serif" },
  center: { textAlign: "center", padding: "60px", color: "#888", fontFamily: "Segoe UI, sans-serif" },
  backBtn: { marginBottom: "20px", padding: "8px 16px", background: "transparent", border: "1px solid #cbd5e0", borderRadius: "6px", cursor: "pointer", color: "#1e3a5f", fontSize: "14px" },
  card: { background: "#fff", padding: "28px", borderRadius: "12px", boxShadow: "0 2px 8px rgba(0,0,0,0.08)", marginBottom: "28px" },
  badge: { background: "#e8f0fe", color: "#1e3a5f", padding: "4px 10px", borderRadius: "12px", fontSize: "12px", fontWeight: "600" },
  title: { margin: "14px 0 8px", color: "#1e3a5f", fontSize: "22px" },
  desc: { color: "#555", fontSize: "15px", lineHeight: "1.6", marginBottom: "12px" },
  link: { color: "#0d7377", fontSize: "14px", textDecoration: "none", display: "inline-block", marginBottom: "12px" },
  meta: { color: "#aaa", fontSize: "12px", margin: 0 },
  feedbackSection: {},
  feedbackHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" },
  sectionTitle: { margin: 0, color: "#1e3a5f", fontSize: "18px" },
  avgRating: { background: "#fff8e1", color: "#e07b39", padding: "4px 12px", borderRadius: "20px", fontSize: "14px", fontWeight: "600" },
  feedbackCard: { background: "#fff", padding: "18px", borderRadius: "10px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)", marginBottom: "12px", borderLeft: "3px solid #0d7377" },
  feedbackTop: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" },
  userName: { fontWeight: "600", color: "#1e3a5f", fontSize: "14px" },
  rating: { fontSize: "13px", color: "#e07b39" },
  comment: { margin: "0 0 8px", color: "#444", fontSize: "14px", lineHeight: "1.5" },
  feedbackDate: { margin: 0, color: "#aaa", fontSize: "12px" },
  empty: { background: "#fff", padding: "32px", textAlign: "center", borderRadius: "10px", color: "#aaa", fontSize: "14px" },
};

export default ContentWithFeedback;