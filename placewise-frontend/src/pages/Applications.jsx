import { useEffect, useState } from "react";
import API from "../utils/api";

export default function Applications() {
  const [apps, setApps] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [search, setSearch] = useState("");
  useEffect(() => {
    fetchApps();
     const interval = setInterval(fetchApps, 5000);

  return () => clearInterval(interval);
  }, []);

  const fetchApps = async () => {
    const res = await API.get("/my-applications");
    console.log("API DATA 👉", res.data); 
    setApps(res.data);
  };

  const toggleDetails = (id) => {
  setOpenId(openId === id ? null : id);
};

const sortedApps = [...apps].sort(
  (a, b) => new Date(b.created_at) - new Date(a.created_at)
);

const filteredApps = sortedApps.filter((a) =>
  (a.title || "").toLowerCase().includes(search.toLowerCase()) ||
  (a.company_name || "").toLowerCase().includes(search.toLowerCase())
);

const handleWithdraw = async (jobId) => {
  try {
    await API.delete(`/applications/${jobId}`);
    
    // remove from UI instantly
    setApps(prev => prev.filter(app => app.job_id !== jobId));
    
    alert("Application withdrawn ✅");
  } catch (err) {
    console.error(err);
    alert("Error withdrawing ❌");
  }
};
  return (
  <div style={styles.container}>
    <h2 style={styles.title}>My Applications</h2>
    <input
  type="text"
  placeholder="Search by job title or company..."
  value={search}
  onChange={(e) => setSearch(e.target.value)}
  style={styles.searchBar}
/>
    {filteredApps.length === 0 ? (
  <div style={styles.emptyBox}>
    <p>No applications yet ❌</p>
  </div>
) : (
  <div style={styles.grid}>
    {filteredApps.map((a, i) => (   // ✅ FIXED HERE
      <div key={a.id} style={styles.card}>
  
  <div style={styles.header}>
    <h3 style={styles.jobTitle}>{a.title}</h3>
    <span
      style={{
        ...styles.status,
        background:
          a.status === "Selected"
            ? "#2ecc71"
            : a.status === "Rejected"
            ? "#e74c3c"
            : "#3498db"
      }}
    >
      {a.status}
    </span>
  </div>

  <p style={styles.company}>{a.company_name}</p>
  <p style={{ fontSize: "13px", color: "#888" }}>
  📅 Applied on: {new Date(a.created_at).toLocaleDateString("en-IN")}
</p>


  {/* 🔘 DETAILS BUTTON */}
<div style={styles.actions}>
  <button
    style={styles.detailsBtn}
    onClick={() => toggleDetails(a.id)}
  >
    {openId === a.id ? "Hide ▲" : "View ▼"}
  </button>

  {a.status === "Applied" && (
    <button
      style={styles.withdrawBtn}
      onClick={() => handleWithdraw(a.job_id)}
    >
      Withdraw
    </button>
  )}
</div>

  {/* 🔥 HIDDEN DETAILS */}
  {openId === a.id && (
    <div style={styles.detailsBox}>
      <p><b>Skills:</b> {a.required_skills || "Not specified"}</p>
      <p><b>Location:</b> {a.location || "Not specified"}</p>
      <p><b>CTC:</b> {a.ctc ? `${a.ctc} LPA` : "Not disclosed"}</p>
      <p><b>CGPA:</b> {a.min_cgpa ?? "N/A"}</p>
      <p><b>Last Date:</b> {a.last_date || "Will be updated"}</p>
      <p><b>Campus Date:</b> {a.campus_date || "Will be updated"}</p>
      <p>{a.description || "No description available"}</p>
    </div>
  )}

  <div style={styles.footer}>
    <span style={styles.tag}>Application #{i + 1}</span>
  </div>

</div>
        ))}
      </div>
    )}
  </div>
  );
}
const styles = {
  container: {
    padding: "40px",
    background: "linear-gradient(to right, #eef2f3, #dfe9f3)",
    minHeight: "100vh"
  },

  title: {
    fontSize: "28px",
    fontWeight: "700",
    marginBottom: "25px",
    color: "#2c3e50",
    textAlign: "center"
  },

  grid: {
  display: "flex",
  flexDirection: "column",
  gap: "20px"
},

  card: {
    background: "#ffffff",
    padding: "20px",
    borderRadius: "14px",
    boxShadow: "0 8px 20px rgba(0,0,0,0.08)",
    transition: "all 0.3s ease",
    cursor: "pointer",
    border: "1px solid #eee"
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "10px"
  },

  jobTitle: {
    fontSize: "18px",
    fontWeight: "600",
    margin: 0,
    color: "#2c3e50"
  },

  company: {
    marginTop: "8px",
    color: "#637172",
    fontSize: "20px",
    fontWeight:"500",
  },

  status: {
    padding: "6px 12px",
    borderRadius: "20px",
    color: "white",
    fontSize: "12px",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: "0.5px"
  },

  footer: {
    marginTop: "15px",
    display: "flex",
    justifyContent: "flex-end"
  },

  tag: {
    fontSize: "12px",
    background: "linear-gradient(to right, #e3eaf2, #f5f7fa)",
    padding: "6px 12px",
    borderRadius: "8px",
    color: "#555",
    fontWeight: "500"
  },

  emptyBox: {
    background: "#ffffff",
    padding: "40px",
    borderRadius: "14px",
    textAlign: "center",
    boxShadow: "0 6px 16px rgba(0,0,0,0.08)",
    color: "#777",
    fontSize: "16px"
  },
  detailsBtn: {
  marginTop: "10px",
  padding: "6px 10px",
  background: "#3498db",
  color: "#fff",
  border: "none",
  borderRadius: "6px",
  cursor: "pointer"
},

detailsBox: {
  marginTop: "10px",
  padding: "12px",
  background: "#f4f6f9",
  borderRadius: "8px",
  textAlign: "left",
  fontSize: "14px",
  lineHeight: "1.6"
},
withdrawBtn: {
  marginTop: "10px",
  padding: "6px 10px",
  background: "#e74c3c",
  color: "#fff",
  border: "none",
  borderRadius: "6px",
  cursor: "pointer"
},
searchBar: {
  width: "100%",
  padding: "10px 15px",
  marginBottom: "20px",
  borderRadius: "8px",
  border: "1px solid #ccc",
  fontSize: "14px",
  outline: "none",
  boxShadow: "0 2px 5px rgba(0,0,0,0.05)"
},
};
// import { useEffect, useState } from "react";
// import API from "../utils/api";

