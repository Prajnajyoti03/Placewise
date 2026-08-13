// components/Header.js
import { useNavigate } from "react-router-dom";

export default function Header() {
  const navigate = useNavigate();

  return (
    <div style={styles.header}>
      <h2 style={styles.logo} onClick={() => navigate("/")}>
        PlaceWise
      </h2>
    </div>
  );
}

const styles = {
  header: {
    width: "100%",          // ✅ full width
    display: "flex",
    justifyContent: "flex-start",
    padding: "15px 30px",
    background: "#111",
    color: "white",
    boxSizing: "border-box"
  },
  logo: {
    cursor: "pointer"
  }
};