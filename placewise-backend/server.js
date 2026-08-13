const express = require("express");
const db = require("./db/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const csv = require("csv-parser");
const pdfParse = require("pdf-parse");
const app = express();
const path = require("path");


db.serialize(); 
// ================= CONFIG =================
const SECRET_KEY = "placewise_secret";
const ADMIN_SECRET = "placewise_admin_123";

// ================= PATH ===================
const csvPath = path.join(__dirname, "data", "student_and_admin_data.csv");
const uploadsPath = path.join(process.cwd(), "uploads");

// create folder if not exists
if (!fs.existsSync(uploadsPath)) {
  fs.mkdirSync(uploadsPath, { recursive: true });
}
// ================= MIDDLEWARE =================
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(uploadsPath));


// ================= MULTER =================
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsPath),
  filename: (req, file, cb) =>
    cb(null, Date.now() + "-" + file.originalname)
});

// ================ MULTER PHOTO ================
const uploadPhoto = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only images allowed ❌"), false);
    }
  }
});


// ================= MULTER PDF =================
const uploadPDF = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF allowed ❌"), false);
    }
  }
});

// ================= MULTER CSV =================
const uploadCSV = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === "text/csv" ||
      file.originalname.endsWith(".csv")
    ) {
      cb(null, true);
    } else {
      cb(new Error("Only CSV allowed ❌"), false);
    }
  }
});

// clean skill
const cleanSkills = (skills) => {
  return (skills || "")
    .toLowerCase()
    .split(",")
    .map(s => s.trim().replace(/\s+/g, "")) // remove spaces
    .filter(s => s !== "");
};

// ================= MATCH FUNCTION =================
const calculateMatch = (studentSkills, jobSkills) => {
  const s = cleanSkills(studentSkills);
  const j = cleanSkills(jobSkills);

  const match = s.filter(skill => j.includes(skill));

  return j.length
    ? Math.round((match.length / j.length) * 100)
    : 0;
};

// pdf parser
const SKILLS_DB = [
  "java", "spring", "springboot",
  "python", "django", "flask",
  "c", "c++",
  "javascript", "node", "nodejs", "express",
  "react", "reactjs",
  "html", "css", "bootstrap",
  "mysql", "sql", "mongodb",
  "git", "github"
];

const extractSkills = (text) => {
  const lower = text.toLowerCase();

  return SKILLS_DB.filter(skill =>
    lower.includes(skill)
  );
};


// ================= TEST =================
app.get("/", (req, res) => {
  res.send("Backend running 🚀");
});

// ================= AUTH =================


// ================= TOKEN =================
const verifyToken = (req, res, next) => {
  const token = req.headers["authorization"]?.split(" ")[1];

  if (!token) return res.status(403).json({ message: "No token" });

  try {
    req.user = jwt.verify(token, SECRET_KEY);
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
};


// 📥 UPLOAD CSV (ADMIN ONLY)
app.post("/upload-csv", verifyToken, uploadCSV.single("file"), (req, res) => {
  console.log("UPLOAD CSV HIT ✅");

  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied ❌" });
  }

  const results = [];

  // ✅ DEFINE QUERIES (IMPORTANT FIX)
  const update = db.prepare(
    "UPDATE students SET name=?, cgpa=?, backlog=? WHERE reg_no=?"
  );

const insert = db.prepare(`
  INSERT INTO students
  (reg_no, name, cgpa, backlog, password, role)
  VALUES (?, ?, ?, ?, ?, 'student')
`);

  fs.createReadStream(req.file.path)
    .pipe(csv())
    .on("data", (data) => {
      results.push(data);
    })
    .on("end", () => {

      results.forEach((row) => {
        const reg_no = row["Registration_Number"];
        const name = row["Name"];
        const cgpa = row["CGPA"];
        const backlog = row["Backlogs"];

        if (!reg_no) {
          console.log("Skipping invalid row:", row);
          return;
        }

        const existing = db
          .prepare("SELECT reg_no FROM students WHERE reg_no=?")
          .get(reg_no);

        if (existing) {
          update.run(name, cgpa, backlog, reg_no);
        } else {
          let password = "";

          if (reg_no === "student123") {
            password = bcrypt.hashSync("student123", 10);
          }

          insert.run(reg_no, name, cgpa, backlog, password);
        }
      });

      res.json({ message: "CSV Uploaded ✅" });
    });
});

