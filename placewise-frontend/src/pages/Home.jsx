import { useNavigate } from "react-router-dom";

export default function Home() {
  const navigate = useNavigate();

  return (
    <div style={styles.container}>

      {/* 🔝 Navbar */}
      <div style={styles.navbar}>
        <h2 style={styles.logo}>PlaceWise</h2>

        <div>
          <button
            style={styles.btn}
            onClick={() => navigate("/login")}
          >
            Login
          </button>

          <button
            style={styles.btnPrimary}
            onClick={() => navigate("/register")}
          >
            Register
          </button>
        </div>
      </div>

      {/* 🎯 Hero Section */}
      <div style={styles.hero}>
        <h1>Smart Campus Placement System</h1>

        <p style={styles.subtitle}>
          Find jobs based on your skills, track applications,
          and improve your career readiness with PlaceWise.
        </p>

        <button
          style={styles.startBtn}
          onClick={() => navigate("/login")}
        >
          Get Started
        </button>
      </div>

    </div>
  );
}

const styles = {
  container: {
    fontFamily: "Arial",
    height: "100vh",
    background: "linear-gradient(to right, #667eea, #764ba2)",
    color: "white"
  },

  navbar: {
    display: "flex",
    justifyContent: "space-between",
    padding: "20px 40px",
    alignItems: "center"
  },

  logo: {
    fontSize: "24px",
    fontWeight: "bold"
  },

  btn: {
    marginRight: "10px",
    padding: "8px 16px",
    border: "none",
    cursor: "pointer",
    borderRadius: "5px"
  },

  btnPrimary: {
    padding: "8px 16px",
    background: "black",
    color: "white",
    border: "none",
    cursor: "pointer",
    borderRadius: "5px"
  },

  hero: {
    textAlign: "center",
    marginTop: "100px"
  },

  subtitle: {
    maxWidth: "600px",
    margin: "20px auto",
    fontSize: "18px"
  },

  startBtn: {
    padding: "12px 25px",
    fontSize: "16px",
    background: "white",
    color: "#333",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer"
  }
};