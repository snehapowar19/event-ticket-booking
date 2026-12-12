import { NavLink } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      isActive ? "bg-white/25" : "hover:bg-white/15"
    }`;

  return (
    <header className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 p-4">
        <span className="text-xl font-bold">🎟️ Event Booking</span>
        <nav className="flex flex-wrap items-center gap-1">
          <NavLink to="/" end className={linkClass}>Events</NavLink>
          <NavLink to="/bookings" className={linkClass}>My Bookings</NavLink>
          {user?.role === "admin" && (
            <NavLink to="/admin" className={linkClass}>Admin</NavLink>
          )}
          <span className="mx-2 rounded-full bg-white/20 px-3 py-1 text-xs capitalize">
            {user?.role}
          </span>
          <button
            onClick={logout}
            className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
          >
            Log out
          </button>
        </nav>
      </div>
    </header>
  );
}