// export default function Applications() {
//   const [apps, setApps] = useState([]);
//   const [openId, setOpenId] = useState(null);

//   useEffect(() => {
//     fetchApps();
//   }, []);

//   const fetchApps = async () => {
//     const res = await API.get("/my-applications");
//     console.log("API DATA 👉", res.data); 
//     setApps(res.data);
//   };

//   const toggleDetails = (id) => {
//   setOpenId(openId === id ? null : id);
// };

//   return (
//   <div style={styles.container}>
//     <h2 style={styles.title}>My Applications</h2>

//     {apps.length === 0 ? (
//       <div style={styles.emptyBox}>
//         <p>No applications yet ❌</p>
//       </div>
//     ) : (
//       <div style={styles.grid}>
//         {apps.map((a, i) => (
//          <div key={i} style={styles.card}>
  
//   <div style={styles.header}>
//     <h3 style={styles.jobTitle}>{a.title}</h3>
//     <span
//       style={{
//         ...styles.status,
//         background:
//           a.status === "Selected"
//             ? "#2ecc71"
//             : a.status === "Rejected"
//             ? "#e74c3c"
//             : "#3498db"
//       }}
//     >
//       {a.status}
//     </span>
//   </div>

//   <p style={styles.company}>{a.company_name}</p>

//   {/* 🔘 DETAILS BUTTON */}
//   <button
//     style={styles.detailsBtn}
//     onClick={() => toggleDetails(a.id)}
//   >
//     {openId === a.id ? "Hide Details ▲" : "View Details ▼"}
//   </button>

