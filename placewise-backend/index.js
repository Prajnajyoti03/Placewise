// const express = require("express");
// const db = require("./db/db");
// const bcrypt = require("bcrypt");
// const jwt = require("jsonwebtoken");
// const cors = require("cors");
// const multer = require("multer");
// const fs = require("fs");
// const csv = require("csv-parser");
// const pdfParse = require("pdf-parse");
// const app = express();

// // ================= CONFIG =================
// const SECRET_KEY = "placewise_secret";
// const ADMIN_SECRET = "placewise_admin_123";

// // ================= MIDDLEWARE =================
// app.use(cors({
//   origin: "http://localhost:5173",
//   credentials: true
// }));
// app.use(express.json());
// app.use("/uploads", express.static("uploads"));

// // ================= MULTER =================
// const storage = multer.diskStorage({
//   destination: (req, file, cb) => cb(null, "uploads/"),
//   filename: (req, file, cb) =>
//     cb(null, Date.now() + "-" + file.originalname)
// });

// // ================ MULTER PHOTO ================
// const uploadPhoto = multer({
//   storage,
//   fileFilter: (req, file, cb) => {
//     if (file.mimetype.startsWith("image/")) {
//       cb(null, true);
//     } else {
//       cb(new Error("Only images allowed ❌"), false);
//     }
//   }
// });


// // ================= MULTER PDF =================
// const uploadPDF = multer({
//   storage,
//   limits: { fileSize: 5 * 1024 * 1024 },
//   fileFilter: (req, file, cb) => {
//     if (file.mimetype === "application/pdf") {
//       cb(null, true);
//     } else {
//       cb(new Error("Only PDF allowed ❌"), false);
//     }
//   }
// });

// // ================= MULTER CSV =================
// const uploadCSV = multer({
//   storage,
//   fileFilter: (req, file, cb) => {
//     if (
//       file.mimetype === "text/csv" ||
//       file.originalname.endsWith(".csv")
//     ) {
//       cb(null, true);
//     } else {
//       cb(new Error("Only CSV allowed ❌"), false);
//     }
//   }
// });

// // clean skill
// const cleanSkills = (skills) => {
//   return (skills || "")
//     .toLowerCase()
//     .split(",")
//     .map(s => s.trim().replace(/\s+/g, "")) // remove spaces
//     .filter(s => s !== "");
// };

// // ================= MATCH FUNCTION =================
// const calculateMatch = (studentSkills, jobSkills) => {
//   const s = cleanSkills(studentSkills);
//   const j = cleanSkills(jobSkills);

//   const match = s.filter(skill => j.includes(skill));

//   return j.length
//     ? Math.round((match.length / j.length) * 100)
//     : 0;
// };

// // pdf parser
// const SKILLS_DB = [
//   "java", "spring", "springboot",
//   "python", "django", "flask",
//   "c", "c++",
//   "javascript", "node", "nodejs", "express",
//   "react", "reactjs",
//   "html", "css", "bootstrap",
//   "mysql", "sql", "mongodb",
//   "git", "github"
// ];

// const extractSkills = (text) => {
//   const lower = text.toLowerCase();

//   return SKILLS_DB.filter(skill =>
//     lower.includes(skill)
//   );
// };


// // ================= TEST =================
// app.get("/", (req, res) => {
//   res.send("Backend running 🚀");
// });

// // ================= AUTH =================


// // ================= TOKEN =================
// const verifyToken = (req, res, next) => {
//   const token = req.headers["authorization"]?.split(" ")[1];

//   if (!token) return res.status(403).json({ message: "No token" });

//   try {
//     req.user = jwt.verify(token, SECRET_KEY);
//     next();
//   } catch {
//     res.status(401).json({ message: "Invalid token" });
//   }
// };


// // 📥 UPLOAD CSV (ADMIN ONLY)
// app.post("/upload-csv", verifyToken, uploadCSV.single("file"), (req, res) => {
//   console.log("UPLOAD CSV HIT ✅");
//   if (req.user.role !== "admin") {
//     return res.status(403).json({ message: "Access denied ❌" });
//   }

