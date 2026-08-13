import { useEffect, useState } from "react";
import API from "../utils/api";
import { jwtDecode } from "jwt-decode";
import { useNavigate } from "react-router-dom";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer
} from "recharts";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [stats, setStats] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [interviewDate, setInterviewDate] = useState("");
  const [interviewTime, setInterviewTime] = useState("");
  const [csvFile, setCsvFile] = useState(null);
  const [jobSearch, setJobSearch] = useState("");
  const [appSearch, setAppSearch] = useState("");
  const [notifTab, setNotifTab] = useState("inbox"); 
  const [notifMessage, setNotifMessage] = useState("");
  const [notifType, setNotifType] = useState("all");
  const [notifJobId, setNotifJobId] = useState("");
  const [notifStudentId, setNotifStudentId] = useState("");
  const [notifList, setNotifList] = useState([]);
  const [students, setStudents] = useState([]);
  const [scheduleType, setScheduleType] = useState("all");
  const [appJobSearch, setAppJobSearch] = useState("");
  const [showSchedule, setShowSchedule] = useState(false);
  const [form, setForm] = useState({
  id: null,
  title: "",
  description: "",
  required_skills: "",
  min_cgpa: "",
  max_backlog: "",
  company_name: "",
  location: "",
  ctc: "",
  last_date: "",
  campus_date: ""
});

  // 🔐 ADMIN PROTECTION
  useEffect(() => {
    const token = localStorage.getItem("token");
    console.log(token);
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const decoded = jwtDecode(token);

      if (decoded.role !== "admin") {
        alert("Access denied ❌");
        navigate("/jobs");
        return;
      }

      fetchJobs();
      fetchStats();
      fetchNotifications();
      fetchStudents();
    } catch {
      navigate("/login");
    }
  }, [activeTab]);

  // 📦 FETCH JOBS
  const fetchJobs = async () => {
    try {
      const res = await API.get("/jobs");
      setJobs(res.data);
    } catch {
      alert("Failed to load jobs ❌");
    }
  };

  // 🔔 FETCH NOTIFICATIONS
  const fetchNotifications = async () => {
  try {
    const res = await API.get("/notifications");
    setNotifications(res.data);
  } catch {
    console.log("Notification fetch error");
  }
};

  // 📊 FETCH STATS
  const fetchStats = async () => {
    try {
      const res = await API.get("/admin/stats");
      setStats(res.data);
    } catch {
      alert("Stats error ❌");
    }
  };

  // ➕ CREATE JOB
const createJob = async () => {
  try {
    const token = localStorage.getItem("token");

    if (form.id) {
      // ✅ UPDATE
      await API.put(`/jobs/${form.id}`, form, {
        headers: { Authorization: `Bearer ${token}` }
      });

      alert("Job updated ✅");

    } else {
      // ✅ CREATE
      await API.post("/jobs", form, {
        headers: { Authorization: `Bearer ${token}` }
      });

      alert("Job created ✅");
    }

    // RESET FORM
    setForm({
      id: null,
      title: "",
      description: "",
      required_skills: "",
      min_cgpa: "",
      max_backlog: "",
      company_name: "",
      location: "",
      ctc: "",
      last_date: "",
      campus_date: ""
    });

    fetchJobs();
    fetchStats();
  } catch (err) {
    console.log(err.response?.data);
    alert("Error creating job ❌");
  }
};

  // 👀 VIEW APPLICATIONS
  const viewApplications = async (jobId) => {
    try {
      setActiveTab("applications");
      setSelectedJob(jobId);

      const res = await API.get(`/applications/${jobId}`);
      setApplications(res.data);
    } catch {
      alert("Failed to load applications ❌");
    }
  };

  // 🔄 UPDATE STATUS
  const updateStatus = async (id, status) => {
    try {
      await API.put(`/applications/${id}`, { status });
      alert("Updated ✅");

      viewApplications(selectedJob); // refresh
    } catch {
      alert("Update failed ❌");
    }
  };

  const fetchStudents = async () => {
  try {
    const res = await API.get("/students");
    setStudents(res.data);
  } catch {
    console.log("Failed to load students");
  }
};

