const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const db = require('./database');
const authMiddleware = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Create uploads directory
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer configuration for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        
        if (mimetype && extname) {
            return cb(null, true);
        }
        cb(new Error('Only image files are allowed!'));
    }
});

// ==================== AUTH ROUTES ====================

// Register
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Validation
        if (!username || !email || !password) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }

        // Check if user exists
        const existingUser = await db.get(
            'SELECT * FROM users WHERE username = ? OR email = ?',
            [username, email]
        );

        if (existingUser) {
            return res.status(400).json({ error: 'Username or email already exists' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const result = await db.run(
            'INSERT INTO users (username, email, password, display_name) VALUES (?, ?, ?, ?)',
            [username, email, hashedPassword, username]
        );

        // Generate token
        const token = jwt.sign(
            { userId: result.id, username },
            process.env.JWT_SECRET,
            { expiresIn: '30d' }
        );

        res.status(201).json({
            message: 'User created successfully',
            token,
            user: {
                id: result.id,
                username,
                email,
                display_name: username
            }
        });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await db.get(
            'SELECT * FROM users WHERE email = ? OR username = ?',
            [email, email]
        );

        if (!user) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { userId: user.id, username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: '30d' }
        );

        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                display_name: user.display_name,
                bio: user.bio,
                avatar_url: user.avatar_url,
                theme: user.theme,
                is_premium: user.is_premium
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get current user
app.get('/api/auth/me', authMiddleware, async (req, res) => {
    try {
        const user = await db.get(
            'SELECT id, username, email, display_name, bio, avatar_url, background_url, theme, is_premium, created_at FROM users WHERE id = ?',
            [req.userId]
        );

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json(user);
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// ==================== PROFILE ROUTES ====================

// Update profile
app.put('/api/profile', authMiddleware, async (req, res) => {
    try {
        const { display_name, bio, theme } = req.body;

        await db.run(
            'UPDATE users SET display_name = ?, bio = ?, theme = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [display_name, bio, theme, req.userId]
        );

        res.json({ message: 'Profile updated successfully' });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Upload avatar
app.post('/api/profile/avatar', authMiddleware, upload.single('avatar'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const avatarUrl = `/uploads/${req.file.filename}`;
        
        await db.run(
            'UPDATE users SET avatar_url = ? WHERE id = ?',
            [avatarUrl, req.userId]
        );

        res.json({ avatar_url: avatarUrl });
    } catch (error) {
        console.error('Upload avatar error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get public profile
app.get('/api/profile/:username', async (req, res) => {
    try {
        const user = await db.get(
            'SELECT id, username, display_name, bio, avatar_url, background_url, theme, is_premium FROM users WHERE username = ?',
            [req.params.username]
        );

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const links = await db.all(
            'SELECT id, title, url, icon, position FROM links WHERE user_id = ? AND is_active = 1 ORDER BY position ASC',
            [user.id]
        );

        // Track profile view
        await db.run(
            'INSERT INTO analytics (user_id, event_type) VALUES (?, ?)',
            [user.id, 'profile_view']
        );

        res.json({ ...user, links });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// ==================== LINKS ROUTES ====================

// Get user links
app.get('/api/links', authMiddleware, async (req, res) => {
    try {
        const links = await db.all(
            'SELECT * FROM links WHERE user_id = ? ORDER BY position ASC',
            [req.userId]
        );

        res.json(links);
    } catch (error) {
        console.error('Get links error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Create link
app.post('/api/links', authMiddleware, async (req, res) => {
    try {
        const { title, url, icon } = req.body;

        if (!title || !url) {
            return res.status(400).json({ error: 'Title and URL are required' });
        }

        // Get max position
        const maxPos = await db.get(
            'SELECT MAX(position) as max_pos FROM links WHERE user_id = ?',
            [req.userId]
        );

        const position = (maxPos?.max_pos || 0) + 1;

        const result = await db.run(
            'INSERT INTO links (user_id, title, url, icon, position) VALUES (?, ?, ?, ?, ?)',
            [req.userId, title, url, icon || null, position]
        );

        res.status(201).json({
            id: result.id,
            title,
            url,
            icon,
            position
        });
    } catch (error) {
        console.error('Create link error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Update link
app.put('/api/links/:id', authMiddleware, async (req, res) => {
    try {
        const { title, url, icon, is_active } = req.body;

        await db.run(
            'UPDATE links SET title = ?, url = ?, icon = ?, is_active = ? WHERE id = ? AND user_id = ?',
            [title, url, icon, is_active !== undefined ? is_active : 1, req.params.id, req.userId]
        );

        res.json({ message: 'Link updated successfully' });
    } catch (error) {
        console.error('Update link error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete link
app.delete('/api/links/:id', authMiddleware, async (req, res) => {
    try {
        await db.run(
            'DELETE FROM links WHERE id = ? AND user_id = ?',
            [req.params.id, req.userId]
        );

        res.json({ message: 'Link deleted successfully' });
    } catch (error) {
        console.error('Delete link error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Reorder links
app.put('/api/links/reorder', authMiddleware, async (req, res) => {
    try {
        const { links } = req.body; // Array of {id, position}

        for (const link of links) {
            await db.run(
                'UPDATE links SET position = ? WHERE id = ? AND user_id = ?',
                [link.position, link.id, req.userId]
            );
        }

        res.json({ message: 'Links reordered successfully' });
    } catch (error) {
        console.error('Reorder links error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Track link click
app.post('/api/links/:id/click', async (req, res) => {
    try {
        const link = await db.get('SELECT * FROM links WHERE id = ?', [req.params.id]);
        
        if (!link) {
            return res.status(404).json({ error: 'Link not found' });
        }

        await db.run(
            'INSERT INTO analytics (user_id, link_id, event_type, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)',
            [link.user_id, link.id, 'link_click', req.ip, req.headers['user-agent']]
        );

        res.json({ message: 'Click tracked' });
    } catch (error) {
        console.error('Track click error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// ==================== ANALYTICS ROUTES ====================

// Get analytics
app.get('/api/analytics', authMiddleware, async (req, res) => {
    try {
        const { period = '7days' } = req.query;

        let dateFilter = '';
        if (period === '7days') {
            dateFilter = "AND created_at >= date('now', '-7 days')";
        } else if (period === '30days') {
            dateFilter = "AND created_at >= date('now', '-30 days')";
        } else if (period === 'all') {
            dateFilter = '';
        }

        // Total views
        const totalViews = await db.get(
            `SELECT COUNT(*) as count FROM analytics WHERE user_id = ? AND event_type = 'profile_view' ${dateFilter}`,
            [req.userId]
        );

        // Total clicks
        const totalClicks = await db.get(
            `SELECT COUNT(*) as count FROM analytics WHERE user_id = ? AND event_type = 'link_click' ${dateFilter}`,
            [req.userId]
        );

        // Clicks per link
        const clicksPerLink = await db.all(
            `SELECT l.id, l.title, COUNT(*) as clicks 
             FROM analytics a 
             JOIN links l ON a.link_id = l.id 
             WHERE a.user_id = ? AND a.event_type = 'link_click' ${dateFilter}
             GROUP BY l.id, l.title 
             ORDER BY clicks DESC`,
            [req.userId]
        );

        // Views over time
        const viewsOverTime = await db.all(
            `SELECT DATE(created_at) as date, COUNT(*) as count 
             FROM analytics 
             WHERE user_id = ? AND event_type = 'profile_view' ${dateFilter}
             GROUP BY DATE(created_at) 
             ORDER BY date ASC`,
            [req.userId]
        );

        res.json({
            total_views: totalViews.count,
            total_clicks: totalClicks.count,
            clicks_per_link: clicksPerLink,
            views_over_time: viewsOverTime
        });
    } catch (error) {
        console.error('Get analytics error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// ==================== ADMIN/STATS ROUTES ====================

// Get platform stats
app.get('/api/stats', async (req, res) => {
    try {
        const totalUsers = await db.get('SELECT COUNT(*) as count FROM users');
        const premiumUsers = await db.get('SELECT COUNT(*) as count FROM users WHERE is_premium = 1');
        const totalViews = await db.get('SELECT COUNT(*) as count FROM analytics WHERE event_type = "profile_view"');

        res.json({
            total_users: totalUsers.count,
            premium_users: premiumUsers.count,
            total_views: totalViews.count
        });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════╗
║   🚀 BioLink Platform Server Running   ║
╠════════════════════════════════════════╣
║   Port: ${PORT}                         ║
║   Environment: ${process.env.NODE_ENV}              ║
║   Database: SQLite                     ║
╚════════════════════════════════════════╝
    `);
});

module.exports = app;