//   const results = [];

//   fs.createReadStream(req.file.path)
//     .pipe(csv())
//     .on("data", (data) => {
//       results.push(data);
//     })
//     .on("end", () => {
//       results.forEach((row) => {
//         const reg_no = row["Registration_Number"];
//         const name = row["Name"];
//         const cgpa = row["CGPA"];
//         const backlog = row["Backlogs"];

//         if (!reg_no) {
//           console.log("Skipping invalid row:", row);
//           return;
//         }

//           db.query(
//             `INSERT INTO students (reg_no, name, cgpa, backlog, password, role)
//             VALUES (?, ?, ?, ?, '', 'student')
//             ON DUPLICATE KEY UPDATE 
//             name=VALUES(name),
//             cgpa=VALUES(cgpa),
//             backlog=VALUES(backlog)`,
//           [reg_no, name, cgpa, backlog]
//         );
//       });
//       res.json({ message: "CSV Uploaded ✅" });
//     }
//   );
// });

// // REGISTER
// app.post("/register", async (req, res) => {
//   const { name, email, password, role, phone, adminCode, reg_no } = req.body;

//   try {
//     let userRole = "student";

//     // ================= ADMIN REGISTER =================
//     if (role === "admin") {
//       if (adminCode !== ADMIN_SECRET) {
//         return res.status(403).json({ message: "Invalid Admin Code ❌" });
//       }

//       const hashedPassword = await bcrypt.hash(password, 10);

//       db.query(
//         `INSERT INTO students (reg_no, name, email, password, role, phone)
//          VALUES (?, ?, ?, ?, ?, ?)`,
//         [reg_no, name, email, hashedPassword, "admin", phone],
//         (err, result) => {
//           if (err) {
//             if (err.code === "ER_DUP_ENTRY") {
//               return res.status(400).json({ message: "Already exists ❌" });
//             }
//             return res.status(500).json({ message: "Database error" });
//           }

//           const token = jwt.sign(
//             { id: result.insertId, role: "admin" },
//             SECRET_KEY
//           );

//           return res.json({ message: "Admin Registered ✅"});
//         }
//       );

//       return;
//     }

//     // ================= STUDENT REGISTER =================

//     // 🔍 CHECK if student exists from CSV
//     db.query(
//       "SELECT * FROM students WHERE reg_no=?",
//       [reg_no],
//       async (err, result) => {
//         if (err) return res.status(500).json(err);

//         if (result.length === 0) {
//           return res.status(403).json({
//             message: "You are not authorized (Not in college data) ❌"
//           });
//         }

//         const student = result[0];

//         // 🚫 Already registered
//         if (student.password && student.password !== "") {
//           return res.status(400).json({
//             message: "Already registered, please login ❌"
//           });
//         }

//         const hashedPassword = await bcrypt.hash(password, 10);

//         // ✅ UPDATE instead of INSERT
//         db.query(
//           `UPDATE students 
//            SET email=?, password=?, phone=?, role='student'
//            WHERE reg_no=?`,
//           [email, hashedPassword, phone, reg_no],
//           (err2) => {
//             if (err2) return res.status(500).json(err2);

//             const token = jwt.sign(
//               { id: student.id, role: "student" },
//               SECRET_KEY
//             );

//             res.json({ message: "Registered successfully ✅"});
//           }
//         );
//       }
//     );

//   } catch (error) {
//     res.status(500).json({ message: "Error" });
//   }
// });

// // LOGIN
// app.post("/login", (req, res) => {
//   const { reg_no, password } = req.body;

//   db.query("SELECT * FROM students WHERE reg_no=?", [reg_no], async (err, result) => {
//     if (err) return res.status(500).json(err);
//     if (result.length === 0)
//       return res.status(401).json({ message: "Invalid ❌" });

//     const user = result[0];
//     const match = await bcrypt.compare(password, user.password);

//     if (!match)
//       return res.status(401).json({ message: "Invalid ❌" });

