const db = require('../config/db');

const submitFeedback = async (req, res) => {
  try {
    const content_id = parseInt(req.body.content_id);
    const { comment, rating } = req.body;

    if (!content_id || isNaN(content_id)) {
      return res.status(400).json({ success: false, message: 'content_id required' });
    }
    if (rating && (rating < 1 || rating > 5)) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5' });
    }

    // Get content info
    const [content] = await db.query(
      'SELECT uploaded_by, title FROM content WHERE content_id = ?',
      [content_id]
    );
    if (content.length === 0) {
      return res.status(404).json({ success: false, message: 'Content not found' });
    }

    // Always INSERT — allow multiple feedbacks per user
    await db.query(
      'INSERT INTO feedback (content_id, user_id, comment, rating) VALUES (?, ?, ?, ?)',
      [content_id, req.user.user_id, comment, rating]
    );

    // Notify provider with content_id
    await db.query(
      'INSERT INTO notifications (user_id, message, content_id) VALUES (?, ?, ?)',
      [content[0].uploaded_by, `New feedback received on your content "${content[0].title}"`, content_id]
    );

    res.status(201).json({ success: true, message: 'Feedback submitted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const getContentFeedback = async (req, res) => {
  try {
    const { content_id } = req.params;
    const [rows] = await db.query(
      `SELECT f.*, u.name as user_name 
       FROM feedback f 
       JOIN users u ON f.user_id = u.user_id 
       WHERE f.content_id = ? 
       ORDER BY f.created_at DESC`,
      [content_id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = { submitFeedback, getContentFeedback };