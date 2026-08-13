import { useEffect, useState } from "react";
import API from "../utils/api";

const allSkills = [
  "Java", "Python", "React", "Node.js", "SQL", "C++", "HTML", "CSS"
];

export default function Profile() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    skills: [],
    cgpa: "",
    backlog: "",
    profile_photo: "",
    resume: ""
  });

  const [skillInput, setSkillInput] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [editMode, setEditMode] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    const res = await API.get("/profile");

    setForm({
      ...res.data,
      skills: res.data.skills ? res.data.skills.split(",") 
      : []
    });
  };

  const updateProfile = async () => {
  await API.put("/profile", {
    ...form,
    skills: form.skills
      .map(s => s.toLowerCase().trim().replace(/\s+/g, ""))
      .join(",")
  });

  alert("Updated ✅");
  setEditMode(false);
};

  // ✅ Add skill
  const addSkill = (skill) => {
  const clean = skill.toLowerCase().trim().replace(/\s+/g, "");

  if (!clean) return;

  if (!form.skills.includes(clean)) {
    setForm({ ...form, skills: [...form.skills, clean] });
  }

  setSkillInput("");
  setShowDropdown(false);
};

  // ❌ Remove skill
  const removeSkill = (skill) => {
    setForm({
      ...form,
      skills: form.skills.filter((s) => s !== skill)
    });
  };

  // 📷 Upload Photo
  const uploadPhoto = async (e) => {
    const data = new FormData();
    data.append("photo", e.target.files[0]);

    const res = await API.post("/upload-photo", data);
    setForm({ ...form, profile_photo: res.data.filePath });
  };

  // 📄 Upload Resume
