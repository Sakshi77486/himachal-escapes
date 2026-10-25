
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { LanguageProvider } from "./LanguageContext";
import AdminDashboard from "./pages/admin/AdminDashboard";
import Home from "./pages/homepage/Home";
import OwnerRegistration from "./pages/Owner/OwnerRegistration";
import AdminLogin from "./pages/admin/AdminLogin";
import StaysPage from "./pages/Stays/StaysPages";
import OwnerLogin from "./pages/Owner/OwnerLogin";
import OwnerDashboard from "./pages/Owner/OwnerDashboard";
import ProtectedAdminRoute from "./pages/admin/ProtectedAdminRoute";
import CustomerManagement from "./pages/admin/CustomerManagement";
import "./App.css";

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Routes>

          {/* Public Website */}
          <Route path="/" element={<Home />} />
          <Route path="/home" element={<Home />} />

          {/* Stays Booking Website */}
          <Route path="/stays" element={<StaysPage />} />

          {/* Owner Portal */}
          <Route
            path="/owner/register"
            element={<OwnerRegistration />}
          />
          <Route path="/owner/login" element={<OwnerLogin />} />
          <Route path="/owner/dashboard" element={<OwnerDashboard />} />

          {/* Admin Portal */}
          <Route
            path="/admin/login"
            element={<AdminLogin />}
          />
     
          <Route element={<ProtectedAdminRoute />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/customers" element={<CustomerManagement />} />
          </Route>

          

          {/* Unknown URLs */}
          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />

        </Routes>
      </BrowserRouter>
    </LanguageProvider>
  );
}
