# SkillLaunch Backend Setup

This is the simple setup for the backend.

Files used:

- `backend/schema.sql`
- `backend/.env.example`

## Ubuntu

### 1. Install Node.js and npm

```bash
sudo apt update
sudo apt install -y nodejs npm
node -v
npm -v
```

### 2. Install MySQL

```bash
sudo apt update
sudo apt install -y mysql-server
sudo systemctl enable mysql
sudo systemctl start mysql
mysql --version
```

### 3. Create the database

Go to the backend folder:

```bash
cd backend
```

Then use the simple Ubuntu method:

```bash
sudo mysql
```

Then paste:

```sql
SOURCE schema.sql;
exit;
```

### 4. Create `.env`

```bash
cd backend
cp .env.example .env
```

Edit `.env` and use your real MySQL password:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=skilllaunch
JWT_SECRET=skilllaunch_super_secret_key_change_me
JWT_EXPIRES_IN=7d
OPENROUTER_API_KEY=sk-or-your_openrouter_key_here
```

### 5. Install backend packages

```bash
cd backend
npm install
```

### 6. Run backend

```bash
cd backend
npm run dev
```

Backend runs on:

```text
http://localhost:5000
```

Test:

```bash
curl http://localhost:5000/
```

### What to do next

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Then edit `.env` and make sure these values are set:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=skilllaunch
PORT=5000
```

## Windows

### 1. Install Node.js

Open PowerShell:

```powershell
winget install OpenJS.NodeJS.LTS
node -v
npm -v
```

### 2. Install MySQL

```powershell
winget install Oracle.MySQL
```

After installing MySQL, make sure you know the `root` password you set.

### 3. Create the database

Open Command Prompt or PowerShell in the project root:

```powershell
cd C:\path\to\SkillLaunch-main
mysql -u root -p < backend\schema.sql
```

If `< backend\schema.sql` does not work in your PowerShell setup, use MySQL Workbench and run the SQL from `backend\schema.sql`.

### 4. Create `.env`

```powershell
cd C:\path\to\SkillLaunch-main\backend
copy .env.example .env
```

Edit `.env` and use your real MySQL password:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_root_password
DB_NAME=skilllaunch
JWT_SECRET=skilllaunch_super_secret_key_change_me
JWT_EXPIRES_IN=7d
OPENROUTER_API_KEY=sk-or-your_openrouter_key_here
```

### 5. Install backend packages

```powershell
cd C:\path\to\SkillLaunch-main\backend
npm install
```

### 6. Run backend

```powershell
cd C:\path\to\SkillLaunch-main\backend
npm run dev
```

Backend runs on:

```text
http://localhost:5000
```

### What to do next

```powershell
cd C:\path\to\SkillLaunch-main\backend
copy .env.example .env
npm install
npm run dev
```

Then edit `.env` and make sure these values are set:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_root_password
DB_NAME=skilllaunch
PORT=5000
```

## Default admin login

- Email: `admin@skilllaunch.com`
- Password: `admin123`
