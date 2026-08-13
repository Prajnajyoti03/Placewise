import { useEffect, useState } from "react";
import API from "../utils/api";
export default function Jobs() {
  const [jobs, setJobs] = useState([]);
  const [matchData, setMatchData] = useState({});
  const [search, setSearch] = useState("");
  const [profile, setProfile] = useState(null);
  const [appliedJobs, setAppliedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openJobId, setOpenJobId] = useState(null);

//fetch job
const fetchJobs = async () => {
  try {
    const res = await API.get("/jobs");

    // 🔥 sort latest first
    const sorted = res.data.sort((a, b) => b.id - a.id);

    setJobs(sorted);
  } catch {
    alert("Failed to load jobs ❌");
  }
};

  //fetch profile to check if resume is uploaded
  const fetchProfile = async () => {
  try {
    const res = await API.get("/profile");
    setProfile(res.data);
  } catch (err) {
    console.error(err);
  }
};

// applied job
const fetchAppliedJobs = async () => {
  const res = await API.get("/my-applications");
  console.log("API DATA:", res.data);
  const ids = res.data.map(app => app.job_id); // now works ✅
  console.log("IDS:", ids);
  setAppliedJobs(ids);
};

  useEffect(() => {
  const init = async () => {
    await fetchProfile();
    await fetchAppliedJobs();
    await fetchJobs();
    setLoading(false);
  };
  init();
}, []);


  useEffect(() => {
  const fetchMatches = async () => {
    let temp = {};

    await Promise.all(
    jobs.map(async (job) => {
      const res = await API.get(`/match/${job.id}`);
      temp[job.id] = res.data;
    })
  );
    setMatchData(temp);
  };
  if (jobs.length) fetchMatches();
}, [jobs]);

if (loading) return <h2>Loading...</h2>;

  // 🎯 MATCH + AI GAP
  const getMatch = async (jobId) => {
    const res = await API.get(`/match/${jobId}`);

    setMatchData((prev) => ({
      ...prev,
      [jobId]: res.data
    }));
  };

  // 📩 APPLY
const applyJob = async (jobId) => {
  if (!profile?.resume) {
    alert("⚠️ Please upload your resume before applying");
    return;
  }

  try {
    const res = await API.post("/apply", { job_id: jobId });

    alert(res.data.message);

    // ✅ instantly mark as applied
    setAppliedJobs((prev) => [...prev, jobId]);

  } catch (err) {
    alert(err.response?.data?.message || "Error");
  }
};

//  DD/MM/YYYY
const formatDate = (date) => {
  if (!date) return "Will be notified later";

  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();

  return `${day}/${month}/${year}`;
};



//recommendation
const getRecommendation = (percent) => {
  if (percent >= 70) return { text: "🔥 Strong Fit - Apply", color: "green" };
  if (percent >= 40) return { text: "⚠️ Moderate Fit", color: "orange" };
  return { text: "❌ Not Recommended", color: "red" };
};
  // 🔍 FILTER
  const filteredJobs = jobs.filter((job) =>
    job.title.toLowerCase().includes(search.toLowerCase()) ||
    job.company_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Available Jobs</h2>

      {/* 🔍 Search */}
      <input
        placeholder="Search jobs..."
        style={styles.search}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div style={styles.grid}>
        {filteredJobs.map((job, index) => {
  const isOpen = openJobId === job.id || index === 0; // latest open by default

  return (
    <div key={job.id} style={styles.card}>
      
      {/* 🔹 Always visible (collapsed view) */}
      <div
        onClick={() => setOpenJobId(isOpen ? null : job.id)}
        style={{ cursor: "pointer" }}
      >
        <h3>{job.title}</h3>
        <p style={styles.company}>{job.company_name}</p>
      </div>

      {/* 🔹 Expanded content */}
      {isOpen && (
        <>
          <p><b>Skills:</b> {job.required_skills}</p>
          <p><b>CGPA:</b> {job.min_cgpa}</p>

          <p><b>📍 Location:</b> {job.location || "Not specified"}</p>
          <p><b>💰 CTC:</b> {job.ctc ? `${job.ctc} LPA` : "Not disclosed"}</p>

          <p><b>Last Date:</b> {job.last_date && formatDate(job.last_date)}</p>

          <p>
            <b>Campus Date:</b>{" "}
            {job.campus_date ? formatDate(job.campus_date) : "Will be notified later"}
          </p>

          {job.jd_file ? (
            <a
              href={`http://localhost:5000/uploads/${job.jd_file}`}
              target="_blank"
              rel="noreferrer"
            >
              📄 View JD
            </a>
          ) : (
            <p>{job.description}</p>
          )}

          {/* MATCH */}
          {matchData[job.id] && (() => {
            const percent = matchData[job.id]?.matchPercentage || 0;
            const rec = getRecommendation(percent);

            return (
              <div style={styles.matchBox}>
                <p>🎯 Match: {percent}%</p>

                <p style={{ color: rec.color, fontWeight: "bold" }}>
                  {rec.text}
                </p>
                {matchData[job.id].matchedSkills.length > 0 && (
                    <p style={{ color: "green" }}>
                      ✔ {matchData[job.id].matchedSkills.join(", ")}
                    </p>
                  )}

                  {matchData[job.id].missingSkills.length > 0 && (
                    <>
                      <p style={{ color: "red" }}>
                        ❌ Missing: {matchData[job.id].missingSkills.join(", ")}
                      </p>

                      <p style={styles.ai}>
                        💡 Learn {matchData[job.id].missingSkills.join(", ")}
                      </p>
                    </>
                  )}
              </div>
            );
          })()}
        </>
      )}

      {/* 🔹 Apply button always visible */}
      <button
        style={{
          ...styles.applyBtn,
          background: appliedJobs.includes(job.id)
            ? "#ccc"
            : !profile?.resume
            ? "#ccc"
            : "#2ecc71",
          cursor: appliedJobs.includes(job.id) || !profile?.resume
            ? "not-allowed"
            : "pointer"
        }}
        onClick={() => applyJob(job.id)}
        disabled={appliedJobs.includes(job.id) || !profile?.resume}
      >
        {appliedJobs.includes(job.id)
          ? "Applied ✅"
          : profile?.resume
          ? "Apply"
          : "Upload Resume First"}
      </button>
    </div>
  );
})}
      </div>
    </div>
  );
}