//     const token = jwt.sign(
//       { id: user.id, reg_no: user.reg_no, role: user.role },
//       SECRET_KEY,
//       { expiresIn: "2h" }
//     );

//     res.json({ token });
//   });
// });


// // ================= JOBS =================

// // CREATE JOB
// app.post("/jobs", verifyToken, (req, res) => {
//   if (req.user.role !== "admin")
//     return res.status(403).json({ message: "Access denied" });

//   const {
//   title,
//   description,
//   required_skills,
//   min_cgpa,
//   max_backlog,
//   company_name,
//   location,
//   ctc,
//   last_date,
//   campus_date
// } = req.body;

//   db.query(
//     `INSERT INTO jobs 
//     (title, description, required_skills, min_cgpa, max_backlog, company_name, location, ctc, last_date, campus_date)
//     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
//     [
//       title,
//       description,
//       required_skills,
//       min_cgpa,
//       max_backlog,
//       company_name,
//       location,
//       ctc,
//       last_date || null,
//       campus_date || null
//     ],
//     (err) => {
//       if (err) return res.status(500).json(err);
//       db.query(
//         `SELECT id, cgpa, backlog FROM students WHERE role='student'`,
//         (err2, students) => {

//           const message = `New job posted: ${title} 🚀`;

//           students.forEach((s) => {
//             if (s.cgpa >= min_cgpa && s.backlog <= max_backlog) {
//               db.query(
//                 "INSERT INTO notifications (student_id, message) VALUES (?, ?)",
//                 [s.id, message]
//               );
//             }
//           });

//           res.json({ message: "Job created + notifications sent ✅" });
//         }
//       );
//     }
//   );
// });

// // UPDATE JOB
// app.put("/jobs/:id", verifyToken, (req, res) => {
//   if (req.user.role !== "admin")
//     return res.status(403).json({ message: "Access denied" });

//   const {
//   title,
//   description,
//   required_skills,
//   min_cgpa,
//   max_backlog,
//   company_name,
//   location,
//   ctc,
//   last_date,
//   campus_date
// } = req.body;

//   db.query(
//   `UPDATE jobs SET 
//   title=?, description=?, required_skills=?, min_cgpa=?, max_backlog=?,
//   company_name=?, location=?, ctc=?, last_date=?, campus_date=?
//   WHERE id=?`,
//   [
//     title,
//     description,
//     required_skills,
//     min_cgpa,
//     max_backlog,
//     company_name,
//     location,
//     ctc,
//     last_date || null,
//     campus_date || null,
//     req.params.id
//   ],
//     (err) => {
//       if (err) return res.status(500).json(err);
//       // ✅ ADD NOTIFICATION LOGIC HERE
//       const message = `Job updated: ${title} 🔄`;

//       db.query(
//         "SELECT id, cgpa, backlog FROM students WHERE role='student'",
//         (err2, students) => {
//           students.forEach((s) => {
//             if (s.cgpa >= min_cgpa && s.backlog <= max_backlog) {
//               db.query(
//                 "INSERT INTO notifications (student_id, message) VALUES (?, ?)",
//                 [s.id, message]
//               );
//             }
//           });
//           return res.json({ message: "Updated ✅" });
//         }
//       );
//     }
//   );
// });

// // GET JOBS
//   // 1. Get student details
// app.get("/jobs", verifyToken, (req, res) => {

//   // ✅ ADMIN → get all jobs
//   if (req.user.role === "admin") {
//     db.query("SELECT * FROM jobs", (err, result) => {
//       if (err) return res.status(500).json(err);
//       return res.json(result);
//     });
//     return;
//   }

//   // ✅ STUDENT → filter eligible jobs
//   const userId = req.user.id;

//   db.query(
//     "SELECT cgpa, backlog FROM students WHERE id=?",
//     [userId],
//     (err, studentResult) => {
//       if (err) return res.status(500).json(err);

//       const student = studentResult[0];

//       db.query("SELECT * FROM jobs", (err2, jobsResult) => {
//         if (err2) return res.status(500).json(err2);