// 📤 upload CSV
const uploadCSV = async () => {
  if (!csvFile) {
    alert("Please select a CSV file ❌");
    return;
  }

  const formData = new FormData();
  formData.append("file", csvFile);

  try {
    const token = localStorage.getItem("token");

    await API.post("/upload-csv", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
        Authorization: `Bearer ${token}`
      }
    });

    alert("CSV uploaded successfully ✅");
    setCsvFile(null);
  } catch (err) {
    console.log(err.response?.data);
    alert("CSV upload failed ❌");
  }
};

const deleteJob = async (jobId) => {
  const confirmDelete = window.confirm("Are you sure you want to delete this job? ❗");

  if (!confirmDelete) return;

  try {
    const token = localStorage.getItem("token");

    await API.delete(`/jobs/${jobId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    alert("Job deleted successfully 🗑️");

    // ✅ Refresh job list
    fetchJobs();
    fetchStats();

  } catch (err) {
    console.log(err.response?.data);
    alert("Failed to delete job ❌");
  }
};

  // 🚪 LOGOUT
  const logout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };


  const selectedJobDetails = jobs.find(j => j.id === selectedJob);
  return (
    <div style={styles.container}>

      {/* 🔵 Sidebar */}
      <div style={styles.sidebar}>
        <h2>Admin</h2>

        <button onClick={() => {
          setActiveTab("dashboard");
          fetchStats();
        }}>Dashboard</button>
        <button onClick={() => setActiveTab("jobs")}>Jobs</button>
        <button onClick={() => setActiveTab("applications")}>Applications</button>
        <button onClick={() => setActiveTab("notifications")}>Notifications</button>
      </div>

      {/* 🟢 Main Content */}
      <div style={styles.main}>

        {/* 🏠 Dashboard */}
        {activeTab === "dashboard" && (
          <div>
            <h2>Dashboard</h2>

            <div style={styles.cards}>
              <div style={styles.card}>
                <h3>{stats.totalJobs || 0}</h3>
                <p>Total Jobs</p>
              </div>

              <div style={styles.card}>
                <h3>{stats.totalApplications || 0}</h3>
                <p>Total Applications</p>
              </div>

              <div style={styles.card}>
                <h3>{stats.shortlisted || 0}</h3>
                <p>Shortlisted</p>
              </div>

              <div style={styles.card}>
                <h3>{stats.selected || 0}</h3>
                <p>Selected</p>
              </div>

              <div style={styles.card}>
                <h3>{stats.rejected || 0}</h3>
                <p>Rejected</p>
              </div>
            </div>

            <div style={styles.chartBox}>
              <h3>Application Analytics</h3>

              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={[
                    { name: "Applied", value: stats.totalApplications || 0 },
                    { name: "Shortlisted", value: stats.shortlisted || 0 },
                    { name: "Selected", value: stats.selected || 0 },
                    { name: "Rejected", value: stats.rejected || 0 }
                  ]}
                >
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* 💼 Jobs Section */}
  {activeTab === "jobs" && (
  <div>

    <div style={{ marginBottom: "30px", textAlign: "center" }}>
        <h2>Upload Student CSV</h2>

        <input
          type="file"
          accept=".csv"
          onChange={(e) => setCsvFile(e.target.files[0])}
        />

        <br /><br />

        <button onClick={uploadCSV} style={styles.createBtn}>
          Upload CSV
        </button>
      </div>
    {/* ✅ CENTERED FORM */}
    <div style={styles.centerWrapper}>
      <div style={styles.formCard}>
        <h2 style={{ textAlign: "center" }}>Create Job</h2>

        <div style={styles.formGroup}>
          <label>Job Title</label>
          <input
            placeholder="Job Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            style={styles.inputFull}
          />
        </div>
        <div style={styles.formGroup}>
        <label>Company Name</label>
        <input
          placeholder="Company Name"
          value={form.company_name}
          onChange={(e) => setForm({ ...form, company_name: e.target.value })}
          style={styles.inputFull}
        />
        </div>

        <div style={styles.formGroup}>
        <label>Location</label>
        <input
          placeholder="Location"
          value={form.location}
          onChange={(e) => setForm({ ...form, location: e.target.value })}
          style={styles.inputFull}
        />
        </div>

        <div style={styles.formGroup}>
          <label>CTC</label>
        <input
          placeholder="CTC (e.g. 6 LPA)"
          value={form.ctc}
          onChange={(e) => setForm({ ...form, ctc: e.target.value })}
          style={styles.inputFull}
        />
        </div>

        <div style={styles.formGroup}>
          <label>Skills</label>
          <input
            placeholder="Skills (e.g. Java, React)"
            value={form.required_skills}
            onChange={(e) => setForm({ ...form, required_skills: e.target.value })}
            style={styles.inputFull}
          />
        </div>

        <div style={styles.formGroup}>
          <label>Minimum CGPA</label>
          <input
            placeholder="Minimum CGPA"
            value={form.min_cgpa}
            onChange={(e) => setForm({ ...form, min_cgpa: e.target.value })}
            style={styles.inputFull}
          />
        </div>

        <div style={styles.formGroup}>
          <label>Max Backlogs</label>
          <input
            placeholder="Max Backlogs"
            value={form.max_backlog}
            onChange={(e) => setForm({ ...form, max_backlog: e.target.value })}
            style={styles.inputFull}
          />
        </div>
        <div style={styles.formGroup}>
        <label>Last Date</label>
        <input
          type="date"
          value={form.last_date || ""}
          onChange={(e) => setForm({ ...form, last_date: e.target.value })}
        />
        </div>

        <div style={styles.formGroup}>
          <label>Campus Date</label>

        <input
          type="date"
          value={form.campus_date || ""}
          onChange={(e) => setForm({ ...form, campus_date: e.target.value })}
        />
        </div>
        <div style={styles.formGroup}>
          <label>Job Description</label>
          <textarea
            placeholder="Job Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            style={styles.textarea}
          />
        </div>

        <button style={styles.createBtn} onClick={createJob}>
          {form.id ? "Update Job" : "Create Job"}
        </button>
      </div>
    </div>

    {/* ✅ JOB LIST */}
    <h2 style={{ marginTop: "30px" }}>All Jobs</h2>
    <div style={styles.searchWrapper}>
      <input
        type="text"
        placeholder="🔍 Search by job title or company..."
        value={jobSearch}
        onChange={(e) => setJobSearch(e.target.value)}
        style={styles.searchBar}
      />
    </div>

    {jobs
      .filter(job =>
        job.title.toLowerCase().includes(jobSearch.toLowerCase()) ||
        job.company_name.toLowerCase().includes(jobSearch.toLowerCase())
      )
      .map((job) => (
      <div key={job.id} style={styles.job}>
        <h4>{job.title} ({job.company_name})</h4>
        <p><b>Skills:</b> {job.required_skills}</p>

        <div style={{ display: "flex",
          gap: "12px",
          marginTop: "12px",
          justifyContent: "center",   // ✅ THIS CENTERS BUTTONS
          flexWrap: "wrap"
        }}>
  <button onClick={() => viewApplications(job.id)}>
    View Applicants
  </button>

  <button onClick={() => {
    setForm({
      ...job,
      last_date: job.last_date || "",
      campus_date: job.campus_date || ""
    });
  }}>
    Edit
  </button>
  <button
    onClick={() => deleteJob(job.id)}
    style={{
      background: "#e74c3c",
      color: "white",
      border: "none",
      padding: "6px 10px",
      borderRadius: "6px",
      cursor: "pointer"
    }}
  >
    Delete
  </button>
</div>
      </div>
    ))}

  </div>
)}

        {/* 📄 Applications */}
        {activeTab === "applications" && (
  <div>
    <h2>Applications</h2>

    {/* 🔹 STEP 1: Show job list */}
    {!selectedJob && (
      <>
      <div style={styles.searchWrapper}>
        <input
          type="text"
          placeholder="🔍 Search jobs by title or company..."
          value={appJobSearch}
          onChange={(e) => setAppJobSearch(e.target.value)}
          style={styles.searchBar}
        />
      </div>
        <p>Select a job to view applicants</p>

        {jobs
        .filter(job =>
          job.title.toLowerCase().includes(appJobSearch.toLowerCase()) ||
          job.company_name.toLowerCase().includes(appJobSearch.toLowerCase())
        )
        .map((job) => (
          <div key={job.id} style={styles.job}>
            <h4>{job.title} ({job.company_name})</h4>

            <button onClick={() => viewApplications(job.id)}>
              View Applicants
            </button>
          </div>
        ))}
      </>
    )}

    {/* 🔹 STEP 2: Show applicants after selecting job */}
    {selectedJob && (
      <>
      <div style={styles.searchWrapper}>
          <input
            type="text"
            placeholder="🔍 Search student by name or email..."
            value={appSearch}
            onChange={(e) => setAppSearch(e.target.value)}
            style={styles.searchBar}
          />
        </div>
        <button onClick={() => {
          setSelectedJob(null);
          setApplications([]);
        }}>
          🔙 Back to Jobs
          </button>
        
       <div style={{ marginBottom: "20px", marginTop: "10px" }}>
  
  {selectedJobDetails && (
  <div style={styles.jobHeader}>
    <h3>
      {selectedJobDetails.title} ({selectedJobDetails.company_name})
    </h3>
  </div>
)}
  {/* 🔘 Toggle Button */}
  <button
    onClick={() => setShowSchedule(!showSchedule)}
    style={styles.toggleBtn}
  >
    {showSchedule ? "❌ Close Schedule" : "📅 Schedule Interview"}
  </button>

  {/* 📦 Collapsible Content */}
  {showSchedule && (
    <div style={styles.scheduleCard}>
      <h3 style={{ textAlign: "center", marginBottom: "15px" }}>
        Schedule Interview
      </h3>

      {/* Date & Time */}
      <div style={styles.scheduleRow}>
        <div style={styles.scheduleField}>
          <label>Date</label>
          <input
            type="date"
            value={interviewDate}
            onChange={(e) => setInterviewDate(e.target.value)}
          />
        </div>

        <div style={styles.scheduleField}>
          <label>Time</label>
          <input
            type="time"
            value={interviewTime}
            onChange={(e) => setInterviewTime(e.target.value)}
          />
        </div>
      </div>

      {/* Buttons */}
      <div style={styles.scheduleBtnGroup}>
        <button
          style={styles.primaryBtn}
          onClick={async () => {
            await API.put(`/jobs/${selectedJob}/schedule-interview`, {
              type: "all",
              interview_date: interviewDate,
              interview_time: interviewTime
            });
            alert("Scheduled for ALL ✅");
          }}
        >
          All
        </button>

        <button
          style={styles.secondaryBtn}
          onClick={async () => {
            await API.put(`/jobs/${selectedJob}/schedule-interview`, {
              type: "shortlisted",
              interview_date: interviewDate,
              interview_time: interviewTime
            });
            alert("Scheduled for Shortlisted ✅");
          }}
        >
          Shortlisted
        </button>
      </div>

      {/* Single */}
      <div style={styles.singleBox}>
        <select
          value={notifStudentId}
          onChange={(e) => setNotifStudentId(e.target.value)}
        >
          <option value="">Select Shortlisted Student</option>
          {applications
            .filter((a) => a.status === "Shortlisted")
            .map((a) => (
              <option key={a.id} value={a.student_id}>
                {a.name}
              </option>
            ))}
        </select>

        <button
          style={styles.singleBtn}
          onClick={async () => {
            const selected = applications.find(
              (a) => a.student_id == notifStudentId
            );

            if (!selected || selected.status !== "Shortlisted") {
              alert("Only shortlisted allowed ❌");
              return;
            }

            await API.put(`/jobs/${selectedJob}/schedule-interview`, {
              type: "single",
              student_id: notifStudentId,
              interview_date: interviewDate,
              interview_time: interviewTime
            });

            alert("Scheduled for student ✅");
          }}
        >
          Schedule Single
        </button>
      </div>
    </div>
  )}
</div>
        {applications.length === 0 && <p>No applicants</p>}

        {applications
          .filter(a =>
            a.name.toLowerCase().includes(appSearch.toLowerCase()) ||
            a.email.toLowerCase().includes(appSearch.toLowerCase())
          )
          .map((a) => (
          <div key={a.id} style={styles.app}>
            <p><b>{a.name}</b> ({a.email})</p>
            <p><b>Match Score:</b> {a.match_score || "N/A"}%</p>
            <p><b>Missing Skills:</b> {a.missing_skills || "N/A"}</p>
            {a.resume && (
              <a
                href={`http://localhost:5000/uploads/${a.resume}`}
                target="_blank"
                rel="noreferrer"
              >
                📄 Download Resume
              </a>
            )}

            <p><b>Skills:</b> {a.skills}</p>
            <p><b>Resume Screening:</b> {a.resume_screening}</p>

            {a.interview_date && (
              <p style={{ color: "blue" }}>
                📅 {a.interview_date} ⏰ {a.interview_time}
              </p>
            )}
            <button onClick={() => updateStatus(a.id, "Shortlisted")}>
              Shortlist
            </button>

            <button onClick={() => updateStatus(a.id, "Selected")}>
              Select
            </button>

            <button onClick={() => updateStatus(a.id, "Rejected")}>
              Reject
            </button>
          </div>
        ))}
      </>
    )}
  </div>
)}

