const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

// ensure db folder exists (important for EXE)
const dbFolder = path.join(process.cwd(), "db");

if (!fs.existsSync(dbFolder)) {
  fs.mkdirSync(dbFolder, { recursive: true });
}

// correct path for EXE
const dbPath = path.join(dbFolder, "placewise.db");

const db = new Database(dbPath);
try {
  db.exec(`PRAGMA foreign_keys = ON;`);
  db.pragma("journal_mode = DELETE");

  db.exec(`
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reg_no TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT UNIQUE,
      password TEXT,
      role TEXT DEFAULT 'student',
      phone TEXT,
      cgpa REAL,
      backlog INTEGER DEFAULT 0,
      skills TEXT DEFAULT '',
      profile_photo TEXT,
      resume TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      required_skills TEXT,
      min_cgpa REAL,
      max_backlog INTEGER,
      company_name TEXT,
      location TEXT,
      ctc TEXT,
      last_date TEXT,
      campus_date TEXT,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER,
      job_id INTEGER,
      status TEXT DEFAULT 'Applied',
      interview_date TEXT,
      interview_time TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(student_id, job_id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER,
      message TEXT,
      type TEXT,
      is_read INTEGER DEFAULT 0,
      is_important INTEGER DEFAULT 0,
      job_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  console.log("Connected to SQLite database ✅");

} catch (err) {
  console.log("DB init error ❌", err);
}

module.exports = db;




// const mysql = require("mysql2");
// require("dotenv").config();

// const db = mysql.createConnection({
//   host: process.env.DB_HOST,
//   user: process.env.DB_USER,
//   password: process.env.DB_PASSWORD,
//   database: process.env.DB_NAME,
//   port: process.env.DB_PORT,
//   ssl: {
//     rejectUnauthorized: false
//   }
// });

// db.connect((err) => {
//   if (err) {
//     console.log("Database connection failed ❌", err);
//   } else {
//     console.log("Connected to MySQL database ✅");
//   }
// });

// module.exports = db;