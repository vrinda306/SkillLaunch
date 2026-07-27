require('dotenv').config();
const path = require('path');
const express = require('express');
const cors    = require('cors');
const app     = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth',      require('./routes/auth'));
app.use('/api/content',   require('./routes/content'));
app.use('/api/questions', require('./routes/question'));   // ← ADD THIS LINE
app.use('/api',           require('./routes/api'));
app.use('/api/chat',      require('./routes/chat'));

app.get('/', (req, res) => res.json({ message: 'SkillLaunch API running' }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server on port ${PORT}`));