{activeTab === "notifications" && (
  <div>
    <h2>Notifications</h2>

    {/* SEND NOTIFICATION PANEL */}
    <div style={styles.centerBox}>
  <div style={styles.notifyCard}>
    <h3 style={{ textAlign: "center", marginBottom: "15px" }}>
      Send Notification
    </h3>

    <div style={styles.formGroup}>
      <label style={styles.label}>Type</label>
      <select
        value={notifType}
        onChange={(e) => setNotifType(e.target.value)}
        style={styles.inputFull}
      >
        <option value="all">All Students</option>
        <option value="job">By Job Applicants</option>
        <option value="single">Single Student</option>
      </select>
    </div>

    {notifType === "job" && (
      <div style={styles.formGroup}>
        <label style={styles.label}>Select Job</label>
        <select
          value={notifJobId}
          onChange={(e) => setNotifJobId(e.target.value)}
          style={styles.inputFull}
        >
          <option value="">Select Job</option>
          {jobs.map(job => (
            <option key={job.id} value={job.id}>
              {job.title} ({job.company_name})
            </option>
          ))}
        </select>
      </div>
    )}

    {notifType === "single" && (
      <div style={styles.formGroup}>
        <label style={styles.label}>Select Student</label>
        <select
          value={notifStudentId}
          onChange={(e) => setNotifStudentId(e.target.value)}
          style={styles.inputFull}
        >
          <option value="">Select Student</option>
          {students.map(s => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.reg_no})
            </option>
          ))}
        </select>
      </div>
    )}

    <div style={styles.formGroup}>
      <label style={styles.label}>Message</label>
      <textarea
        placeholder="Enter your message..."
        value={notifMessage}
        onChange={(e) => setNotifMessage(e.target.value)}
        style={styles.textarea}
      />
    </div>

    <button
      style={{ ...styles.createBtn, marginTop: "10px" }}
      onClick={async () => {
        await API.post("/admin/send-notification", {
          type: notifType,
          message: notifMessage,
          job_id: notifJobId,
          student_id: notifStudentId
        });

        alert("Notification sent ✅");
        setNotifMessage("");
      }}
    >
      Send Notification
    </button>
  </div>
  </div>
