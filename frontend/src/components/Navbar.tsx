import { useAuth } from "../AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow">
      <div className="mx-auto flex max-w-6xl items-center justify-between p-4">
        <span className="text-xl font-bold">🎟️ Event Booking</span>
        <div className="flex items-center gap-3 text-sm">
          <span className="rounded-full bg-white/20 px-3 py-1 capitalize">
            {user?.role}
          </span>
          <button
            onClick={logout}
            className="rounded-lg bg-white px-3 py-1.5 font-semibold text-indigo-700 hover:bg-indigo-50"
          >
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}