//         const eligibleJobs = jobsResult.filter(job =>
//           student.cgpa >= job.min_cgpa &&
//           student.backlog <= job.max_backlog
//         );

//         res.json(eligibleJobs);
//       });
//     }
//   );
// });

// // schedule
// app.put("/jobs/:jobId/schedule-interview", verifyToken, (req, res) => {
//   const { jobId } = req.params;
//   const { interview_date, interview_time, type, student_id } = req.body;

//   let sql = "";
//   let values = [];

//   if (type === "all") {
//     sql = `
//       UPDATE applications
//       SET interview_date=?, interview_time=?
//       WHERE job_id=?
//     `;
//     values = [interview_date, interview_time, jobId];
//   }

//   else if (type === "shortlisted") {
//     sql = `
//       UPDATE applications
//       SET interview_date=?, interview_time=?
//       WHERE job_id=? AND status='Shortlisted'
//     `;
//     values = [interview_date, interview_time, jobId];
//   }

//   else if (type === "single") {
//     sql = `
//       UPDATE applications
//       SET interview_date=?, interview_time=?
//       WHERE job_id=? AND student_id=?
//     `;
//     values = [interview_date, interview_time, jobId, student_id];
//   }

//   else {
//     return res.status(400).json({ message: "Invalid type ❌" });
//   }

//   // 1️⃣ Update schedule
//   db.query(sql, values, (err) => {
//     if (err) return res.status(500).json(err);

//     // 2️⃣ Get target students based on type
//     let selectQuery = "";
//     let selectValues = [];

//     if (type === "all") {
//       selectQuery = "SELECT student_id FROM applications WHERE job_id=?";
//       selectValues = [jobId];
//     } 
//     else if (type === "shortlisted") {
//       selectQuery = "SELECT student_id FROM applications WHERE job_id=? AND status='Shortlisted'";
//       selectValues = [jobId];
//     } 
//     else if (type === "single") {
//       selectQuery = "SELECT student_id FROM applications WHERE job_id=? AND student_id=?";
//       selectValues = [jobId, student_id];
//     }

//     db.query(selectQuery, selectValues, (err2, students) => {
//       if (err2) return res.status(500).json(err2);

//       const message = `Interview scheduled on ${interview_date} at ${interview_time} 📅`;

//       students.forEach((s) => {
//         db.query(
//           "INSERT INTO notifications (student_id, message) VALUES (?, ?)",
//           [s.student_id, message]
//         );
//       });

//       res.json({ message: "Interview scheduled + notifications sent ✅" });
//     });
//   });
// });
// // ================= APPLICATION =================

// // APPLY
// app.post("/apply", verifyToken, (req, res) => {
//   const student_id = req.user.id;
//   const { job_id } = req.body;

//   // 1. Get student details
//   db.query(
//     "SELECT cgpa, backlog FROM students WHERE id=?",
//     [student_id],
//     (err, studentRes) => {
//       if (err) return res.status(500).json(err);
//       if (!studentRes.length) return res.status(404).json({ message: "Student not found" });

//       const student = studentRes[0];

//       // 2. Get job details
//       db.query(
//         "SELECT min_cgpa, max_backlog FROM jobs WHERE id=?",
//         [job_id],
//         (err2, jobRes) => {
//           if (err2) return res.status(500).json(err2);
//           if (!jobRes.length) return res.status(404).json({ message: "Job not found" });

//           const job = jobRes[0];

//           // 3. ✅ ELIGIBILITY CHECK (PLACE HERE)
//           if (student.cgpa < job.min_cgpa || student.backlog > job.max_backlog) {
//             return res.status(403).json({ message: "Not eligible ❌" });
//           }

//           // 4. Check already applied
//           db.query(
//             "SELECT * FROM applications WHERE student_id=? AND job_id=?",
//             [student_id, job_id],
//             (err3, result) => {
//               if (result.length > 0)
//                 return res.json({ message: "Already applied" });