</div>
)}
      </div>
    </div>
  );
}

// 🎨 STYLES
 const styles = {
  container: {
    display: "flex",
    width: "100%",
    minHeight: "100vh",
    background: "linear-gradient(to right, #eef2f3, #dfe9f3)"
  },

  sidebar: {
    width: "220px",
    background: "linear-gradient(to bottom, #375ca0, #243b55)",
    color: "white",
    display: "flex",
    flexDirection: "column",
    padding: "20px",
    gap: "15px",
    boxShadow: "2px 0 10px rgba(0,0,0,0.1)"
  },

  sidebarBtn: {
    padding: "10px",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    background: "transparent",
    color: "white",
    textAlign: "left"
  },

  main: {
    flex: 1,
    padding: "30px"
  },

  cards: {
    display: "flex",
    gap: "20px",
    flexWrap: "wrap"
  },

  card: {
    background: "white",
    padding: "25px",
    borderRadius: "12px",
    width: "180px",
    textAlign: "center",
    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
    transition: "0.3s"
  },

  centerWrapper: {
    display: "flex",
    justifyContent: "center",
    marginTop: "20px"
  },

  formCard: {
    width: "420px",
    background: "white",
    padding: "25px",
    borderRadius: "12px",
    boxShadow: "0 5px 20px rgba(0,0,0,0.15)",
    display: "flex",
    flexDirection: "column",
    gap: "12px"
  },

    input: {
      padding: "10px",
      borderRadius: "6px",
      border: "1px solid #ccc"
    },

  textarea: {
    padding: "10px",
    borderRadius: "6px",
    border: "1px solid #ccc",
    minHeight: "100px"
  },

  createBtn: {
    padding: "12px",
    background: "linear-gradient(to right, #00b09b, #96c93d)",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: "bold"
  },

  job: {
    background: "white",
    padding: "15px",
    marginTop: "15px",
    borderRadius: "10px",
    boxShadow: "0 3px 10px rgba(0,0,0,0.1)",
    transition: "0.2s"
  },

  app: {
  background: "white",
  padding: "15px",
  marginTop: "10px",
  borderRadius: "10px",
  boxShadow: "0 3px 10px rgba(0,0,0,0.1)",
  display: "flex",
  flexDirection: "column",   // ✅ ADD THIS
  gap: "5px"                 // ✅ ADD THIS
},
  btnGroup: {
    display: "flex",
    gap: "10px"
  },

  selectBtn: {
    background: "green",
    color: "white",
    border: "none",
    padding: "6px 10px",
    borderRadius: "5px",
    cursor: "pointer"
  },

  rejectBtn: {
    background: "red",
    color: "white",
    border: "none",
    padding: "6px 10px",
    borderRadius: "5px",
    cursor: "pointer"
  },

  searchWrapper: {
  width: "100%",
  marginBottom: "15px",
  },

  searchBar: {
    width: "100%",
    padding: "12px 16px",
    borderRadius: "25px", // ✅ rounded full bar
    border: "1px solid #ccc",
    outline: "none",
    fontSize: "14px",
    boxShadow: "0 3px 8px rgba(0,0,0,0.08)",
    transition: "0.2s",
  },
  formGroup: {
  display: "flex",
  flexDirection: "column",
  width: "100%"
},

label: {
  fontSize: "13px",
  fontWeight: "600",
  marginBottom: "5px",
  textAlign: "left"
},

inputFull: {
  width: "100%",
  padding: "10px",
  borderRadius: "6px",
  border: "1px solid #ccc",
  boxSizing: "border-box"
},

textarea: {
  width: "100%",
  padding: "10px",
  borderRadius: "6px",
  border: "1px solid #ccc",
  minHeight: "100px",
  boxSizing: "border-box"
},
  container: {
    display: "flex",
    width: "100%",
    minHeight: "100vh",
    background: "linear-gradient(to right, #eef2f3, #dfe9f3)"
  },

  sidebar: {
    width: "220px",
    background: "linear-gradient(to bottom, #375ca0, #243b55)",
    color: "white",
    display: "flex",
    flexDirection: "column",
    padding: "20px",
    gap: "15px",
    boxShadow: "2px 0 10px rgba(0,0,0,0.1)"
  },

  main: {
    flex: 1,
    padding: "30px"
  },

  cards: {
    display: "flex",
    gap: "20px",
    flexWrap: "wrap"
  },

  card: {
    background: "white",
    padding: "25px",
    borderRadius: "12px",
    width: "180px",
    textAlign: "center",
    boxShadow: "0 4px 12px rgba(0,0,0,0.1)"
  },

  centerWrapper: {
    display: "flex",
    justifyContent: "center",
    marginTop: "20px"
  },

  formCard: {
    width: "420px",
    background: "white",
    padding: "25px",
    borderRadius: "12px",
    boxShadow: "0 5px 20px rgba(0,0,0,0.15)",
    display: "flex",
    flexDirection: "column",
    gap: "12px"
  },

  formGroup: {
    display: "flex",
    flexDirection: "column",
    width: "100%"
  },

  label: {
    fontSize: "13px",
    fontWeight: "600",
    marginBottom: "5px",
    textAlign: "left"
  },

  inputFull: {
    width: "100%",
    padding: "10px",
    borderRadius: "6px",
    border: "1px solid #ccc",
    boxSizing: "border-box"
  },

  textarea: {
    width: "100%",
    padding: "10px",
    borderRadius: "6px",
    border: "1px solid #ccc",
    minHeight: "100px",
    boxSizing: "border-box"
  },

  createBtn: {
    padding: "12px",
    background: "linear-gradient(to right, #00b09b, #96c93d)",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: "bold"
  },

  job: {
    background: "white",
    padding: "15px",
    marginTop: "15px",
    borderRadius: "10px",
    boxShadow: "0 3px 10px rgba(0,0,0,0.1)"
  },

  app: {
    background: "white",
    padding: "15px",
    marginTop: "10px",
    borderRadius: "10px",
    boxShadow: "0 3px 10px rgba(0,0,0,0.1)",
    display: "flex",
    flexDirection: "column",
    gap: "5px"
  },

  searchWrapper: {
    width: "100%",
    marginBottom: "15px"
  },

  searchBar: {
    width: "100%",
    padding: "12px 16px",
    borderRadius: "25px",
    border: "1px solid #ccc",
    outline: "none",
    fontSize: "14px",
    boxShadow: "0 3px 8px rgba(0,0,0,0.08)"
  },

  // ✅ NEW: for centered notification box
  centerBox: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    marginTop: "30px"
  },

  notifyCard: {
    width: "100%",
    maxWidth: "500px",
    padding: "25px",
    borderRadius: "12px",
    background: "#fff",
    boxShadow: "0 10px 25px rgba(0,0,0,0.1)"
  },
  scheduleCard: {
  background: "#fff",
  padding: "20px",
  marginTop: "20px",
  borderRadius: "12px",
  boxShadow: "0 5px 15px rgba(0,0,0,0.1)",
  marginBottom: "20px"
},

