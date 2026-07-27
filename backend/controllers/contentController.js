const db = require('../config/db');

// Upload content (Content Provider)
const uploadContent = async (req, res) => {
  try {
    const { title, description, type, file_url } = req.body;
    if (!title || !type) {
      return res.status(400).json({ success: false, message: 'Title and type are required' });
    }
    const validTypes = ['Journey', 'StudyMaterial', 'CodingQuestion'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ success: false, message: 'Invalid content type' });
    }
    const uploadedFileUrl = req.file
      ? `${req.protocol}://${req.get('host')}/uploads/content/${req.file.filename}`
      : file_url || null;
    const [result] = await db.query(
      'INSERT INTO content (title, description, type, file_url, uploaded_by) VALUES (?, ?, ?, ?, ?)',
      [title, description, type, uploadedFileUrl, req.user.user_id]
    );
    // Notify admins
    const [admins] = await db.query("SELECT user_id FROM users WHERE role = 'Admin'");
    for (const admin of admins) {
      await db.query(
        'INSERT INTO notifications (user_id, message) VALUES (?, ?)',
        [admin.user_id, `New content "${title}" submitted for review by ${req.user.name}`]
      );
    }
    res.status(201).json({
      success: true,
      message: 'Content uploaded successfully',
      data: { content_id: result.insertId, file_url: uploadedFileUrl }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get all approved content (Learner)
const getApprovedContent = async (req, res) => {
  try {
    const { type, search } = req.query;
    let query = `
      SELECT c.*, u.name as uploader_name,
        ROUND(AVG(f.rating), 1) as avg_rating,
        COUNT(DISTINCT f.feedback_id) as review_count
      FROM content c
      JOIN users u ON c.uploaded_by = u.user_id
      LEFT JOIN feedback f ON c.content_id = f.content_id
      WHERE c.approval_status = 'Approved'
    `;
    const params = [];
    if (type)   { query += ' AND c.type = ?'; params.push(type); }
    if (search) { query += ' AND (c.title LIKE ? OR c.description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    query += ' GROUP BY c.content_id ORDER BY c.created_at DESC';
    const [rows] = await db.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get content uploaded by the logged-in provider
const getMyContent = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM content WHERE uploaded_by = ? ORDER BY created_at DESC',
      [req.user.user_id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get all content (Admin)
const getAllContent = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT c.*, u.name as uploader_name, a.name as approver_name
      FROM content c
      JOIN users u ON c.uploaded_by = u.user_id
      LEFT JOIN users a ON c.approved_by = a.user_id
      ORDER BY c.created_at DESC
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Review content (Admin approve/reject)
const reviewContent = async (req, res) => {
  try {
    const { content_id } = req.params;
    const { status } = req.body;
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }
    const [content] = await db.query('SELECT * FROM content WHERE content_id = ?', [content_id]);
    if (content.length === 0)
      return res.status(404).json({ success: false, message: 'Content not found' });
    await db.query(
      'UPDATE content SET approval_status = ?, approved_by = ? WHERE content_id = ?',
      [status, req.user.user_id, content_id]
    );
    await db.query(
      'INSERT INTO notifications (user_id, message) VALUES (?, ?)',
      [content[0].uploaded_by, `Your content "${content[0].title}" has been ${status}.`]
    );
    res.json({ success: true, message: `Content ${status}` });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Delete content
const deleteContent = async (req, res) => {
  try {
    const { content_id } = req.params;
    const [content] = await db.query('SELECT * FROM content WHERE content_id = ?', [content_id]);
    if (content.length === 0)
      return res.status(404).json({ success: false, message: 'Content not found' });
    if (req.user.role !== 'Admin' && content[0].uploaded_by !== req.user.user_id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    await db.query('DELETE FROM content WHERE content_id = ?', [content_id]);
    res.json({ success: true, message: 'Content deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get single content by ID
const getContentById = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.*, u.name as uploader_name
       FROM content c
       JOIN users u ON c.uploaded_by = u.user_id
       WHERE c.content_id = ?`,
      [req.params.content_id]
    );
    if (rows.length === 0)
      return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ─── INCREMENT view count ─────────────────────────────────────────────────────
// Uses a single atomic SQL expression (col = col + 1) so concurrent requests
// cannot overwrite each other. Never read the value in JS and write it back.
const incrementViewCount = async (req, res) => {
  try {
    const { content_id } = req.params;
    const user_id = req.user.user_id;

    // Check if this user has already viewed this content
    const [existing] = await db.query(
      'SELECT progress_id FROM progress WHERE user_id = ? AND content_id = ? AND has_viewed = 1',
      [user_id, content_id]
    );

    // Only increment if this is the first time this user views it
    if (existing.length === 0) {
      await db.query(
        'UPDATE content SET view_count = view_count + 1 WHERE content_id = ?',
        [content_id]
      );
    }

    res.json({ success: true, message: 'View count updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ─── INCREMENT download count ─────────────────────────────────────────────────
// Same atomic-increment pattern — no read-modify-write in JS.
const incrementDownloadCount = async (req, res) => {
  try {
    const { content_id } = req.params;
    await db.query(
      'UPDATE content SET download_count = download_count + 1 WHERE content_id = ?',
      [content_id]
    );
    res.json({ success: true, message: 'Download count updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  uploadContent,
  getApprovedContent,
  getMyContent,
  getAllContent,
  reviewContent,
  deleteContent,
  getContentById,
  incrementViewCount,
  incrementDownloadCount
};