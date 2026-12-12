import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import AuthPage from "./pages/AuthPage";

// Temporary home page. We replace it with the events page next.
function Home() {
  const { user, logout } = useAuth();
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-indigo-600">Event Booking</h1>
      <p className="mt-2 text-slate-600">You are logged in as {user.role}.</p>
      <button
        onClick={logout}
        className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-white"
      >
        Log out
      </button>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}