//               // 5. Insert application
//               db.query(
//                 "INSERT INTO applications (student_id, job_id, status) VALUES (?, ?, 'Applied')",
//                 [student_id, job_id],
//                 () => {
//                   res.json({ message: "Applied ✅" });
//                 }
//               );
//             }
//           );
//         }
//       );
//     }
//   );
// });

// // ADMIN VIEW APPLICATIONS
// // ADMIN VIEW APPLICATIONS (WITH MATCH %)
// app.get("/applications/:jobId", verifyToken, (req, res) => {
//   if (req.user.role !== "admin")
//   return res.status(403).json({ message: "Access denied" });
//   const jobId = req.params.jobId;

//   // get job skills
//   db.query("SELECT required_skills FROM jobs WHERE id=?", [jobId], (err, jobRes) => {
//     if (err) return res.status(500).json(err);
//     if (!jobRes.length) return res.status(404).json({ message: "Job not found" });
//     const jobSkills = jobRes[0]?.required_skills || "";

//     // get applications
//     db.query(
//       `SELECT a.id,a.student_id,s.name,s.email,s.skills,s.resume,a.status,a.applied_at
//        FROM applications a
//        JOIN students s ON a.student_id=s.id
//        WHERE a.job_id=?`,
//       [jobId],
//       (err2, apps) => {
//         if (err2) return res.status(500).json(err2);

//        const result = apps.map(app => {
//             const match = calculateMatch(app.skills, jobSkills);

//             const sSkills = cleanSkills(app.skills);
//             const jSkills = cleanSkills(jobSkills);

//             const missingSkills = jSkills.filter(skill => !sSkills.includes(skill));

//             let recommendation = "Reject ❌";

//             if (match >= 70) recommendation = "Strong Fit ✅";
//             else if (match >= 40) recommendation = "Moderate Fit ⚠️";

//             // ✅ ADD THIS
//             const resumeScreened = app.resume ? "Resume Uploaded ✅" : "No Resume ❌";

//             return {
//               ...app,
//               match_score: match,
//               missing_skills: missingSkills,
//               recommendation,
//               resume_screening: resumeScreened   // ✅ ADD HERE
//             };
//           });

//         res.json(result);
//       }
//     );
//   });
// });

// // UPDATE STATUS
// app.put("/applications/:id", verifyToken, (req, res) => {
//   const { status, interview_date, interview_time } = req.body;

//   db.query(
//     "SELECT student_id FROM applications WHERE id=?",
//     [req.params.id],
//     (err, result) => {
//       if (err) return res.status(500).json(err);
//         if (!result.length)
//           return res.status(404).json({ message: "Application not found" });

//       const studentId = result[0].student_id;

//       db.query(
//         `UPDATE applications 
//          SET status=?, interview_date=?, interview_time=? 
//          WHERE id=?`,
//         [status, interview_date || null, interview_time || null, req.params.id],
//         () => {

//           db.query(
//   `SELECT j.company_name 
//    FROM applications a 
//    JOIN jobs j ON a.job_id = j.id 
//    WHERE a.id=?`,
//   [req.params.id],
//   (err3, jobRes) => {
//     const company = jobRes[0]?.company_name || "Company";

//     let message = "";

//     if (status === "Shortlisted") {
//       message = `You are shortlisted for ${company} 🎉`;
//     } else if (status === "Selected") {
//       message = `Congratulations! Selected for ${company} ✅`;
//     } else if (status === "Rejected") {
//       message = `Application rejected by ${company} ❌`;
//     } else {
//       message = `Status updated by ${company}: ${status}`;
//     }

//    db.query(
//   "INSERT INTO notifications (student_id, message) VALUES (?, ?)",
//   [studentId, message],
//   (err) => {
//     if (err) console.log("Notification error:", err);
//   }
// );
//   }
// );

//           res.json({ message: "Updated ✅" });
//         }
//       );
//     }
//   );
// });