const styles = {
  container: {
    padding: "30px",
    background: "#f4f6f9",
    minHeight: "100vh"
  },

  title: {
    fontSize: "26px",
    marginBottom: "20px"
  },

  search: {
    width: "100%",
    padding: "12px",
    marginBottom: "20px",
    borderRadius: "8px",
    border: "1px solid #ccc"
  },

  grid: {
  display: "flex",
  flexDirection: "column",
  gap: "15px"
},

  card: {
  background: "#fff",
  padding: "15px", // 🔥 reduced
  borderRadius: "10px",
  boxShadow: "0 4px 12px rgba(0,0,0,0.08)"
},

  company: {
    color: "#666",
    marginBottom: "10px"
  },

  matchBtn: {
    marginTop: "10px",
    padding: "8px",
    background: "#3498db",
    color: "white",
    border: "none",
    borderRadius: "6px"
  },

  applyBtn: {
    marginTop: "10px",
    padding: "10px",
    width: "100%",
    background: "#2ecc71",
    color: "white",
    border: "none",
    borderRadius: "6px"
  },

  matchBox: {
    marginTop: "10px",
    padding: "10px",
    background: "#ecf0f1",
    borderRadius: "8px"
  },

  ai: {
    marginTop: "5px",
    fontSize: "13px",
    color: "#555"
  }
};


// import { useEffect, useState } from "react";
// import API from "../utils/api";