const uploadResume = async (e) => {
  const data = new FormData();
  data.append("resume", e.target.files[0]);

  try {
    const res = await API.post("/upload-resume", data);

    // ✅ update resume path
    let updatedSkills = form.skills;

    // ✅ if backend sends extracted skills
    if (res.data.skills) {
  updatedSkills = res.data.skills
    .split(",")
    .map(s => s.toLowerCase().trim().replace(/\s+/g, ""));
}else {
      // ✅ ADD HERE
      alert("Resume uploaded but skills not detected. Please add manually ⚠️");
    }

    setForm({
      ...form,
      resume: res.data.filePath,
      skills: updatedSkills   // 🔥 AUTO UPDATE SKILLS
    });

    alert("Resume uploaded & skills updated ✅");

  } catch (err) {
    alert("Upload failed ❌");
  }
};

  // 🔍 Filter skills
  const filteredSkills = allSkills.filter(
  (s) =>
    s.toLowerCase().includes(skillInput.toLowerCase()) &&
    !form.skills.includes(
      s.toLowerCase().trim().replace(/\s+/g, "")
    )
);

  const getProfileCompletion = () => {
  let total = 7;
  let filled = 0;

  if (form.name) filled++;
  if (form.email) filled++;
  if (form.phone) filled++;
  if (form.skills.length > 0) filled++;
  if (form.cgpa) filled++;
  if (form.backlog !== "") filled++;
  if (form.resume) filled++;

  return Math.round((filled / total) * 100);
};

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h2 style={styles.title}>My Profile</h2>

        {/* 📷 PROFILE PHOTO */}
        <div style={styles.center}>
          <img
            src={
              form.profile_photo
                ? `http://localhost:5000/uploads/${form.profile_photo}`
                : "https://via.placeholder.com/100"
            }
            style={styles.avatar}
          />
          <div style={styles.photoLabel}>
            Profile Photo
          </div>

          {editMode && (
            <>
              <div style={{ display: "flex", justifyContent: "center", marginLeft: "60px" }}>
                <input type="file" onChange={uploadPhoto} />
              </div>

              {form.profile_photo && (
                <button
                  style={{ marginTop: "10px", color: "red" }}
                  onClick={async () => {
                    console.log("DELETE PHOTO CLICKED 🔥");

                    try {
                      if (!window.confirm("Are you sure you want to delete?")) return;

                      const res = await API.delete("/remove-photo");
                      console.log("RESPONSE:", res.data);

                      setForm({ ...form, profile_photo: "" });

                      alert("Photo removed ✅");
                    } catch (err) {
                      console.error("ERROR:", err);
                      alert("Failed to remove photo ❌");
                    }
                  }}
                >
                  Remove Photo ❌
                </button>
              )}
            </>
          )}
        </div>

        {!editMode ? (
          <>
            <div style={styles.infoBox}><b>Name:</b> {form.name}</div>
            <div style={styles.infoBox}><b>Email:</b> {form.email}</div>
            <div style={styles.infoBox}><b>Phone:</b> {form.phone}</div>
            
            {/* 🏷️ Skills */}
            <div>
              <b>Skills:</b>
              <div style={styles.chipContainer}>
                {form.skills.map((s, i) => (
                  <span key={i} style={styles.chip}>{s.charAt(0).toUpperCase() + s.slice(1)}</span>
                ))}
              </div>
            </div>

            <p><b>CGPA:</b> {form.cgpa}</p>
            <p><b>Backlog:</b> {form.backlog}</p>
            <div style={styles.infoBox}>
              <b>Resume:</b>{" "}
              {form.resume ? (
                <span style={{ color: "green" }}>Uploaded ✅</span>
              ) : (
                <span style={{ color: "red" }}>Not Uploaded ❌</span>
              )}
            </div>
            {!form.resume && (
              <div style={{ color: "red", background: "#ffecec", padding: "8px", borderRadius: "6px" }}>
                ⚠️ Please upload your resume to apply for jobs
              </div>
            )}

            {/* 📄 Resume */}
           {form.resume && (
              <>
                <div>
                  <a
                    href={`http://localhost:5000/uploads/${form.resume}`}
                    target="_blank"
                    style={styles.link}
                  >
                    View Resume
                  </a>
                </div>

                <div style={{ color: "green", marginTop: "5px" }}>
                  ✅ Skills may be auto-updated from resume
                </div>
              </>
            )}

            <button style={styles.button} onClick={() => setEditMode(true)}>
              Edit Profile
            </button>
            <div style={styles.progressBox}>
              <p>Profile Completion: {getProfileCompletion()}%</p>
              <div style={styles.progressBar}>
                <div
                  style={{
                    ...styles.progressFill,
                    width: `${getProfileCompletion()}%`
                  }}
                />
              </div>
            </div>


          </>
        ) : (
          <>
            <div style={styles.row}>
            <label style={styles.labelLeft}>Name:</label>
            <input
              style={styles.input}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Name"
            />
          </div>
            <div style={styles.row}>
              <label style={styles.labelLeft}>Phone:</label>
              <input
                style={styles.input}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Phone"
              />
            </div>

            {/* 🏷️ Skill Input */}
            <div style={{ position: "relative" }}>
              <div style={styles.row}>
                <label style={styles.labelLeft}>Skills:</label>
                <div style={{ width: "100%" }}>
              <input
                style={styles.input}
                placeholder="Search skill..."
                value={skillInput}
                onFocus={() => setShowDropdown(true)}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    addSkill(skillInput);
                  }
                }}
              />
              </div>
            </div>

              {/* 🔽 Dropdown */}
              {showDropdown && filteredSkills.length > 0 && (
                <div style={styles.dropdown}>
                  {filteredSkills.map((s, i) => (
                    <div
                      key={i}
                      style={styles.dropdownItem}
                      onClick={() => addSkill(s)}
                    >
                      {s}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Selected Skills */}
            <div style={styles.chipContainer}>
              {form.skills.map((s, i) => (
                <span key={i} style={styles.chipRemove} onClick={() => removeSkill(s)}>
                  {s} ❌
                </span>
              ))}
            </div>

            {/* Resume Upload */}
            <div style={styles.row}>
              <label style={styles.labelLeft}>Resume:</label>
              <input type="file" accept="application/pdf" onChange={uploadResume} />
            </div>
            {form.resume && (
              <button
                style={{ marginTop: "10px", color: "red" }}
                onClick={async () => {
                  try {
                    if (!window.confirm("Delete resume?")) return;

                    await API.delete("/remove-resume");
                    setForm({ ...form, resume: "" });

                    alert("Removed ✅");
                  } catch (err) {
                    console.error(err);
                    alert("Failed ❌");
                  }
                }}
              >
                Remove Resume ❌
              </button>
            )}

            <button style={styles.saveBtn} onClick={updateProfile}>
              Save Changes
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// 🎨 STYLES
const styles = {
  container: {
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-start",
    padding: "40px 20px",
    background: "#eef2f7",
    minHeight: "100vh"
  },

  card: {
    width: "100%",
    maxWidth: "500px",
    padding: "30px",
    borderRadius: "16px",
    background: "#ffffff",
    boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
    display: "flex",
    flexDirection: "column",
    gap: "15px"
  },

  title: {
    textAlign: "center",
    fontSize: "24px",
    fontWeight: "600",
    marginBottom: "10px",
    color: "#333"
  },

  center: {
    textAlign: "center",
    marginBottom: "10px"
  },

  avatar: {
    width: 110,
    height: 110,
    borderRadius: "50%",
    objectFit: "cover",
    border: "3px solid #667eea"
  },

  label: {
    fontWeight: "600",
    fontSize: "13px",
    color: "#555",
    marginBottom: "4px"
  },
  input: {
    width: "100%",
    padding: "12px",
    borderRadius: "8px",
    border: "1px solid #ddd",
    outline: "none",
    fontSize: "14px",
    transition: "0.2s",
  },

  file: {
    marginTop: "10px"
  },

  chipContainer: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    marginTop: "8px"
  },

  chip: {
    background: "#e3e8ff",
    color: "#333",
    padding: "6px 12px",
    borderRadius: "20px",
    fontSize: "13px"
  },

  chipRemove: {
    background: "#ffe3e3",
    color: "#333",
    padding: "6px 12px",
    borderRadius: "20px",
    cursor: "pointer",
    fontSize: "13px"
  },

  dropdown: {
    position: "absolute",
    top: "48px",
    width: "100%",
    background: "#fff",
    border: "1px solid #ddd",
    borderRadius: "8px",
    maxHeight: "140px",
    overflowY: "auto",
    boxShadow: "0 5px 15px rgba(0,0,0,0.1)",
    zIndex: 10
  },

  dropdownItem: {
    padding: "10px",
    cursor: "pointer",
    fontSize: "14px"
  },

  button: {
    marginTop: "15px",
    padding: "12px",
    width: "100%",
    background: "linear-gradient(to right, #667eea, #764ba2)",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "15px",
    fontWeight: "500",
    cursor: "pointer",
    transition: "0.3s"
  },

  saveBtn: {
    marginTop: "15px",
    padding: "12px",
    width: "100%",
    background: "#28a745",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "15px",
    fontWeight: "500",
    cursor: "pointer"
  },

  link: {
    display: "inline-block",
    marginTop: "10px",
    color: "#667eea",
    fontWeight: "500",
    textDecoration: "none"
  },

  infoBox: {
    background: "#f7f9fc",
    padding: "10px",
    borderRadius: "8px"
  },
  row: {
  display: "flex",
  alignItems: "center",
  gap: "10px"
},

labelLeft: {
  minWidth: "100px",
  fontWeight: "600",
  fontSize: "14px",
  color: "#333"
},
};