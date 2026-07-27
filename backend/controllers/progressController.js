const db = require('../config/db');

const updateProgress = async (req, res) => {
  try {
    const { content_id, status } = req.body;
    if (!content_id || !status)
      return res.status(400).json({ success: false, message: 'content_id and status required' });

    const validStatuses = ['Viewed', 'Downloaded'];
    if (!validStatuses.includes(status))
      return res.status(400).json({ success: false, message: 'Invalid status' });

    const columnMap = { Viewed: 'has_viewed', Downloaded: 'has_downloaded' };
    const column = columnMap[status];

    const [existing] = await db.query(
      'SELECT * FROM progress WHERE user_id = ? AND content_id = ?',
      [req.user.user_id, content_id]
    );

    if (existing.length > 0) {
      const alreadyDone = existing[0][column] === 1;

      await db.query(
        `UPDATE progress SET ${column} = 1, accessed_at = CURRENT_TIMESTAMP
         WHERE user_id = ? AND content_id = ?`,
        [req.user.user_id, content_id]
      );

      // Only increment if this flag wasn't already set
      if (!alreadyDone) {
        if (status === 'Viewed') {
          await db.query('UPDATE content SET view_count = view_count + 1 WHERE content_id = ?', [content_id]);
        } else if (status === 'Downloaded') {
          await db.query('UPDATE content SET download_count = download_count + 1 WHERE content_id = ?', [content_id]);
        }
      }
    } else {
      await db.query(
        `INSERT INTO progress (user_id, content_id, has_viewed, has_downloaded)
         VALUES (?, ?, ?, ?)`,
        [
          req.user.user_id,
          content_id,
          status === 'Viewed'     ? 1 : 0,
          status === 'Downloaded' ? 1 : 0,
        ]
      );

      // First time — always increment
      if (status === 'Viewed') {
        await db.query('UPDATE content SET view_count = view_count + 1 WHERE content_id = ?', [content_id]);
      } else if (status === 'Downloaded') {
        await db.query('UPDATE content SET download_count = download_count + 1 WHERE content_id = ?', [content_id]);
      }
    }

    res.json({ success: true, message: 'Progress updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
const getMyProgress = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.*, c.title, c.type
       FROM progress p
       JOIN content c ON p.content_id = c.content_id
       WHERE p.user_id = ?
       ORDER BY p.accessed_at DESC`,
      [req.user.user_id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = { updateProgress, getMyProgress };