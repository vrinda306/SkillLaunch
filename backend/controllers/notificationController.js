const db = require('../config/db');
 
const getNotifications = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
      [req.user.user_id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
 
const markRead = async (req, res) => {
  try {
    await db.query(
      'UPDATE notifications SET is_read = TRUE WHERE user_id = ?',
      [req.user.user_id]
    );
    res.json({ success: true, message: 'Notifications marked as read' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
 
const sendAnnouncement = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ success: false, message: 'Message required' });
    const [users] = await db.query('SELECT user_id FROM users WHERE role != "Admin"');
    for (const user of users) {
      await db.query('INSERT INTO notifications (user_id, message) VALUES (?, ?)', [user.user_id, `📢 Announcement: ${message}`]);
    }
    res.json({ success: true, message: 'Announcement sent to all users' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
 
module.exports = { getNotifications, markRead, sendAnnouncement };