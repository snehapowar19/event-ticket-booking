import { useState, type FormEvent } from "react";
import { api } from "../api";
import type { EventItem } from "../types";

type Props = {
  event: EventItem;
  onClose: () => void;
  onBooked: (message: string) => void;
};

export default function BookModal({ event, onClose, onBooked }: Props) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api(`/events/${event._id}/book`, { method: "POST", body: { tickets } });
      onBooked(`Booked ${tickets} ticket(s) for ${event.name}!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/50 p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-xl font-bold text-slate-800">Book tickets</h2>
        <p className="text-slate-600">{event.name}</p>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

        <label className="block text-sm font-medium text-slate-700">
          Number of tickets (max {event.seatsAvailable})
          <input
            type="number"
            min={1}
            max={event.seatsAvailable}
            step={1}
            value={tickets}
            onChange={(e) => setTickets(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500"
          />
        </label>

        <p className="text-lg font-semibold text-indigo-600">
          Total: ₹{(event.price * tickets || 0).toLocaleString("en-IN")}
        </p>

        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 rounded-lg border border-slate-300 py-2 font-semibold text-slate-600 hover:bg-slate-50">
            Cancel
          </button>
          <button disabled={loading} className="flex-1 rounded-lg bg-indigo-600 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
            {loading ? "Booking..." : "Confirm"}
          </button>
        </div>
      </form>
    </div>
  );
}