// // STUDENT APPLICATIONS
// app.get("/my-applications", verifyToken, (req, res) => {
//   db.query(
//     `SELECT 
//     a.id,
//     a.job_id,
//     a.created_at,   -- ✅ ADD THIS
//     a.status,
//   j.title,
//   j.company_name,
//   j.min_cgpa,   
//   IFNULL(j.description, 'No description') AS description,
//   IFNULL(j.required_skills, 'Not specified') AS required_skills,
//   IFNULL(j.location, 'Not specified') AS location,
//   IFNULL(j.ctc, 'Not disclosed') AS ctc,
//   IFNULL(j.last_date, '') AS last_date,
//   IFNULL(j.campus_date, '') AS campus_date,
//   a.status
// FROM applications a
// JOIN jobs j ON a.job_id = j.id
// WHERE a.student_id=?`,
//     [req.user.id],
//     (err, result) => {
//       if (err) return res.status(500).json(err);
//       res.json(result);
//     }
//   );
// });


// app.delete("/applications/:jobId", verifyToken, (req, res) => {
//   const student_id = req.user.id;
//   const job_id = req.params.jobId;

//   db.query(
//     "DELETE FROM applications WHERE student_id=? AND job_id=?",
//     [student_id, job_id],
//     (err, result) => {
//       if (err) return res.status(500).json(err);

//       if (result.affectedRows === 0) {
//         return res.status(404).json({ message: "Application not found ❌" });
//       }

//       res.json({ message: "Application withdrawn ✅" });
//     }
//   );
// });
// // ================= PROFILE =================
// app.get("/profile", verifyToken, (req, res) => {
//   db.query("SELECT * FROM students WHERE id=?", [req.user.id], (err, r) => {
//     res.json(r[0]);
//   });
// });

// app.put("/profile", verifyToken, (req, res) => {
//   const { name, phone, skills } = req.body;

//   db.query(
//     "UPDATE students SET name=?, phone=?, skills=? WHERE id=?",
//     [name, phone, skills, req.user.id],
//     () => res.json({ message: "Updated" })
//   );
// });

// // ================= UPLOAD =================

// app.post("/upload-photo", verifyToken, uploadPhoto.single("photo"), (req, res) => {
//   if (!req.file) {
//   return res.status(400).json({ message: "No file uploaded" });
// }
//   db.query(
//     "UPDATE students SET profile_photo=? WHERE id=?",
//     [req.file?.filename || null, req.user.id]
//   );
//   res.json({ filePath: req.file?.filename || null });
// });

// app.post("/upload-resume", verifyToken, uploadPDF.single("resume"), async (req, res) => {
  
//   if (!req.file) {
//     return res.status(400).json({ message: "No file uploaded" });
//   }

//   try {
//     const filePath = `uploads/${req.file.filename}`;

//     let skills = [];

//     try {
//       const dataBuffer = fs.readFileSync(filePath);
//       const pdfData = await pdfParse(dataBuffer);
//       console.log("PDF TEXT:", pdfData.text);
//       skills = extractSkills(pdfData.text);
//       console.log("EXTRACTED SKILLS:", skills);
//     } catch (pdfError) {
//       console.log("PDF ERROR:", pdfError);
//       // ✅ don't crash — just continue
//     }

//     const skillString = skills.join(", ");

//     // 1. get old skills first
// db.query(
//   "SELECT skills FROM students WHERE id=?",
//   [req.user.id],
//   (err, result) => {
//     const oldSkills = result[0]?.skills || "";

//     const oldArr = cleanSkills(oldSkills);
//     const newArr = cleanSkills(skillString);

//     // 2. merge + remove duplicates
//     const merged = [...new Set([...oldArr, ...newArr])];

//     const finalSkills = merged.join(", ");

//     // 3. update
//     if (newArr.length === 0) {
//   // ❌ No skills extracted → only update resume
//   db.query(
//     "UPDATE students SET resume=? WHERE id=?",
//     [req.file.filename, req.user.id]
//   );
// } else {
//   // ✅ Skills found → update both
//   db.query(
//     "UPDATE students SET resume=?, skills=? WHERE id=?",
//     [req.file.filename, finalSkills, req.user.id]
//   );
//  } }
// );

