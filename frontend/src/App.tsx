import MyBookingsPage from "./pages/MyBookingsPage";
import AdminPage from "./pages/AdminPage";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./AuthContext";
import AuthPage from "./pages/AuthPage";
import EventsPage from "./pages/EventsPage";
import ProtectedLayout from "./components/ProtectedLayout";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<EventsPage />} />
              <Route path="/admin" element={<AdminPage />} />
                <Route path="/bookings" element={<MyBookingsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}