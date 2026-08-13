import Navbar from "./Navbar";

export default function StudentLayout({ children }) {
  return (
    <div>
      <Navbar />
      <div style={{ padding: "20px", width: "100%" }}>
        {children}
      </div>
    </div>
  );
}