# PG & Student Finder

A web application for finding PG accommodations and connecting with student roommates.

## Features

### For Students
- Create a student profile
- Search for other students based on university, budget, and preferences
- Find potential roommates with similar interests
- View detailed student profiles

### For PG Owners
- List your PG accommodations
- Showcase amenities and features
- Connect with potential tenants

## Technology Stack

- **Backend**: Node.js, Express.js
- **Database**: MySQL (with Sequelize ORM)
- **Frontend**: HTML, CSS, JavaScript, EJS templates
- **Validation**: Express Validator

## Getting Started

### Prerequisites
- Node.js (v12 or higher)
- XAMPP (for MySQL database)

### Database Setup
1. Start XAMPP and ensure MySQL server is running
2. Create a new database named `pg_finder` in phpMyAdmin

### Installation

1. Clone the repository
```
git clone https://github.com/yourusername/pg-finder.git
cd pg-finder
```

2. Install dependencies
```
npm install
```

3. Create a `.env` file in the root directory with the following variables:
```
PORT=3000
DB_NAME=pg_finder
DB_USER=root
DB_PASSWORD=
DB_HOST=localhost
DB_PORT=3306
```

4. Initialize the database with sample data (optional)
```
node scripts/init-db.js
```

5. Start the development server
```
npm run dev
```

6. Visit `http://localhost:3000` in your browser

## API Endpoints

### Student APIs
- `GET /api/students` - Get all active student profiles
- `GET /api/students/search` - Search students with filters
- `GET /api/students/:id` - Get a specific student profile

### PG APIs
- `GET /api/pgs` - Get all PG listings
- `GET /api/pgs/search` - Search PGs with filters

## Project Structure

```
├── config/             # Configuration files
│   └── database.js     # Database connection setup
│
├── models/             # Database models
│   └── sequelize/      # Sequelize models
│       ├── PG.js       # PG model
│       ├── Student.js  # Student model
│       └── index.js    # Model associations
│
├── routes/             # Express routes
│   ├── index.js        # Main routes
│   ├── pg.js           # PG-related routes
│   ├── students.js     # Student-related routes
│   └── api.js          # API routes
│
├── views/              # EJS templates
│   ├── partials/       # Reusable template parts
│   ├── students/       # Student-related views
│   └── ...
│
├── public/             # Static assets
│   ├── css/            # Stylesheets
│   └── js/             # Client-side JavaScript
│
├── scripts/            # Utility scripts
│   └── init-db.js      # Database initialization script
│
├── app.js              # Application entry point
└── package.json        # Project metadata and dependencies
```