//   {/* 🔥 HIDDEN DETAILS */}
//   {openId === a.id && (
//     <div style={styles.detailsBox}>
//       <p><b>Skills:</b> {a.required_skills || "Not specified"}</p>
//       <p><b>Location:</b> {a.location || "Not specified"}</p>
//       <p><b>CTC:</b> {a.ctc ? `${a.ctc} LPA` : "Not disclosed"}</p>
//       <p><b>CGPA:</b> {a.min_cgpa ?? "N/A"}</p>
//       <p><b>Last Date:</b> {a.last_date || "Will be updated"}</p>
//       <p><b>Campus Date:</b> {a.campus_date || "Will be updated"}</p>
//       <p>{a.description || "No description available"}</p>
//     </div>
//   )}

//   <div style={styles.footer}>
//     <span style={styles.tag}>Application #{i + 1}</span>
//   </div>

// </div>
//         ))}
//       </div>
//     )}
//   </div>
//   );
// }
// const styles = {
//   container: {
//     padding: "40px",
//     background: "linear-gradient(to right, #eef2f3, #dfe9f3)",
//     minHeight: "100vh"
//   },

//   title: {
//     fontSize: "28px",
//     fontWeight: "700",
//     marginBottom: "25px",
//     color: "#2c3e50",
//     textAlign: "center"
//   },

//   grid: {
//     display: "grid",
//     gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
//     gap: "25px"
//   },

//   card: {
//     background: "#ffffff",
//     padding: "20px",
//     borderRadius: "14px",
//     boxShadow: "0 8px 20px rgba(0,0,0,0.08)",
//     transition: "all 0.3s ease",
//     cursor: "pointer",
//     border: "1px solid #eee"
//   },

//   header: {
//     display: "flex",
//     justifyContent: "space-between",
//     alignItems: "center",
//     marginBottom: "10px"
//   },

//   jobTitle: {
//     fontSize: "18px",
//     fontWeight: "600",
//     margin: 0,
//     color: "#2c3e50"
//   },

//   company: {
//     marginTop: "8px",
//     color: "#637172",
//     fontSize: "20px",
//     fontWeight:"500",
//   },

//   status: {
//     padding: "6px 12px",
//     borderRadius: "20px",
//     color: "white",
//     fontSize: "12px",
//     fontWeight: "600",
//     textTransform: "uppercase",
//     letterSpacing: "0.5px"
//   },

//   footer: {
//     marginTop: "15px",
//     display: "flex",
//     justifyContent: "flex-end"
//   },

//   tag: {
//     fontSize: "12px",
//     background: "linear-gradient(to right, #e3eaf2, #f5f7fa)",
//     padding: "6px 12px",
//     borderRadius: "8px",
//     color: "#555",
//     fontWeight: "500"
//   },

//   emptyBox: {
//     background: "#ffffff",
//     padding: "40px",
//     borderRadius: "14px",
//     textAlign: "center",
//     boxShadow: "0 6px 16px rgba(0,0,0,0.08)",
//     color: "#777",
//     fontSize: "16px"
//   },
//   detailsBtn: {
//   marginTop: "10px",
//   padding: "6px 10px",
//   background: "#3498db",
//   color: "#fff",
//   border: "none",
//   borderRadius: "6px",
//   cursor: "pointer"
// },

// detailsBox: {
//   marginTop: "10px",
//   padding: "12px",
//   background: "#f4f6f9",
//   borderRadius: "8px",
//   textAlign: "left",
//   fontSize: "14px",
//   lineHeight: "1.6"
// }
// };