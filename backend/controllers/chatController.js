require('dotenv').config();
const OpenAI = require('openai');

const chat = async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ success: false, message: 'No message provided' });

  const client = new OpenAI({
    apiKey: process.env.OPENROUTER_API_KEY,
    baseURL: 'https://openrouter.ai/api/v1',
  });

  try {
    // Fetch available free models dynamically
    const modelsRes = await fetch('https://openrouter.ai/api/v1/models', {
      headers: { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}` }
    });
    const modelsData = await modelsRes.json();
    const freeModels = modelsData.data
      .filter(m => m.id.endsWith(':free'))
      .map(m => m.id);

    console.log('Available free models:', freeModels);

    for (const model of freeModels) {
      try {
        const response = await client.chat.completions.create({
          model,
          messages: [{ role: 'user', content: message }],
        });
        console.log('Working model:', model);
        return res.json({ success: true, reply: response.choices[0].message.content });
      } catch (err) {
        console.log(`Model ${model} failed, trying next...`);
      }
    }

    res.status(500).json({ success: false, message: 'All models busy. Try again later.' });
  } catch (err) {
    console.error('Error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { chat };