// REGISTER
app.post("/register", async (req, res) => {
  const { name, email, password, role, phone, adminCode, reg_no } = req.body;

  try {
    // ================= ADMIN REGISTER =================
    if (role === "admin") {
      if (adminCode !== ADMIN_SECRET) {
        return res.status(403).json({ message: "Invalid Admin Code ❌" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      try {
        const stmt = db.prepare(`
          INSERT INTO students (reg_no, name, email, password, role, phone)
          VALUES (?, ?, ?, ?, ?, ?)
        `);

        const result = stmt.run(
          reg_no,
          name,
          email,
          hashedPassword,
          "admin",
          phone
        );

        const token = jwt.sign(
          { id: result.lastInsertRowid, role: "admin" },
          SECRET_KEY
        );

        return res.json({ message: "Admin Registered ✅" });
      } catch (err) {
        if (err.message.includes("UNIQUE")) {
          return res.status(400).json({ message: "Already exists ❌" });
        }
        return res.status(500).json({ message: "Database error" });
      }
    }

    // ================= STUDENT REGISTER =================

    // 🔍 CHECK if student exists from CSV
    const student = db
      .prepare("SELECT * FROM students WHERE reg_no=?")
      .get(reg_no);

    if (!student) {
      return res.status(403).json({
        message: "You are not authorized (Not in college data) ❌"
      });
    }

    // 🚫 Already registered
    if (student.password && student.password !== "") {
      return res.status(400).json({
        message: "Already registered, please login ❌"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    try {
      db.prepare(`
        UPDATE students 
        SET email=?, password=?, phone=?, role='student'
        WHERE reg_no=?
      `).run(email, hashedPassword, phone, reg_no);

      const token = jwt.sign(
        { id: student.id, role: "student" },
        SECRET_KEY
      );

      res.json({ message: "Registered successfully ✅" });

    } catch (err2) {
      return res.status(500).json(err2);
    }

  } catch (error) {
    res.status(500).json({ message: "Error" });
  }
});

// LOGIN
app.post("/login", async (req, res) => {
  const { reg_no, password } = req.body;

  try {
    const user = db.prepare(
      "SELECT * FROM students WHERE reg_no = ?"
    ).get(reg_no);

    if (!user) {
      return res.status(401).json({ message: "Invalid ❌" });
    }

    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.status(401).json({ message: "Invalid ❌" });
    }

    const token = jwt.sign(
      { id: user.id, reg_no: user.reg_no, role: user.role },
      SECRET_KEY,
      { expiresIn: "2h" }
    );

    res.json({ token });

  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});


// ================= JOBS =================

// CREATE JOB
app.post("/jobs", verifyToken, (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Access denied" });

  const {
    title,
    description,
    required_skills,
    min_cgpa,
    max_backlog,
    company_name,
    location,
    ctc,
    last_date,
    campus_date
  } = req.body;

  try {
    // 1️⃣ INSERT JOB (SQLite style)
    const insertJob = db.prepare(`
      INSERT INTO jobs 
      (title, description, required_skills, min_cgpa, max_backlog, company_name, location, ctc, last_date, campus_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insertJob.run(
      title,
      description,
      required_skills,
      min_cgpa,
      max_backlog,
      company_name,
      location,
      ctc,
      last_date || null,
      campus_date || null
    );

    // 2️⃣ GET STUDENTS
    const students = db.prepare(`
      SELECT id, cgpa, backlog FROM students WHERE role='student'
    `).all();

    const message = `New job posted: ${title} 🚀`;

    const insertNotification = db.prepare(`
      INSERT INTO notifications (student_id, message)
      VALUES (?, ?)
    `);

    // 3️⃣ SEND NOTIFICATIONS
    students.forEach((s) => {
      if (s.cgpa >= min_cgpa && s.backlog <= max_backlog) {
        insertNotification.run(s.id, message);
      }
    });

    res.json({
      message: "Job created + notifications sent ✅",
      jobId: result.lastInsertRowid
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


app.put("/jobs/:id", verifyToken, (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Access denied" });

  const {
    title,
    description,
    required_skills,
    min_cgpa,
    max_backlog,
    company_name,
    location,
    ctc,
    last_date,
    campus_date
  } = req.body;

  try {
    // 1️⃣ UPDATE JOB
    const updateJob = db.prepare(`
      UPDATE jobs SET 
        title=?, 
        description=?, 
        required_skills=?, 
        min_cgpa=?, 
        max_backlog=?,
        company_name=?, 
        location=?, 
        ctc=?, 
        last_date=?, 
        campus_date=?
      WHERE id=?
    `);

    updateJob.run(
      title,
      description,
      required_skills,
      min_cgpa,
      max_backlog,
      company_name,
      location,
      ctc,
      last_date || null,
      campus_date || null,
      req.params.id
    );

    // 2️⃣ NOTIFICATION MESSAGE (same feature)
    const message = `Job updated: ${title} 🔄`;

    // 3️⃣ GET STUDENTS (same logic)
    const students = db.prepare(
      "SELECT id, cgpa, backlog FROM students WHERE role='student'"
    ).all();

    const insertNotification = db.prepare(`
      INSERT INTO notifications (student_id, message)
      VALUES (?, ?)
    `);

    // 4️⃣ SEND NOTIFICATIONS (unchanged logic)
    students.forEach((s) => {
      if (s.cgpa >= min_cgpa && s.backlog <= max_backlog) {
        insertNotification.run(s.id, message);
      }
    });

    // 5️⃣ RESPONSE (same output)
    res.json({ message: "Updated ✅" });

  } catch (err) {
    res.status(500).json(err);
  }
});

// GET JOBS (SQLite version)
app.get("/jobs", verifyToken, (req, res) => {
  try {
    // ✅ ADMIN → get all jobs
    if (req.user.role === "admin") {
      const jobs = db.prepare("SELECT * FROM jobs").all();
      return res.json(jobs);
    }

    // ✅ STUDENT → filter eligible jobs
    const userId = req.user.id;

    const student = db
      .prepare("SELECT cgpa, backlog FROM students WHERE id=?")
      .get(userId);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    const jobs = db.prepare("SELECT * FROM jobs").all();

    const eligibleJobs = jobs.filter(job =>
      student.cgpa >= job.min_cgpa &&
      student.backlog <= job.max_backlog
    );

    return res.json(eligibleJobs);

  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});


app.put("/jobs/:jobId/schedule-interview", verifyToken, (req, res) => {
  const { jobId } = req.params;
  const { interview_date, interview_time, type, student_id } = req.body;

  try {
    // ================= 1. UPDATE INTERVIEW =================
    if (type === "all") {
      db.prepare(`
        UPDATE applications
        SET interview_date = ?, interview_time = ?
        WHERE job_id = ?
      `).run(interview_date, interview_time, jobId);

    } else if (type === "shortlisted") {
      db.prepare(`
        UPDATE applications
        SET interview_date = ?, interview_time = ?
        WHERE job_id = ? AND status = 'Shortlisted'
      `).run(interview_date, interview_time, jobId);

    } else if (type === "single") {
      db.prepare(`
        UPDATE applications
        SET interview_date = ?, interview_time = ?
        WHERE job_id = ? AND student_id = ?
      `).run(interview_date, interview_time, jobId, student_id);

    } else {
      return res.status(400).json({ message: "Invalid type ❌" });
    }

    // ================= 2. GET TARGET STUDENTS =================
    let students = [];

    if (type === "all") {
      students = db.prepare(`
        SELECT student_id FROM applications WHERE job_id = ?
      `).all(jobId);

    } else if (type === "shortlisted") {
      students = db.prepare(`
        SELECT student_id FROM applications 
        WHERE job_id = ? AND status = 'Shortlisted'
      `).all(jobId);

    } else if (type === "single") {
      students = db.prepare(`
        SELECT student_id FROM applications 
        WHERE job_id = ? AND student_id = ?
      `).all(jobId, student_id);
    }

    // ================= 3. SEND NOTIFICATIONS =================
    const message = `Interview scheduled on ${interview_date} at ${interview_time} 📅`;

    const insertNotification = db.prepare(`
      INSERT INTO notifications (student_id, message)
      VALUES (?, ?)
    `);

    for (const s of students) {
      insertNotification.run(s.student_id, message);
    }

    return res.json({ message: "Interview scheduled + notifications sent ✅" });

  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});
// ================= APPLICATION =================

// APPLY
app.post("/apply", verifyToken, (req, res) => {
  const student_id = req.user.id;
  const { job_id } = req.body;
  
  try {
    // ================= 1. GET STUDENT =================
    const student = db.prepare(`
      SELECT cgpa, backlog 
      FROM students 
      WHERE id = ?
    `).get(student_id);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    // ================= 2. GET JOB =================
    const job = db.prepare(`
      SELECT min_cgpa, max_backlog 
      FROM jobs 
      WHERE id = ?
    `).get(job_id);

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    // ================= 3. ELIGIBILITY CHECK =================
    if (student.cgpa < job.min_cgpa || student.backlog > job.max_backlog) {
      return res.status(403).json({ message: "Not eligible ❌" });
    }

    // ================= 4. CHECK ALREADY APPLIED =================
    const existing = db.prepare(`
      SELECT * FROM applications 
      WHERE student_id = ? AND job_id = ?
    `).get(student_id, job_id);

    if (existing) {
      return res.json({ message: "Already applied" });
    }

    // ================= 5. INSERT APPLICATION =================
    db.prepare(`
      INSERT INTO applications (student_id, job_id, status)
      VALUES (?, ?, 'Applied')
    `).run(student_id, job_id);

    return res.json({ message: "Applied ✅" });

  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});


// Admin view applications(with match %)
app.get("/applications/:jobId", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  try {
    const jobId = req.params.jobId;

    // ================= 1. GET JOB SKILLS =================
    const job = db.prepare(`
      SELECT required_skills 
      FROM jobs 
      WHERE id = ?
    `).get(jobId);

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    const jobSkills = job.required_skills || "";

    // ================= 2. GET APPLICATIONS =================
    const apps = db.prepare(`
      SELECT 
        a.id,
        a.student_id,
        s.name,
        s.email,
        s.skills,
        s.resume,
        a.status,
        a.created_at AS applied_at
      FROM applications a
      JOIN students s ON a.student_id = s.id
      WHERE a.job_id = ?
    `).all(jobId);

    // ================= 3. PROCESS RESULT =================
    const result = apps.map(app => {
      const match = calculateMatch(app.skills, jobSkills);

      const sSkills = cleanSkills(app.skills);
      const jSkills = cleanSkills(jobSkills);

      const missingSkills = jSkills.filter(
        skill => !sSkills.includes(skill)
      );

      let recommendation = "Reject ❌";

      if (match >= 70) recommendation = "Strong Fit ✅";
      else if (match >= 40) recommendation = "Moderate Fit ⚠️";

      const resumeScreened = app.resume
        ? "Resume Uploaded ✅"
        : "No Resume ❌";

      return {
        ...app,
        match_score: match,
        missing_skills: missingSkills,
        recommendation,
        resume_screening: resumeScreened
      };
    });

    return res.json(result);

  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// UPDATE STATUS
app.put("/applications/:id", verifyToken, (req, res) => {
  const { status, interview_date, interview_time } = req.body;

  try {
    const applicationId = req.params.id;
  
    
    // ================= 1. GET STUDENT ID =================
    const application = db.prepare(`
      SELECT student_id, job_id 
      FROM applications 
      WHERE id = ?
      `).get(applicationId);
      
      if (!application) {
        return res.status(404).json({ message: "Application not found" });
      }
      
      const studentId = application.student_id;


    // ================= 2. UPDATE APPLICATION =================
    db.prepare(`
      UPDATE applications 
      SET status = ?, interview_date = ?, interview_time = ?
      WHERE id = ?
    `).run(
      status,
      interview_date || null,
      interview_time || null,
      applicationId
    );

    // ================= 3. GET COMPANY NAME =================
    const job = db.prepare(`
      SELECT j.company_name 
      FROM jobs j
      WHERE j.id = ?
    `).get(application.job_id);

    const company = job?.company_name || "Company";

    // ================= 4. BUILD MESSAGE =================
    let message = "";

    if (status === "Shortlisted") {
      message = `You are shortlisted for ${company} 🎉`;
    } else if (status === "Selected") {
      message = `Congratulations! Selected for ${company} ✅`;
    } else if (status === "Rejected") {
      message = `Application rejected by ${company} ❌`;
    } else {
      message = `Status updated by ${company}: ${status}`;
    }

    // ================= 5. INSERT NOTIFICATION =================
    db.prepare(`
      INSERT INTO notifications (student_id, message)
      VALUES (?, ?)
    `).run(studentId, message);

    return res.json({ message: "Updated ✅" });

  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// STUDENT APPLICATIONS
app.get("/my-applications", verifyToken, (req, res) => {
  try {
    const result = db.prepare(`
      SELECT 
        a.id,
        a.job_id,
        a.created_at,
        a.status,

        j.title,
        j.company_name,
        j.min_cgpa,

        COALESCE(j.description, 'No description') AS description,
        COALESCE(j.required_skills, 'Not specified') AS required_skills,
        COALESCE(j.location, 'Not specified') AS location,
        COALESCE(j.ctc, 'Not disclosed') AS ctc,
        COALESCE(j.last_date, '') AS last_date,
        COALESCE(j.campus_date, '') AS campus_date

      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      WHERE a.student_id = ?
    `).all(req.user.id);

    return res.json(result);

  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

app.delete("/applications/:jobId", verifyToken, (req, res) => {
  try {
    const student_id = req.user.id;
    const job_id = req.params.jobId;

    const result = db.prepare(`
      DELETE FROM applications 
      WHERE student_id = ? AND job_id = ?
    `).run(student_id, job_id);

    // SQLite uses "changes" instead of affectedRows
    if (result.changes === 0) {
      return res.status(404).json({ message: "Application not found ❌" });
    }

    return res.json({ message: "Application withdrawn ✅" });

  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});


// ================= PROFILE =================
app.get("/profile", verifyToken, (req, res) => {
  try {
    const user = db
      .prepare("SELECT * FROM students WHERE id = ?")
      .get(req.user.id);

    res.json(user || {});
  } catch (err) {
    res.status(500).json(err);
  }
});


app.put("/profile", verifyToken, (req, res) => {
  const { name, phone, skills } = req.body;

  try {
    db.prepare(
      "UPDATE students SET name=?, phone=?, skills=? WHERE id=?"
    ).run(name, phone, skills, req.user.id);

    res.json({ message: "Updated" });
  } catch (err) {
    res.status(500).json(err);
  }
});


// ================= UPLOAD =================

app.post("/upload-photo", verifyToken, uploadPhoto.single("photo"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  try {
    db.prepare(
      "UPDATE students SET profile_photo=? WHERE id=?"
    ).run(req.file.filename || null, req.user.id);

    res.json({ filePath: req.file.filename || null });

  } catch (err) {
    res.status(500).json({ message: "Upload failed", error: err.message });
  }
});

app.post("/upload-resume", verifyToken, uploadPDF.single("resume"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  try {
    const filePath = `uploads/${req.file.filename}`;
    let skills = [];

    // ================= PDF PARSE =================
    let pdfData;
    try {
      const dataBuffer = await fs.promises.readFile(filePath);
      pdfData = await pdfParse(dataBuffer);

      console.log("PDF TEXT:", pdfData.text);

      skills = extractSkills(pdfData.text);

      console.log("EXTRACTED SKILLS:", skills);

    } catch (err) {
      console.log("PDF PARSE ERROR:", err);

      fs.unlinkSync(filePath); // delete bad file

      return res.status(400).json({
        message: "Invalid or corrupted PDF ❌"
      });
    }

    const skillString = skills.join(", ");

    // ================= GET OLD SKILLS =================
    const row = db
      .prepare("SELECT skills FROM students WHERE id=?")
      .get(req.user.id);

    const oldSkills = row?.skills || "";

    const oldArr = cleanSkills(oldSkills);
    const newArr = cleanSkills(skillString);

    const merged = [...new Set([...oldArr, ...newArr])];
    const finalSkills = merged.join(", ");

    // ================= UPDATE =================
    if (newArr.length === 0) {
      db.prepare(
        "UPDATE students SET resume=? WHERE id=?"
      ).run(req.file.filename, req.user.id);

    } else {
      db.prepare(
        "UPDATE students SET resume=?, skills=? WHERE id=?"
      ).run(req.file.filename, finalSkills, req.user.id);
    }

    res.json({
      filePath: req.file.filename,
      skills: skills.length ? skillString : null
    });

  } catch (err) {
    console.log("UPLOAD ERROR:", err);
    res.status(500).json({ message: "Upload failed ❌" });
  }
});

// ================= AI MATCH =================

app.get("/match/:jobId", verifyToken, (req, res) => {
  try {
    const studentId = req.user.id;
    const jobId = req.params.jobId;

    // ================= GET STUDENT =================
    const student = db
      .prepare("SELECT * FROM students WHERE id=?")
      .get(studentId);

    // ================= GET JOB =================
    const job = db
      .prepare("SELECT * FROM jobs WHERE id=?")
      .get(jobId);

    if (!student || !job) {
      return res.status(404).json({ message: "Data not found" });
    }

    const sSkills = (student.skills || "")
      .toLowerCase()
      .split(",")
      .map(x => x.trim())
      .filter(x => x !== "");

    const jSkills = (job.required_skills || "")
      .toLowerCase()
      .split(",")
      .map(x => x.trim())
      .filter(x => x !== "");

    const match = jSkills.filter(x => sSkills.includes(x));
    const miss = jSkills.filter(x => !sSkills.includes(x));

    const percent = jSkills.length
      ? Math.round((match.length / jSkills.length) * 100)
      : 0;

    res.json({
      matchPercentage: percent,
      matchedSkills: match,
      missingSkills: miss
    });

  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// ============== 📊 ADMIN ANALYTICS ==============
app.get("/admin/stats", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  try {
    const stats = db.prepare(`
      SELECT 
        (SELECT COUNT(*) FROM jobs) AS totalJobs,
        (SELECT COUNT(*) FROM applications) AS totalApplications,
        (SELECT IFNULL(SUM(status='Shortlisted'),0) FROM applications) AS shortlisted,
        (SELECT IFNULL(SUM(status='Selected'),0) FROM applications) AS selected,
        (SELECT IFNULL(SUM(status='Rejected'),0) FROM applications) AS rejected
    `).get();

    res.json(stats);

  } catch (err) {
    res.status(500).json(err);
  }
});

// ================= NOTIFICATIONS =================

// ================= GET NOTIFICATIONS =================
app.get("/notifications", verifyToken, (req, res) => {
  if (req.user.role === "admin") {
    return res.json([]); // or admin notifications
  }

  try {
    const stmt = db.prepare(`
      SELECT * 
      FROM notifications 
      WHERE student_id=? 
      ORDER BY id DESC
    `);

    const result = stmt.all(req.user.id);
    res.json(result);

  } catch (err) {
    res.status(500).json(err);
  }
});


// ================= TOGGLE IMPORTANT =================
app.put("/notifications/:id/important", verifyToken, (req, res) => {
  const { id } = req.params;
  try {
    db.prepare(`
      UPDATE notifications 
      SET is_important = NOT is_important 
      WHERE id=? AND student_id=?
    `).run(id, req.user.id);

    res.json({ message: "Updated ⭐" });

  } catch (err) {
    res.status(500).json(err);
  }
});


// ================= DELETE NOTIFICATION =================
app.delete("/notifications/:id", verifyToken, (req, res) => {
  const { id } = req.params;

  try {
    db.prepare(`
      DELETE FROM notifications 
      WHERE id=? AND student_id=?
    `).run(id, req.user.id);

    res.json({ message: "Deleted 🗑" });

  } catch (err) {
    res.status(500).json(err);
  }
});

// ================= Admin dashboard overview =================
app.get("/admin/overview", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  try {
    const result = db.prepare(`
      SELECT 
        (SELECT COUNT(*) FROM students) AS totalStudents,
        (SELECT COUNT(*) FROM jobs) AS totalJobs,
        (SELECT COUNT(*) FROM applications) AS totalApplications,
        (SELECT SUM(status='Shortlisted') FROM applications) AS shortlisted,
        (SELECT SUM(status='Selected') FROM applications) AS selected,
        (SELECT SUM(status='Rejected') FROM applications) AS rejected
    `).get();

    res.json(result);

  } catch (err) {
    res.status(500).json(err);
  }
});

// ==============SEND NOTIFICATION ===============
app.post("/admin/send-notification", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  const { type, message, job_id, student_id } = req.body;

  try {
    // 1. store admin log notification (global entry)
    db.prepare(
      `INSERT INTO notifications (student_id, message, type, job_id)
       VALUES (NULL, ?, ?, ?)`
    ).run(message, type, job_id || null);

    // ================= TYPE: ALL =================
    if (type === "all") {
      const students = db
        .prepare("SELECT id FROM students WHERE role='student'")
        .all();

      const insert = db.prepare(
        "INSERT INTO notifications (student_id, message) VALUES (?, ?)"
      );

      students.forEach(s => {
        insert.run(s.id, message);
      });

      return res.json({ message: "Sent to all students ✅" });
    }

    // ================= TYPE: JOB =================
    else if (type === "job") {
      const students = db
        .prepare("SELECT DISTINCT student_id FROM applications WHERE job_id=?")
        .all(job_id);

      const insert = db.prepare(
        "INSERT INTO notifications (student_id, message) VALUES (?, ?)"
      );

      students.forEach(s => {
        insert.run(s.student_id, message);
      });

      return res.json({ message: "Sent to applied students ✅" });
    }

    // ================= TYPE: SINGLE =================
    else if (type === "single") {
      db.prepare(
        "INSERT INTO notifications (student_id, message) VALUES (?, ?)"
      ).run(student_id, message);

      return res.json({ message: "Sent to student ✅" });
    }

    else {
      return res.status(400).json({ message: "Invalid type" });
    }

  } catch (err) {
    res.status(500).json(err);
  }
});

// to admin notification history
app.get("/admin/notifications", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  try {
    const result = db.prepare(
      "SELECT * FROM notifications WHERE student_id IS NULL ORDER BY id DESC"
    ).all();

    res.json(result);

  } catch (err) {
    res.status(500).json(err);
  }
});

//remove resume
app.delete("/remove-resume", verifyToken, (req, res) => {
  try {
    db.prepare(
      "UPDATE students SET resume=NULL WHERE id=?"
    ).run(req.user.id);

    res.json({ message: "Resume removed ✅" });

  } catch (err) {
    res.status(500).json(err);
  }
});

//remove profile photo
app.delete("/remove-photo", verifyToken, (req, res) => {
  try {
    db.prepare(
      "UPDATE students SET profile_photo=NULL WHERE id=?"
    ).run(req.user.id);

    res.json({ message: "Photo removed ✅" });

  } catch (err) {
    res.status(500).json(err);
  }
});

// ================= GET ALL STUDENTS (ADMIN) =================
app.get("/students", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  try {
    const students = db.prepare(
      "SELECT id, name, reg_no FROM students WHERE role='student'"
    ).all();

    res.json(students);

  } catch (err) {
    res.status(500).json(err);
  }
});

//detete job
app.delete("/jobs/:id", verifyToken, (req, res) => {
  const { id } = req.params;

  try {
    const result = db.prepare(
      "DELETE FROM jobs WHERE id = ?"
    ).run(id);

    if (result.changes === 0) {
      return res.status(404).json({ message: "Job not found" });
    }

    res.json({ message: "Job deleted" });

  } catch (err) {
    res.status(500).json({ error: "Delete failed" });
  }
});


// ================= ERROR HANDLER =================
app.use((err, req, res, next) => {
  if (err) {
    return res.status(400).json({ message: err.message });
  }
  next();
});

// ================= START SERVER =================
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`Server running 🚀 on port ${PORT}`);
});

// graceful shutdown (important for Electron close)
process.on("exit", () => {
  server.close();
});