const db = require('../config/db');
 
// Get all users (Admin)
const getAllUsers = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT user_id, name, email, role, status, created_at FROM users ORDER BY created_at DESC'
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
 
// Toggle user status (block/unblock)
const toggleUserStatus = async (req, res) => {
  try {
    const { user_id } = req.params;
    if (parseInt(user_id) === req.user.user_id) {
      return res.status(400).json({ success: false, message: 'Cannot modify your own account' });
    }
    const [users] = await db.query('SELECT * FROM users WHERE user_id = ?', [user_id]);
    if (users.length === 0) return res.status(404).json({ success: false, message: 'User not found' });
    const newStatus = !users[0].status;
    await db.query('UPDATE users SET status = ? WHERE user_id = ?', [newStatus, user_id]);
    res.json({ success: true, message: `User ${newStatus ? 'unblocked' : 'blocked'} successfully` });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
 
// Delete user (Admin)
const deleteUser = async (req, res) => {
  try {
    const { user_id } = req.params;
    if (parseInt(user_id) === req.user.user_id) {
      return res.status(400).json({ success: false, message: 'Cannot delete your own account' });
    }
    await db.query('DELETE FROM users WHERE user_id = ?', [user_id]);
    res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
 
// Admin reports
const getReports = async (req, res) => {
  try {
    const [userStats] = await db.query(
      "SELECT role, COUNT(*) as count FROM users GROUP BY role"
    );
    const [contentStats] = await db.query(
      "SELECT approval_status, COUNT(*) as count FROM content GROUP BY approval_status"
    );
    const [progressStats] = await db.query(
      "SELECT status, COUNT(*) as count FROM progress GROUP BY status"
    );
    const [recentContent] = await db.query(
      `SELECT c.title, c.type, c.approval_status, u.name as uploader, c.created_at 
       FROM content c JOIN users u ON c.uploaded_by = u.user_id 
       ORDER BY c.created_at DESC LIMIT 5`
    );
    res.json({ success: true, data: { userStats, contentStats, progressStats, recentContent } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
 
module.exports = { getAllUsers, toggleUserStatus, deleteUser, getReports };