//     res.json({
//   filePath: req.file.filename,
//   skills: skills.length ? skillString : null
// });

//   } catch (err) {
//     console.log("UPLOAD ERROR:", err);
//     res.status(500).json({ message: "Upload failed ❌" });
//   }
// });
// // ================= AI MATCH =================

// app.get("/match/:jobId", verifyToken, (req, res) => {
//   const studentId = req.user.id;
//   const jobId = req.params.jobId;

//   db.query("SELECT * FROM students WHERE id=?", [studentId], (e, s) => {
//     db.query("SELECT * FROM jobs WHERE id=?", [jobId], (e2, j) => {

//       const sSkills = (s[0].skills || "")
//         .toLowerCase()
//         .split(",")
//         .map(x => x.trim());

//       const jSkills = (j[0].required_skills || "")
//         .toLowerCase()
//         .split(",")
//         .map(x => x.trim());

//       const match = jSkills.filter(x => sSkills.includes(x));
//       const miss = jSkills.filter(x => !sSkills.includes(x));

//       const percent = jSkills.length
//         ? Math.round((match.length / jSkills.length) * 100)
//         : 0;

//       res.json({
//         matchPercentage: percent,
//         matchedSkills: match,
//         missingSkills: miss
//       });

//     });
//   });
// });

// // ============== 📊 ADMIN ANALYTICS ==============
// app.get("/admin/stats", verifyToken, (req, res) => {
//   if (req.user.role !== "admin")
//     return res.status(403).json({ message: "Access denied" });

//   db.query(`
//     SELECT 
//       (SELECT COUNT(*) FROM jobs) as totalJobs,
//       (SELECT COUNT(*) FROM applications) as totalApplications,
//       (SELECT IFNULL(SUM(status='Shortlisted'),0) FROM applications) as shortlisted,
//       (SELECT IFNULL(SUM(status='Selected'),0) FROM applications) as selected,
//       (SELECT IFNULL(SUM(status='Rejected'),0) FROM applications) as rejected
//   `, (err, result) => {
//     if (err) return res.status(500).json(err);
//     res.json(result[0]);
//   });
// });

// // ================= NOTIFICATIONS =================
// app.get("/notifications", verifyToken, (req, res) => {
//   if (req.user.role === "admin") {
//     return res.json([]); // or admin notifications
//   }
//   db.query(
//     "SELECT * FROM notifications WHERE student_id=? ORDER BY id DESC",
//     [req.user.id],
//     (err, result) => res.json(result)
//   );
// });

// app.put("/notifications/:id/important", verifyToken, (req, res) => {
//   const { id } = req.params;

//   db.query(
//     "UPDATE notifications SET is_important = NOT is_important WHERE id=? AND student_id=?",
//     [id, req.user.id],
//     (err) => {
//       if (err) return res.status(500).json(err);
//       res.json({ message: "Updated ⭐" });
//     }
//   );
// });

// app.delete("/notifications/:id", verifyToken, (req, res) => {
//   const { id } = req.params;

//   db.query(
//     "DELETE FROM notifications WHERE id=? AND student_id=?",
//     [id, req.user.id],
//     (err) => {
//       if (err) return res.status(500).json(err);
//       res.json({ message: "Deleted 🗑" });
//     }
//   );
// });

// // ================= Admin dashboard overview =================
// app.get("/admin/overview", verifyToken, (req, res) => {
//   if (req.user.role !== "admin")
//     return res.status(403).json({ message: "Access denied" });

//   db.query(`
//     SELECT 
//       (SELECT COUNT(*) FROM students) as totalStudents,
//       (SELECT COUNT(*) FROM jobs) as totalJobs,
//       (SELECT COUNT(*) FROM applications) as totalApplications,
//       (SELECT SUM(status='Shortlisted') FROM applications) as shortlisted,
//       (SELECT SUM(status='Selected') FROM applications) as selected,
//       (SELECT SUM(status='Rejected') FROM applications) as rejected
//   `, (err, result) => {
//     res.json(result[0]);
//   });
// });

