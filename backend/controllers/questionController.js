const db = require('../config/db');

// Learner asks a question on a content
const askQuestion = async (req, res) => {
  try {
    const { content_id, question } = req.body;
    if (!content_id || !question?.trim())
      return res.status(400).json({ success: false, message: 'content_id and question are required' });

    const [content] = await db.query(
      'SELECT c.uploaded_by, c.title, u.name as provider_name FROM content c JOIN users u ON c.uploaded_by = u.user_id WHERE c.content_id = ?',
      [content_id]
    );
    if (content.length === 0)
      return res.status(404).json({ success: false, message: 'Content not found' });

    const [result] = await db.query(
      'INSERT INTO questions (content_id, learner_id, question) VALUES (?, ?, ?)',
      [content_id, req.user.user_id, question.trim()]
    );

    await db.query(
      'INSERT INTO notifications (user_id, message, content_id) VALUES (?, ?, ?)',
      [
        content[0].uploaded_by,
        `❓ ${req.user.name} asked a question on your content "${content[0].title}"`,
        content_id
      ]
    );

    res.status(201).json({ success: true, message: 'Question submitted', question_id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Provider replies to a question
const replyToQuestion = async (req, res) => {
  try {
    const { question_id } = req.params;
    const { reply } = req.body;
    if (!reply?.trim())
      return res.status(400).json({ success: false, message: 'Reply is required' });

    const [questions] = await db.query(
      `SELECT q.*, c.title, c.uploaded_by FROM questions q 
       JOIN content c ON q.content_id = c.content_id 
       WHERE q.question_id = ?`,
      [question_id]
    );
    if (questions.length === 0)
      return res.status(404).json({ success: false, message: 'Question not found' });

    const q = questions[0];

    if (q.uploaded_by !== req.user.user_id)
      return res.status(403).json({ success: false, message: 'Not authorized to reply' });

    await db.query(
      'UPDATE questions SET reply = ?, replied_at = CURRENT_TIMESTAMP WHERE question_id = ?',
      [reply.trim(), question_id]
    );

    await db.query(
      'INSERT INTO notifications (user_id, message, content_id) VALUES (?, ?, ?)',
      [
        q.learner_id,
        `💬 ${req.user.name} replied to your question on "${q.title}"`,
        q.content_id
      ]
    );

    res.json({ success: true, message: 'Reply sent' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get all questions for a content (learners see only visible ones)
const getContentQuestions = async (req, res) => {
  try {
    const { content_id } = req.params;
    const [rows] = await db.query(
      `SELECT q.*, u.name as learner_name 
       FROM questions q 
       JOIN users u ON q.learner_id = u.user_id 
       WHERE q.content_id = ? AND q.is_hidden = 0
       ORDER BY q.asked_at DESC`,
      [content_id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Get all questions for provider's content (for provider dashboard Q&A tab)
const getMyContentQuestions = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT q.*, u.name as learner_name, c.title as content_title
       FROM questions q
       JOIN users u ON q.learner_id = u.user_id
       JOIN content c ON q.content_id = c.content_id
       WHERE c.uploaded_by = ?
       ORDER BY q.asked_at DESC`,
      [req.user.user_id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Learner: get their own questions with replies
const getMyLearnerQuestions = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT q.*, c.title as content_title
       FROM questions q
       JOIN content c ON q.content_id = c.content_id
       WHERE q.learner_id = ?
       ORDER BY q.asked_at DESC`,
      [req.user.user_id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Admin: get ALL questions across the platform
const getAllQuestions = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT q.*, u.name as learner_name, c.title as content_title,
              pu.name as provider_name
       FROM questions q
       JOIN users u ON q.learner_id = u.user_id
       JOIN content c ON q.content_id = c.content_id
       JOIN users pu ON c.uploaded_by = pu.user_id
       ORDER BY q.asked_at DESC`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Admin: toggle hide/unhide a question
const toggleHideQuestion = async (req, res) => {
  try {
    const { question_id } = req.params;
    const [rows] = await db.query('SELECT is_hidden FROM questions WHERE question_id = ?', [question_id]);
    if (rows.length === 0)
      return res.status(404).json({ success: false, message: 'Question not found' });

    const newVal = rows[0].is_hidden ? 0 : 1;
    await db.query('UPDATE questions SET is_hidden = ? WHERE question_id = ?', [newVal, question_id]);
    res.json({ success: true, hidden: !!newVal, message: newVal ? 'Question hidden' : 'Question now visible' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Admin: permanently delete a question
const deleteQuestion = async (req, res) => {
  try {
    const { question_id } = req.params;
    const [rows] = await db.query('SELECT question_id FROM questions WHERE question_id = ?', [question_id]);
    if (rows.length === 0)
      return res.status(404).json({ success: false, message: 'Question not found' });

    await db.query('DELETE FROM questions WHERE question_id = ?', [question_id]);
    res.json({ success: true, message: 'Question deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  askQuestion,
  replyToQuestion,
  getContentQuestions,
  getMyContentQuestions,
  getMyLearnerQuestions,
  getAllQuestions,
  toggleHideQuestion,
  deleteQuestion,
};