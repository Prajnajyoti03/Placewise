import { useState, useEffect } from "react";
import API from "../utils/api";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode"; // ✅ ADD THIS

export default function Login() {
  const [form, setForm] = useState({ reg_no: "", password: "" });
  const navigate = useNavigate();
  

  // ✅ auto redirect if already logged in (FIXED)
  useEffect(() => {
    const token = localStorage.getItem("token");

    if (token) {
      try {
        const decoded = jwtDecode(token);

        if (decoded.role === "admin") {
          navigate("/admin");
        } else {
          navigate("/jobs");
        }
      } catch {
        localStorage.removeItem("token");
      }
    }
  }, []);

  const handleLogin = async () => {
    try {
      const res = await API.post("/login", form);

      // ✅ Save token
      localStorage.setItem("token", res.data.token);

      // ✅ Decode token
      const decoded = jwtDecode(res.data.token);

      alert("Login success ✅");

      // 🔥 ROLE BASED REDIRECT
      if (decoded.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/jobs");
      }

    } catch (err) {
      console.log("LOGIN ERROR:", err.response?.data);
      alert(err.response?.data?.message || "Login failed ❌");
    }
  };


  const demoLogin = async (type) => {
  try {
    const credentials =
      type === "admin"
        ? { reg_no: "admin123", password: "admin123" }
        : { reg_no: "student123", password: "student123" };

    const res = await API.post("/login", credentials);

    localStorage.setItem("token", res.data.token);

    const decoded = jwtDecode(res.data.token);

    if (decoded.role === "admin") {
      navigate("/admin");
    } else {
      navigate("/jobs");
    }

  } catch (err) {
    alert("Demo login failed ❌");
  }
};

  return (
    <div style={styles.container}>
      <div style={styles.box}>
        <h2>Login</h2>

        <input
          style={styles.input}
          placeholder="Registration Number"
          onChange={(e) => setForm({ ...form, reg_no: e.target.value })}
        />

        <input
          style={styles.input}
          type="password"
          placeholder="Password"
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />

        <button style={styles.button} onClick={handleLogin}>
          Login
        </button>

{/* 🔥 DEMO BUTTONS */}
<div style={{ marginTop: "10px", display: "flex", gap: "10px" }}>
  <button
    style={{ ...styles.button, background: "#2c3e50" }}
    onClick={() => demoLogin("admin")}
  >
    🔑 Demo Admin
  </button>

  <button
    style={{ ...styles.button, background: "#3498db" }}
    onClick={() => demoLogin("student")}
  >
    🎓 Demo Student
  </button>
</div>

<p style={{ fontSize: "12px", color: "gray" }}>
  Admin → admin123 / admin123 <br />
  Student → student123 / student123
</p>

        <p>
          Don't have an account?{" "}
          <span style={styles.link} onClick={() => navigate("/register")}>
            Register
          </span>
        </p>
      </div>
    </div>
  );
}

const styles = {
  container: {
    height: "90vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center"
  },

  box: {
    padding: 30,
    border: "1px solid #ccc",
    borderRadius: 10,
    display: "flex",
    flexDirection: "column",
    gap: 15,
    width: 300,
    background: "#f9f9f9"
  },

  input: {
    padding: 10,
    borderRadius: 5,
    border: "1px solid #ccc"
  },

  button: {
    padding: 10,
    background: "#333",
    color: "white",
    border: "none",
    borderRadius: 5,
    cursor: "pointer"
  },

  link: {
    color: "blue",
    cursor: "pointer",
    textDecoration: "underline"
  }
};