// export default function Jobs() {
//   const [jobs, setJobs] = useState([]);
//   const [matchData, setMatchData] = useState({});
//   const [search, setSearch] = useState("");
//   const [profile, setProfile] = useState(null);
//   const [appliedJobs, setAppliedJobs] = useState([]);

//   useEffect(() => {
//     fetchJobs();
//     fetchProfile();
//     fetchAppliedJobs();
//   }, []);

//   useEffect(() => {
//   const fetchMatches = async () => {
//     let temp = {};

//     await Promise.all(
//     jobs.map(async (job) => {
//       const res = await API.get(`/match/${job.id}`);
//       temp[job.id] = res.data;
//     })
//   );
//     setMatchData(temp);
//   };

//   if (jobs.length) fetchMatches();
// }, [jobs]);
  
// //fetch job
//   const fetchJobs = async () => {
//   try {
//     const res = await API.get("/jobs");
//     setJobs(res.data);

//     fetchJobMatches(res.data); // 🔥 ADD THIS
//   } catch {
//     alert("Failed to load jobs ❌");
//   }
// };

//   //fetch profile to check if resume is uploaded
//   const fetchProfile = async () => {
//   try {
//     const res = await API.get("/profile");
//     setProfile(res.data);
//   } catch (err) {
//     console.error(err);
//   }
// };

// // applied job
// const fetchAppliedJobs = async () => {
//   const res = await API.get("/my-applications");
  
//   const ids = res.data.map(app => app.job_id);
//   setAppliedJobs(ids);
// };

//   // 🎯 MATCH + AI GAP
//   const getMatch = async (jobId) => {
//     const res = await API.get(`/match/${jobId}`);

//     setMatchData((prev) => ({
//       ...prev,
//       [jobId]: res.data
//     }));
//   };

//   // 📩 APPLY
// const applyJob = async (jobId) => {
//   if (!profile?.resume) {
//     alert("⚠️ Please upload your resume before applying");
//     return;
//   }

//   try {
//     const res = await API.post("/apply", { job_id: jobId });

//     alert(res.data.message);

//     // ✅ instantly mark as applied
//     setAppliedJobs((prev) => [...prev, jobId]);

//   } catch (err) {
//     alert(err.response?.data?.message || "Error");
//   }
// };

// //fetch job match
// const fetchJobMatches = async (jobsList) => {
//   let temp = {};

//   for (let job of jobsList) {
//     try {
//       const res = await API.get(`/match/${job.id}`);
//       temp[job.id] = res.data.matchPercentage;
//     } catch (err) {
//       temp[job.id] = 0;
//     }
//   }

//   setJobMatches(temp);
// };


// //recommendation
// const getRecommendation = (percent) => {
//   if (percent >= 70) return { text: "🔥 Strong Fit - Apply", color: "green" };
//   if (percent >= 40) return { text: "⚠️ Moderate Fit", color: "orange" };
//   return { text: "❌ Not Recommended", color: "red" };
// };
//   // 🔍 FILTER
//   const filteredJobs = jobs.filter((job) =>
//     job.title.toLowerCase().includes(search.toLowerCase()) ||
//     job.company_name.toLowerCase().includes(search.toLowerCase())
//   );

//   return (
//     <div style={styles.container}>
//       <h2 style={styles.title}>Available Jobs</h2>

//       {/* 🔍 Search */}
//       <input
//         placeholder="Search jobs..."
//         style={styles.search}
//         value={search}
//         onChange={(e) => setSearch(e.target.value)}
//       />

//       <div style={styles.grid}>
//         {filteredJobs.map((job) => (
//           <div key={job.id} style={styles.card}>
//             <h3>{job.title}</h3>
//             <p style={styles.company}>{job.company_name}</p>

//             <p><b>Skills:</b> {job.required_skills}</p>
//             <p><b>CGPA:</b> {job.min_cgpa}</p>

