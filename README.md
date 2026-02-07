# 🚀 LinkHub - Full-Stack Biolink Platform

A complete biolink platform similar to Linktree/frozi.lol with **real database backend**, user authentication, analytics, and more!

## ✨ Features

### Core Features
- ✅ **User Authentication** - Register, login with JWT tokens
- ✅ **Real Database** - SQLite database with proper schema
- ✅ **Profile Management** - Customize display name, bio, theme
- ✅ **Unlimited Links** - Add, edit, delete, and reorder links
- ✅ **Analytics Dashboard** - Track profile views and link clicks
- ✅ **File Uploads** - Avatar and background image support
- ✅ **Public Profiles** - Share your unique URL
- ✅ **Responsive Design** - Works on all devices

### Technical Features
- 🔐 Secure password hashing with bcrypt
- 🎨 5 color themes
- 📊 Real-time analytics
- 🗄️ SQLite database (easily switch to MySQL/PostgreSQL)
- 🚀 RESTful API
- ⚡ Fast and lightweight

## 📁 Project Structure

```
biolink-app/
├── server/
│   ├── server.js           # Main Express server
│   ├── database.js         # Database helper
│   ├── init-database.js    # Database initialization
│   ├── package.json        # Server dependencies
│   ├── .env               # Environment variables
│   └── middleware/
│       └── auth.js        # Authentication middleware
├── client/
│   └── index.html         # React frontend (single file)
└── README.md              # This file
```

## 🛠️ Installation & Setup

### Prerequisites
- Node.js 14+ and npm
- Basic knowledge of terminal/command line

### Step 1: Install Dependencies

```bash
# Navigate to server directory
cd server

# Install all dependencies
npm install
```

### Step 2: Initialize Database

```bash
# Create and setup database
npm run init-db
```

You should see:
```
✅ Database initialized successfully!
📁 Database location: /path/to/database/biolink.db
```

### Step 3: Configure Environment

Edit `.env` file if needed (default settings work fine):

```env
PORT=3001
JWT_SECRET=your-secret-key-change-this-in-production
DB_PATH=./database/biolink.db
UPLOAD_PATH=./uploads
NODE_ENV=development
```

**Important:** Change `JWT_SECRET` in production!

### Step 4: Start the Server

```bash
# Start the backend server
npm start

# OR for development with auto-reload
npm run dev
```

You should see:
```
╔════════════════════════════════════════╗
║   🚀 BioLink Platform Server Running   ║
╠════════════════════════════════════════╣
║   Port: 3001                           ║
║   Environment: development             ║
║   Database: SQLite                     ║
╚════════════════════════════════════════╝
```

### Step 5: Open the Frontend

Simply open `client/index.html` in your web browser!

**Or** use a simple HTTP server:

```bash
# If you have Python installed
cd client
python -m http.server 8000

# Then open http://localhost:8000
```

## 🎯 Usage

### Creating Your First Account

1. Open the frontend in your browser
2. Click "Get Started"
3. Fill in username, email, and password
4. You're automatically logged in!

### Adding Links

1. In the dashboard, scroll to "Add New Link"
2. Enter link title (e.g., "Instagram")
3. Enter URL (e.g., "https://instagram.com/yourname")
4. Click "Add Link"
5. See it appear in the preview!

### Customizing Your Profile

- Edit "Display Name" for your public name
- Add a "Bio" to tell people about yourself
- Changes save automatically!

### Viewing Your Public Profile

Your profile is accessible at:
```
GET /api/profile/:username
```

Example: `http://localhost:3001/api/profile/johndoe`

## 📡 API Documentation

### Authentication Endpoints

#### Register
```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "password123"
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

#### Get Current User
```http
GET /api/auth/me
Authorization: Bearer YOUR_JWT_TOKEN
```

### Profile Endpoints

#### Update Profile
```http
PUT /api/profile
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json

{
  "display_name": "John Doe",
  "bio": "Developer & Designer",
  "theme": "purple"
}
```

#### Get Public Profile
```http
GET /api/profile/:username
```

### Links Endpoints

#### Get All Links
```http
GET /api/links
Authorization: Bearer YOUR_JWT_TOKEN
```

#### Create Link
```http
POST /api/links
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json

{
  "title": "My Website",
  "url": "https://example.com",
  "icon": "🌐"
}
```

#### Update Link
```http
PUT /api/links/:id
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json

{
  "title": "Updated Title",
  "url": "https://newurl.com",
  "is_active": 1
}
```

#### Delete Link
```http
DELETE /api/links/:id
Authorization: Bearer YOUR_JWT_TOKEN
```

### Analytics Endpoints

#### Get Analytics
```http
GET /api/analytics?period=7days
Authorization: Bearer YOUR_JWT_TOKEN
```

Periods: `7days`, `30days`, `all`

## 🗄️ Database Schema

### Users Table
```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    username TEXT UNIQUE,
    email TEXT UNIQUE,
    password TEXT,
    display_name TEXT,
    bio TEXT,
    avatar_url TEXT,
    theme TEXT DEFAULT 'orange',
    is_premium INTEGER DEFAULT 0,
    created_at DATETIME,
    updated_at DATETIME
)
```

### Links Table
```sql
CREATE TABLE links (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    title TEXT,
    url TEXT,
    icon TEXT,
    position INTEGER,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id)
)
```

### Analytics Table
```sql
CREATE TABLE analytics (
    id INTEGER PRIMARY KEY,
    user_id INTEGER,
    link_id INTEGER,
    event_type TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id)
)
```

## 🔧 Advanced Configuration

### Switching to MySQL

1. Install MySQL driver:
```bash
npm install mysql2
```

2. Update `database.js` to use MySQL instead of SQLite

3. Update connection string in `.env`

### Adding Email Verification

1. Install nodemailer:
```bash
npm install nodemailer
```

2. Add email fields to users table
3. Implement verification routes

### Deploying to Production

1. **Backend:** Deploy to Heroku, Railway, or DigitalOcean
2. **Frontend:** Deploy to Netlify, Vercel, or GitHub Pages
3. **Database:** Use PostgreSQL or MySQL in production
4. **Update:** Change `API_URL` in frontend to your backend URL

Example deployment commands:
```bash
# Heroku
heroku create your-app-name
git push heroku main

# Railway
railway login
railway init
railway up
```

## 🎨 Customization

### Adding More Themes

Edit the theme colors in `server.js` or frontend:

```javascript
const themes = {
    orange: { primary: '#FF6B35', secondary: '#F7931E' },
    purple: { primary: '#667eea', secondary: '#764ba2' },
    // Add more themes here
};
```

### Custom Domain

1. Purchase a domain
2. Point domain to your server IP
3. Update allowed origins in CORS settings

## 🐛 Troubleshooting

### Port Already in Use
```bash
# Change PORT in .env file
PORT=3002
```

### Database Connection Error
```bash
# Re-initialize database
npm run init-db
```

### CORS Error
Make sure your frontend URL is allowed in server CORS settings:
```javascript
app.use(cors({
    origin: 'http://localhost:8000' // Your frontend URL
}));
```

## 📝 License

MIT License - Feel free to use this for your own projects!

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first.

## 📧 Support

Need help? Create an issue in the repository!

---

**Built with ❤️ using Node.js, Express, SQLite, and React**