// // ==============SEND NOTIFICATION ===============
// app.post("/admin/send-notification", verifyToken, (req, res) => {
//   if (req.user.role !== "admin")
//     return res.status(403).json({ message: "Access denied" });

//   const { type, message, job_id, student_id } = req.body;
//   db.query(
//     `INSERT INTO notifications (student_id, message, type, job_id)
//      VALUES (NULL, ?, ?, ?)`,
//     [message, type, job_id || null]
//   );

//   // 1. Send to ALL students
//   if (type === "all") {
//     db.query(
//       "SELECT id FROM students WHERE role='student'",
//       (err, students) => {
//         students.forEach((s) => {
//           db.query(
//             "INSERT INTO notifications (student_id, message) VALUES (?, ?)",
//             [s.id, message]
//           );
//         });

//         return res.json({ message: "Sent to all students ✅" });
//       }
//     );
//   }

//   // 2. Send to students who applied for a JOB
//   else if (type === "job") {
//     db.query(
//       "SELECT DISTINCT student_id FROM applications WHERE job_id=?",
//       [job_id],
//       (err, students) => {
//         students.forEach((s) => {
//           db.query(
//             "INSERT INTO notifications (student_id, message) VALUES (?, ?)",
//             [s.student_id, message]
//           );
//         });

//         return res.json({ message: "Sent to applied students ✅" });
//       }
//     );
//   }

//   // 3. Send to SPECIFIC student
//   else if (type === "single") {
//     db.query(
//       "INSERT INTO notifications (student_id, message) VALUES (?, ?)",
//       [student_id, message],
//       () => res.json({ message: "Sent to student ✅" })
//     );
//   }

//   else {
//     return res.status(400).json({ message: "Invalid type" });
//   }
// });


// // to admin notification history
// app.get("/admin/notifications", verifyToken, (req, res) => {
//   if (req.user.role !== "admin")
//     return res.status(403).json({ message: "Access denied" });

//   db.query(
//     "SELECT * FROM notifications WHERE student_id IS NULL ORDER BY id DESC",
//     (err, result) => {
//       if (err) return res.status(500).json(err);
//       res.json(result);
//     }
//   );
// });

// //remove resume
// app.delete("/remove-resume", verifyToken, (req, res) => {
//   db.query(
//     "UPDATE students SET resume=NULL WHERE id=?",
//     [req.user.id],
//     (err) => {
//       if (err) return res.status(500).json(err);
//       res.json({ message: "Resume removed ✅" });
//     }
//   );
// });

// //remove profile photo
// app.delete("/remove-photo", verifyToken, (req, res) => {
//   db.query(
//     "UPDATE students SET profile_photo=NULL WHERE id=?",
//     [req.user.id],
//     (err) => {
//       if (err) return res.status(500).json(err);
//       res.json({ message: "Photo removed ✅" });
//     }
//   );
// });

// // ================= GET ALL STUDENTS (ADMIN) =================
// app.get("/students", verifyToken, (req, res) => {
//   if (req.user.role !== "admin")
//     return res.status(403).json({ message: "Access denied" });

//   db.query(
//     "SELECT id, name, reg_no FROM students WHERE role='student'",
//     (err, result) => {
//       if (err) return res.status(500).json(err);
//       res.json(result);
//     }
//   );
// });

// //detete job
// app.delete("/jobs/:id", async (req, res) => {
//   const { id } = req.params;

//   try {
//     await db.query("DELETE FROM jobs WHERE id = ?", [id]);

//     res.json({ message: "Job deleted" });
//   } catch (err) {
//     res.status(500).json({ error: "Delete failed" });
//   }
// });


// // ================= ERROR HANDLER (PUT HERE) =================
// app.use((err, req, res, next) => {
//   if (err) {
//     return res.status(400).json({ message: err.message });
//   }
//   next();
// });

// // ================= START =================
// app.listen(5000, () => {
//   console.log("Server running 🚀");
// });