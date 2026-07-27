const express = require('express');
const router = express.Router();
const {
  uploadContent, getApprovedContent, getMyContent, getAllContent,
  reviewContent, deleteContent, getContentById,
  incrementViewCount, incrementDownloadCount          // ← add these
} = require('../controllers/contentController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { handleContentUpload } = require('../middleware/upload');

router.get('/',              authenticate, authorizeRoles('Learner', 'Admin'), getApprovedContent);
router.get('/all',           authenticate, authorizeRoles('Admin'), getAllContent);
router.get('/mine',          authenticate, authorizeRoles('ContentProvider'), getMyContent);
router.get('/:content_id',   authenticate, getContentById);
router.post('/upload',       authenticate, authorizeRoles('ContentProvider'), handleContentUpload, uploadContent);
router.put('/:content_id/review',    authenticate, authorizeRoles('Admin'), reviewContent);
router.patch('/:content_id/view',    authenticate, incrementViewCount);      // ← add
router.patch('/:content_id/download',authenticate, incrementViewCount);      // ← add (fix below)
router.delete('/:content_id',        authenticate, deleteContent);

module.exports = router;