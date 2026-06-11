require('dotenv').config();
const express = require('express');
const path = require('path');
const ejs = require('ejs');
const compression = require('compression');
const helmet = require('helmet');
const morgan = require('morgan');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const flash = require('connect-flash');

// Import MongoDB connection
const { connectDB } = require('./config/mongoose');

// Import Routes
const indexRoutes = require('./routes/index');
const pgRoutes = require('./routes/pg');
const studentRoutes = require('./routes/students');
const apiRoutes = require('./routes/api');
const authRoutes = require('./routes/auth');
const messageRoutes = require('./routes/messages');
const ownerAuthRoutes = require('./routes/ownerAuth');
const ownerRoutes = require('./routes/owners');

const app = express();
// remove duplicate: express.urlencoded is added later with JSON

// No SQL env var checks needed for MongoDB

// Enhanced security with Helmet
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'", 'cdnjs.cloudflare.com'],
            styleSrc: ["'self'", "'unsafe-inline'", 'cdnjs.cloudflare.com', 'fonts.googleapis.com'],
            imgSrc: ["'self'", 'data:', '*.example.com'], // Adjust for your image hosts
            fontSrc: ["'self'", 'fonts.gstatic.com']
        }
    },
    crossOriginEmbedderPolicy: false
}));

// Middleware
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public'), {
    maxAge: '1y', // Cache static assets
    setHeaders: (res, path) => {
        if (path.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
        }
    }
}));

// View engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// IIFE to allow async/await in the main function
(async () => {
    try {
        // Connect to MongoDB
        await connectDB();

        // Middleware
        app.use(morgan('dev'));
        app.use(cookieParser());

        // Session configuration
        app.use(session({
            secret: process.env.SESSION_SECRET,
            resave: false,
            saveUninitialized: false,
            cookie: {
                secure: process.env.NODE_ENV === 'production',
                maxAge: 24 * 60 * 60 * 1000 // 1 day
            }
        }));

        // Flash messages
        app.use(flash());

        // Global variables
        app.use((req, res, next) => {
            res.locals.user = req.session.user || null;
            res.locals.owner = req.session.owner || null;
            res.locals.success = req.flash('success');
            res.locals.error = req.flash('error');
            next();
        });

        // Routes
        app.use('/', indexRoutes);
        app.use('/pgs', pgRoutes);
        app.use('/students', studentRoutes);
        app.use('/api', apiRoutes);
        app.use('/auth', authRoutes);
        app.use('/messages', messageRoutes);
        app.use('/owner', ownerAuthRoutes);
        app.use('/owners', ownerRoutes);

        // 404 handler
        app.use((req, res) => {
            res.status(404).render('404', { title: 'Page Not Found' });
        });

        // Error handler
        app.use((err, req, res, next) => {
            console.error('Detailed error:', err);
            console.error(err.stack);
            res.status(500).render('500', {
                title: 'Server Error',
                error: process.env.NODE_ENV === 'development' ? err : null
            });
        });

        // Start server
        const PORT = process.env.PORT || 3000;
        app.listen(PORT, () => {
            console.log(`Server running on port http://localhost:${PORT}`);
        });
    } catch (err) {
        console.error('Failed to initialize server:', err);
        process.exit(1);
    }
})();

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
    console.error('Unhandled Rejection:', err);
    process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    process.exit(1);
});