//             <p><b>📍 Location:</b> {job.location || "Not specified"}</p>
//             <p><b>💰 CTC:</b> {job.ctc ? `${job.ctc} LPA` : "Not disclosed"}</p>
//             <p>
//               <b>Last Date:</b>{" "}
//               {job.last_date ? job.last_date : "Will be notified later"}
//             </p>

//             <p>
//               <b>Campus Date:</b>{" "}
//               {job.campus_date ? job.campus_date : "Will be notified later"}
//             </p>

//             {job.jd_file ? (
//               <a
//                 href={`http://localhost:5000/uploads/${job.jd_file}`}
//                 target="_blank"
//                 rel="noreferrer"
//               >
//                 📄 View JD
//               </a>
//             ) : (
//               <p>{job.description}</p>
//             )}

//             {/* ✅ FIXED PART */}
//             {matchData[job.id] && (() => {
//               const percent = matchData[job.id]?.matchPercentage || 0;
//               const rec = getRecommendation(percent);

//               return (
//                 <div style={styles.matchBox}>
//                   <p>🎯 Match: {percent}%</p>

//                   <p style={{ color: rec.color, fontWeight: "bold" }}>
//                     {rec.text}
//                   </p>

//                   {matchData[job.id].matchedSkills.length > 0 && (
//                     <p style={{ color: "green" }}>
//                       ✔ {matchData[job.id].matchedSkills.join(", ")}
//                     </p>
//                   )}

//                   {matchData[job.id].missingSkills.length > 0 && (
//                     <>
//                       <p style={{ color: "red" }}>
//                         ❌ Missing: {matchData[job.id].missingSkills.join(", ")}
//                       </p>

//                       <p style={styles.ai}>
//                         💡 Learn {matchData[job.id].missingSkills.join(", ")}
//                       </p>
//                     </>
//                   )}
//                 </div>
//               );
//             })()}

//             <button
//   style={{
//     ...styles.applyBtn,
//     background: appliedJobs.includes(job.id)
//       ? "#ccc"
//       : !profile?.resume
//       ? "#ccc"
//       : "#2ecc71",
//     cursor: appliedJobs.includes(job.id) || !profile?.resume
//       ? "not-allowed"
//       : "pointer"
//   }}
//   onClick={() => applyJob(job.id)}
//   disabled={appliedJobs.includes(job.id) || !profile?.resume}
// >
//   {appliedJobs.includes(job.id)
//     ? "Applied ✅"
//     : profile?.resume
//     ? "Apply"
//     : "Upload Resume First"}
// </button>
//           </div>
//         ))}
//       </div>
//     </div>
//   );
// }

// const styles = {
//   container: {
//     padding: "30px",
//     background: "#f4f6f9",
//     minHeight: "100vh"
//   },

//   title: {
//     fontSize: "26px",
//     marginBottom: "20px"
//   },

//   search: {
//     width: "100%",
//     padding: "12px",
//     marginBottom: "20px",
//     borderRadius: "8px",
//     border: "1px solid #ccc"
//   },

//   grid: {
//     display: "grid",
//     gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
//     gap: "20px"
//   },

//   card: {
//     background: "#fff",
//     padding: "20px",
//     borderRadius: "12px",
//     boxShadow: "0 6px 18px rgba(0,0,0,0.08)"
//   },

//   company: {
//     color: "#666",
//     marginBottom: "10px"
//   },

//   matchBtn: {
//     marginTop: "10px",
//     padding: "8px",
//     background: "#3498db",
//     color: "white",
//     border: "none",
//     borderRadius: "6px"
//   },

//   applyBtn: {
//     marginTop: "10px",
//     padding: "10px",
//     width: "100%",
//     background: "#2ecc71",
//     color: "white",
//     border: "none",
//     borderRadius: "6px"
//   },

//   matchBox: {
//     marginTop: "10px",
//     padding: "10px",
//     background: "#ecf0f1",
//     borderRadius: "8px"
//   },

//   ai: {
//     marginTop: "5px",
//     fontSize: "13px",
//     color: "#555"
//   }
// };