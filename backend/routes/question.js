const express = require('express');
const router = express.Router();
const {
  askQuestion,
  replyToQuestion,
  getContentQuestions,
  getMyContentQuestions,
  getMyLearnerQuestions,
  getAllQuestions,
  toggleHideQuestion,
  deleteQuestion,
} = require('../controllers/questionController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

// Learner asks a question
router.post('/', authenticate, authorizeRoles('Learner'), askQuestion);

// Provider replies
router.put('/:question_id/reply', authenticate, authorizeRoles('ContentProvider'), replyToQuestion);

// Get questions for a content (learners + providers can see; hidden ones filtered out)
router.get('/content/:content_id', authenticate, getContentQuestions);

// Get all questions on provider's content (for provider dashboard Q&A tab)
router.get('/mine', authenticate, authorizeRoles('ContentProvider'), getMyContentQuestions);

// Learner: get their own questions with replies
router.get('/mine/learner', authenticate, authorizeRoles('Learner'), getMyLearnerQuestions);

// Admin: view ALL questions across the platform
router.get('/all', authenticate, authorizeRoles('Admin'), getAllQuestions);

// Admin: hide or unhide a question
router.put('/:question_id/hide', authenticate, authorizeRoles('Admin'), toggleHideQuestion);

// Admin: permanently delete a question
router.delete('/:question_id', authenticate, authorizeRoles('Admin'), deleteQuestion);

module.exports = router;