scheduleRow: {
  display: "flex",
  gap: "15px",
  marginBottom: "15px",
  flexWrap: "wrap"
},

scheduleField: {
  flex: 1,
  display: "flex",
  flexDirection: "column",
  gap: "5px"
},

scheduleBtnGroup: {
  display: "flex",
  gap: "10px",
  justifyContent: "center",
  marginBottom: "15px",
  flexWrap: "wrap"
},

primaryBtn: {
  background: "#27ae60",
  color: "white",
  border: "none",
  padding: "10px 15px",
  borderRadius: "6px",
  cursor: "pointer"
},

secondaryBtn: {
  background: "#f39c12",
  color: "white",
  border: "none",
  padding: "10px 15px",
  borderRadius: "6px",
  cursor: "pointer"
},

singleBox: {
  marginTop: "10px",
  display: "flex",
  flexDirection: "column",
  gap: "10px"
},

singleBtn: {
  background: "#2980b9",
  color: "white",
  border: "none",
  padding: "10px",
  borderRadius: "6px",
  cursor: "pointer"
},
jobHeader: {
  background: "#fff",
  padding: "15px",
  borderRadius: "10px",
  marginBottom: "10px",
  boxShadow: "0 3px 10px rgba(0,0,0,0.1)",
  textAlign: "center"
},

toggleBtn: {
  background: "#8e44ad",
  color: "white",
  border: "none",
  padding: "10px 15px",
  borderRadius: "6px",
  cursor: "pointer",
  marginTop: "10px"
}
};