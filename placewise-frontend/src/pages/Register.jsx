import { useState } from "react";
import API from "../utils/api";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode"; // ✅ ADD THIS

export default function Register() {
  const [form, setForm] = useState({
    name: "",
    reg_no: "",
    email: "",
    phone: "",
    password: "",
    role: "student",
    adminCode: ""
  });

  const navigate = useNavigate();

  const handleRegister = async () => {
    if (!form.name || !form.reg_no || !form.email || !form.phone || !form.password) {
      alert("Please fill all fields ❌");
      return;
    }

    try {
      await API.post("/register", form);

      alert("Registered successfully ✅");

      navigate("/login");
    } catch (err) {
      alert(err.response?.data?.message || "Error");
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h2>Create Account</h2>

        <input
          placeholder="Name"
          style={styles.input}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <input
          placeholder="Registration Number"
          style={styles.input}
          onChange={(e) => setForm({ ...form, reg_no: e.target.value })}
        />

        <input
          placeholder="Email"
          style={styles.input}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />

        <input
          placeholder="Phone"
          style={styles.input}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
        />

        <input
          type="password"
          placeholder="Password"
          style={styles.input}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />

        {/* 🔥 Role Selection */}
        <select
          style={styles.input}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
        >
          <option value="student">Student</option>
          <option value="admin">Admin</option>
        </select>

        {/* 🔐 Admin Secret Code */}
        {form.role === "admin" && (
          <input
            type="password"
            placeholder="Enter Admin Secret Code"
            style={styles.input}
            onChange={(e) => setForm({ ...form, adminCode: e.target.value })}
          />
        )}

        <button style={styles.button} onClick={handleRegister}>
          Register
        </button>

        <p>
          Already have an account?{" "}
          <span style={styles.link} onClick={() => navigate("/login")}>
            Login
          </span>
        </p>
      </div>
    </div>
  );
}

const styles = {
  container: {
    height: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "linear-gradient(to right, #667eea, #764ba2)"
  },
  card: {
    width: "320px",
    padding: "30px",
    background: "white",
    borderRadius: "10px",
    display: "flex",
    flexDirection: "column",
    gap: "10px"
  },
  input: {
    padding: "10px",
    borderRadius: "5px",
    border: "1px solid #ccc"
  },
  button: {
    padding: "10px",
    background: "#667eea",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer"
  },
  link: {
    color: "blue",
    cursor: "pointer"
  }
};