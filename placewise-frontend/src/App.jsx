import { HashRouter, Routes, Route } from "react-router-dom";
// import Layout from "./components/Layout";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Jobs from "./pages/Jobs";
import Applications from "./pages/Applications";
import Profile from "./pages/Profile";
import AdminDashboard from "./pages/AdminDashboard";
import StudentLayout from "./components/StudentLayout";
import AdminLayout from "./components/AdminLayout";
import Notifications from "./pages/Notifications";
import { useEffect } from "react";

function App() {
  return (
    <HashRouter>
      <Routes>

        {/* Public */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Student Pages */}
        <Route
          path="/jobs"
          element={
            <StudentLayout>
              <Jobs />
            </StudentLayout>
          }
        />

        <Route
          path="/applications"
          element={
            <StudentLayout>
              <Applications />
            </StudentLayout>
          }
        />

        <Route
          path="/profile"
          element={
            <StudentLayout>
              <Profile />
            </StudentLayout>
          }
        />

        <Route path="/notifications" 
        element={
         <StudentLayout>
              <Notifications />
            </StudentLayout>
        } />

        {/* Admin Pages */}
        <Route
          path="/admin"
          element={
            <AdminLayout>
              <AdminDashboard />
            </AdminLayout>
          }
        />

      </Routes>
    </HashRouter>
  );
}
export default App;




// import { BrowserRouter, Routes, Route } from "react-router-dom";
// // import Layout from "./components/Layout";

// import Home from "./pages/Home";
// import Login from "./pages/Login";
// import Register from "./pages/Register";
// import Jobs from "./pages/Jobs";
// import Applications from "./pages/Applications";
// import Profile from "./pages/Profile";
// import AdminDashboard from "./pages/AdminDashboard";
// import StudentLayout from "./components/StudentLayout";
// import AdminLayout from "./components/AdminLayout";
// import Notifications from "./pages/Notifications";


// function App() {
//   return (
//     <BrowserRouter>
//       <Routes>

//         {/* Public */}
//         <Route path="/" element={<Home />} />
//         <Route path="/login" element={<Login />} />
//         <Route path="/register" element={<Register />} />

//         {/* Student Pages */}
//         <Route
//           path="/jobs"
//           element={
//             <StudentLayout>
//               <Jobs />
//             </StudentLayout>
//           }
//         />

//         <Route
//           path="/applications"
//           element={
//             <StudentLayout>
//               <Applications />
//             </StudentLayout>
//           }
//         />

//         <Route
//           path="/profile"
//           element={
//             <StudentLayout>
//               <Profile />
//             </StudentLayout>
//           }
//         />

//         <Route path="/notifications" 
//         element={
//          <StudentLayout>
//               <Notifications />
//             </StudentLayout>
//         } />

//         {/* Admin Pages */}
//         <Route
//           path="/admin"
//           element={
//             <AdminLayout>
//               <AdminDashboard />
//             </AdminLayout>
//           }
//         />

//       </Routes>
//     </BrowserRouter>
//   );
// }
// export default App;