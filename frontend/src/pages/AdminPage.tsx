import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import type { EventItem } from "../types";

const emptyForm = {
  eventCode: "", name: "", venue: "", category: "concert",
  dateTime: "", price: "", seatsAvailable: "",
};

// Converts an ISO date to the format a datetime-local input needs
function toInputValue(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    try {
      setEvents(await api<EventItem[]>("/events"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load events");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Only admins may see this page
  if (user?.role !== "admin") return <Navigate to="/" replace />;

  const set = (key: keyof typeof emptyForm) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  function startEdit(event: EventItem) {
    setEditingId(event._id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toInputValue(event.dateTime),
      price: String(event.price),
      seatsAvailable: "",
    });
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");

    const body: Record<string, unknown> = {
      eventCode: form.eventCode,
      name: form.name,
      venue: form.venue,
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      price: Number(form.price),
    };

    try {
      if (editingId) {
        await api(`/events/${editingId}`, { method: "PUT", body });
        setMessage("Event updated");
      } else {
        body.seatsAvailable = Number(form.seatsAvailable);
        await api("/events", { method: "POST", body });
        setMessage("Event added");
      }
      cancelEdit();
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  async function handleDelete(event: EventItem) {
    if (!window.confirm(`Delete "${event.name}"?`)) return;
    setError("");
    setMessage("");
    try {
      await api(`/events/${event._id}`, { method: "DELETE" });
      setMessage("Event deleted");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete");
    }
  }

  async function handleAddSeats(event: EventItem) {
    setError("");
    setMessage("");
    try {
      await api(`/events/${event._id}/add-seats`, {
        method: "POST",
        body: { seats: Number(seatInputs[event._id]) },
      });
      setSeatInputs((s) => ({ ...s, [event._id]: "" }));
      setMessage(`Seats added to ${event.name}`);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add seats");
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Manage events</h1>

      {message && <p className="rounded-lg bg-green-50 px-4 py-3 text-green-700">{message}</p>}
      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-red-600">{error}</p>}

      <form onSubmit={handleSubmit} className="grid gap-3 rounded-2xl bg-white p-5 shadow sm:grid-cols-2 lg:grid-cols-3">
        <h2 className="font-semibold text-slate-700 sm:col-span-2 lg:col-span-3">
          {editingId ? "Edit event" : "Add a new event"}
        </h2>
        <input className={inputClass} placeholder="Event code (unique)" value={form.eventCode} onChange={(e) => set("eventCode")(e.target.value)} required />
        <input className={inputClass} placeholder="Event name" value={form.name} onChange={(e) => set("name")(e.target.value)} required />
        <input className={inputClass} placeholder="Venue" value={form.venue} onChange={(e) => set("venue")(e.target.value)} required />
        <select className={inputClass} value={form.category} onChange={(e) => set("category")(e.target.value)}>
          <option value="concert">Concert</option>
          <option value="conference">Conference</option>
          <option value="sports">Sports</option>
          <option value="theatre">Theatre</option>
        </select>
        <input className={inputClass} type="datetime-local" value={form.dateTime} onChange={(e) => set("dateTime")(e.target.value)} required />
        <input className={inputClass} type="number" min={0} placeholder="Ticket price (₹)" value={form.price} onChange={(e) => set("price")(e.target.value)} required />
        {!editingId && (
          <input className={inputClass} type="number" min={0} step={1} placeholder="Seats available" value={form.seatsAvailable} onChange={(e) => set("seatsAvailable")(e.target.value)} required />
        )}
        <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
          <button className="rounded-lg bg-indigo-600 px-6 py-2 font-semibold text-white hover:bg-indigo-700">
            {editingId ? "Save changes" : "Add event"}
          </button>
          {editingId && (
            <button type="button" onClick={cancelEdit} className="rounded-lg border border-slate-300 px-6 py-2 font-semibold text-slate-600 hover:bg-slate-50">
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="space-y-3">
        {events.length === 0 && (
          <p className="rounded-2xl bg-white p-8 text-center text-slate-500 shadow">No upcoming events yet.</p>
        )}
        {events.map((event) => (
          <div key={event._id} className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="font-bold text-slate-800">
                {event.name} <span className="text-sm font-normal text-slate-400">({event.eventCode})</span>
              </p>
              <p className="text-sm text-slate-500">
                {event.venue} · {new Date(event.dateTime).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} · ₹{event.price} · {event.seatsAvailable} seats left
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                className="w-24 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                type="number"
                min={1}
                step={1}
                placeholder="Seats"
                value={seatInputs[event._id] ?? ""}
                onChange={(e) => setSeatInputs((s) => ({ ...s, [event._id]: e.target.value }))}
              />
              <button onClick={() => handleAddSeats(event)} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700">
                Add seats
              </button>
              <button onClick={() => startEdit(event)} className="rounded-lg bg-indigo-100 px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-200">
                Edit
              </button>
              <button onClick={() => handleDelete(event)} className="rounded-lg bg-red-100 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-200">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}