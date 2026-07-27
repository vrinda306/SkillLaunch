const express = require('express');
const router = express.Router();
const { getAllUsers, toggleUserStatus, deleteUser, getReports } = require('../controllers/userController');
const { submitFeedback, getContentFeedback } = require('../controllers/feedbackController');
const { updateProgress, getMyProgress } = require('../controllers/progressController');
const { getNotifications, markRead, sendAnnouncement } = require('../controllers/notificationController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const db = require('../config/db');

// ✅ Public stats - no auth needed (for landing page)
router.get('/stats/public', async (req, res) => {
  try {
    const [userStats] = await db.query("SELECT role, COUNT(*) as count FROM users GROUP BY role");
    const [contentStats] = await db.query("SELECT COUNT(*) as count FROM content WHERE approval_status = 'Approved'");
    res.json({ success: true, data: { userStats, contentStats } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Admin - Users
router.get('/users', authenticate, authorizeRoles('Admin'), getAllUsers);
router.put('/users/:user_id/toggle', authenticate, authorizeRoles('Admin'), toggleUserStatus);
router.delete('/users/:user_id', authenticate, authorizeRoles('Admin'), deleteUser);
router.get('/reports', authenticate, authorizeRoles('Admin'), getReports);

// Feedback
router.post('/feedback', authenticate, authorizeRoles('Learner'), submitFeedback);
router.get('/feedback/:content_id', authenticate, getContentFeedback);

// Progress
router.post('/progress', authenticate, authorizeRoles('Learner'), updateProgress);
router.get('/progress', authenticate, authorizeRoles('Learner'), getMyProgress);

// Notifications
router.get('/notifications', authenticate, getNotifications);
router.put('/notifications/read', authenticate, markRead);
router.post('/notifications/announce', authenticate, authorizeRoles('Admin'), sendAnnouncement);

module.exports = router;