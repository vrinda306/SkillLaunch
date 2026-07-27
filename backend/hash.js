const bcrypt = require('bcryptjs');

const enteredPassword = 'admin123';

// 👇 paste the hash you got from DB
const storedHash = '$2b$10$j2UHiQthMw/xI5aPI56mUO0mvOoEY6x31umi5ZdMHB1zU.HFIjub2';

bcrypt.compare(enteredPassword, storedHash).then(result => {
  console.log("Match result:", result);
});