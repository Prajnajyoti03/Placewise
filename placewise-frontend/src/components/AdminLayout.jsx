import Navbar from "./Navbar";

export default function AdminLayout({ children }) {
  return (
    <div>
      <Navbar />
      <div style={{ padding: "20px", width: "100%" }}>
        {children}
      </div>
    </div>
  );
}