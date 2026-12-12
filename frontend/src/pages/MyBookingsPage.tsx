import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import type { Booking } from "../types";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    try {
      setBookings(await api<Booking[]>("/bookings/me"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load bookings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCancel(booking: Booking) {
    if (!window.confirm("Cancel this booking?")) return;
    setError("");
    setMessage("");
    try {
      await api(`/bookings/${booking._id}/cancel`, { method: "POST" });
      setMessage("Booking cancelled. Your tickets were returned.");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel");
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">My bookings</h1>

      {message && <p className="rounded-lg bg-green-50 px-4 py-3 text-green-700">{message}</p>}
      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-red-600">{error}</p>}
      {loading && <p className="text-slate-500">Loading bookings...</p>}
      {!loading && !error && bookings.length === 0 && (
        <p className="rounded-2xl bg-white p-8 text-center text-slate-500 shadow">
          You have no bookings yet.
        </p>
      )}

      <div className="space-y-3">
        {bookings.map((booking) => {
          // Only confirmed bookings for events that have not started can be cancelled
          const canCancel =
            booking.status === "confirmed" &&
            booking.event !== null &&
            new Date(booking.event.dateTime) > new Date();

          return (
            <div
              key={booking._id}
              className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-bold text-slate-800">
                    {booking.event?.name ?? "Event no longer available"}
                  </h2>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                      booking.status === "confirmed"
                        ? "bg-green-100 text-green-700"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {booking.status}
                  </span>
                </div>
                {booking.event && (
                  <p className="text-sm text-slate-500">
                    📍 {booking.event.venue} · 🗓️ {formatDate(booking.event.dateTime)}
                  </p>
                )}
                <p className="text-sm text-slate-500">
                  {booking.tickets} ticket(s) · Total ₹{booking.totalPrice.toLocaleString("en-IN")} · Booked on {formatDate(booking.bookedAt)}
                </p>
              </div>

              {canCancel && (
                <button
                  onClick={() => handleCancel(booking)}
                  className="rounded-lg bg-red-100 px-4 py-2 font-semibold text-red-700 transition hover:bg-red-200"
                >
                  Cancel
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}