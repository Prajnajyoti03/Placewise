import { useEffect, useState } from "react";
import API from "../utils/api";
export default function Notifications() {
  const [notes, setNotes] = useState([]);

  useEffect(() => {
    fetchNotes();
  }, []);


  const fetchNotes = async () => {
    const res = await API.get("/notifications");
    setNotes(res.data);
  };

  const deleteNote = async (id) => {
    await API.delete(`/notifications/${id}`);
    fetchNotes();
  };

  const toggleImportant = async (id) => {
    await API.put(`/notifications/${id}/important`);
    fetchNotes();
  };

  return (
    <div style={{ padding: "30px", textAlign: "left" }}>
      <h2>🔔 Notifications</h2>

      {notes.length === 0 ? (
        <p>No notifications</p>
      ) : (
        notes.map((n) => (
          <div
            key={n.id}
            style={{
              background: n.is_important ? "#fff8dc" : "#fff",
              padding: "12px",
              marginTop: "10px",
              borderRadius: "8px",
              boxShadow: "0 2px 5px rgba(0,0,0,0.1)",
              borderLeft: n.is_important ? "5px solid gold" : "none"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <p style={{ margin: 0 }}>{n.message}</p>

              <div>
                {/* ⭐ Important */}
                <button onClick={() => toggleImportant(n.id)}>
                  {n.is_important ? "⭐" : "☆"}
                </button>

                {/* 🗑 Delete */}
                <button onClick={() => deleteNote(n.id)}>
                  🗑
                </button>
              </div>
            </div>

            <small style={{ color: "gray" }}>
              {new Date(n.created_at).toLocaleString()}
            </small>
          </div>
        ))
      )}
    </div>
  );
}




// import { useEffect, useState } from "react";
// import API from "../utils/api";

// export default function Notifications() {
//   const [notes, setNotes] = useState([]);

//   useEffect(() => {
//     fetchNotes();
//   }, []);

//   const fetchNotes = async () => {
//     const res = await API.get("/notifications");
//     setNotes(res.data);
//   };

//   return (
//     <div style={{ padding: "30px", textAlign: "left" }}>
//   <h2>🔔 Notifications</h2>

//   {notes.length === 0 ? (
//     <p>No notifications</p>
//   ) : (
//     notes.map((n) => (
//       <div
//         key={n.id}
//         style={{
//           background: "#fff",
//           padding: "12px",
//           marginTop: "10px",
//           borderRadius: "8px",
//           textAlign: "left",     // ✅ force left
//           boxShadow: "0 2px 5px rgba(0,0,0,0.1)"
//         }}
//       >
//         <p style={{ margin: 0 }}>{n.message}</p>
//         <small style={{ color: "gray" }}>
//           {new Date(n.created_at).toLocaleString()}
//         </small>
//       </div>
//     ))
//   )}
// </div>
//   );
// }