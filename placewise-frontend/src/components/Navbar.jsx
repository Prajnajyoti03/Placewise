import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";

export default function Navbar() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  let role = null;

  if (token) {
    try {
      const decoded = jwtDecode(token);
      role = decoded.role;
    } catch {
      localStorage.removeItem("token");
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <div style={styles.nav}>
      <h2 style={styles.logo} onClick={() => navigate("/")}>
        PlaceWise
      </h2>

      <div style={styles.right}>
        {!token && (
          <>
            <button onClick={() => navigate("/login")} style={styles.btn}>
              Login
            </button>
            <button onClick={() => navigate("/register")} style={styles.primary}>
              Register
            </button>
          </>
        )}

        {token && role === "student" && (
          <>
            <button onClick={() => navigate("/jobs")} style={styles.btn}>
              Jobs
            </button>
            <button onClick={() => navigate("/applications")} style={styles.btn}>
              Applications
            </button>
            <button onClick={() => navigate("/profile")} style={styles.btn}>
              Profile
            </button>
            <button onClick={() => navigate("/notifications")}>
              🔔 Notifications
            </button>
            <button onClick={handleLogout} style={styles.logout}>
              Logout
            </button>
          </>
        )}

        {token && role === "admin" && (
          <>
            <button onClick={handleLogout} style={styles.logout}>
              Logout
            </button>
          </>
        )}
      </div>
    </div>
  );
}

const styles = {
  nav: {
  width: "100%",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  padding: "15px 30px",
  background: "#1a1a2e",   // darker blue instead of black
  color: "white",
  boxSizing: "border-box"
},
logo: {
  cursor: "pointer",
  color: "#00d4ff",        // 🔥 highlight color
  fontWeight: "bold"
},
  right: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap"
  },
  btn: {
    padding: "8px 12px",
    borderRadius: "5px",
    border: "none",
    cursor: "pointer"
  },
  primary: {
    background: "#4CAF50",
    color: "white",
    padding: "8px 12px",
    border: "none",
    borderRadius: "5px"
  },
  logout: {
    background: "red",
    color: "white",
    padding: "8px 12px",
    border: "none",
    borderRadius: "5px"
  }
};