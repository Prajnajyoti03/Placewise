import Navbar from "./Navbar";

export default function Layout({ children }) {
  return (
    <>
      <Navbar />
      <div style={{ padding: "20px", width: "100%", boxSizing: "border-box" }}>
        {children}
      </div>
    </>
  );
}