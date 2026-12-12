import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "../api";
import type { EventItem } from "../types";
import BookModal from "../components/BookModal";

const emptyFilters = {
  name: "", venue: "", category: "", from: "", to: "", minPrice: "", maxPrice: "",
};

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<EventItem | null>(null);

  // With filters we use the search endpoint, without them the upcoming list
  const load = useCallback(async (f = emptyFilters) => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams();
    Object.entries(f).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    try {
      const path = params.toString() ? `/events/search?${params}` : "/events";
      setEvents(await api<EventItem[]>(path));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load events");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    load(filters);
  }

  function handleClear() {
    setFilters(emptyFilters);
    load(emptyFilters);
  }

  function handleBooked(text: string) {
    setSelected(null);
    setMessage(text);
    load(filters);
  }

  const set = (key: keyof typeof emptyFilters) => (value: string) =>
    setFilters((f) => ({ ...f, [key]: value }));

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Upcoming events</h1>

      <form onSubmit={handleSearch} className="grid gap-3 rounded-2xl bg-white p-4 shadow sm:grid-cols-2 lg:grid-cols-4">
        <input className={inputClass} placeholder="Event name" value={filters.name} onChange={(e) => set("name")(e.target.value)} />
        <input className={inputClass} placeholder="Venue" value={filters.venue} onChange={(e) => set("venue")(e.target.value)} />
        <select className={inputClass} value={filters.category} onChange={(e) => set("category")(e.target.value)}>
          <option value="">All categories</option>
          <option value="concert">Concert</option>
          <option value="conference">Conference</option>
          <option value="sports">Sports</option>
          <option value="theatre">Theatre</option>
        </select>
        <div className="flex gap-2">
          <input className={inputClass} type="number" min={0} placeholder="Min ₹" value={filters.minPrice} onChange={(e) => set("minPrice")(e.target.value)} />
          <input className={inputClass} type="number" min={0} placeholder="Max ₹" value={filters.maxPrice} onChange={(e) => set("maxPrice")(e.target.value)} />
        </div>
        <label className="text-xs text-slate-500">
          From date
          <input className={inputClass} type="date" value={filters.from} onChange={(e) => set("from")(e.target.value)} />
        </label>
        <label className="text-xs text-slate-500">
          To date
          <input className={inputClass} type="date" value={filters.to} onChange={(e) => set("to")(e.target.value)} />
        </label>
        <div className="flex items-end gap-2 sm:col-span-2">
          <button className="flex-1 rounded-lg bg-indigo-600 py-2 font-semibold text-white hover:bg-indigo-700">Search</button>
          <button type="button" onClick={handleClear} className="flex-1 rounded-lg border border-slate-300 py-2 font-semibold text-slate-600 hover:bg-slate-50">Clear</button>
        </div>
      </form>

      {message && <p className="rounded-lg bg-green-50 px-4 py-3 text-green-700">{message}</p>}
      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-red-600">{error}</p>}
      {loading && <p className="text-slate-500">Loading events...</p>}
      {!loading && !error && events.length === 0 && (
        <p className="rounded-2xl bg-white p-8 text-center text-slate-500 shadow">No events found.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => {
          const soldOut = event.seatsAvailable === 0;
          const started = new Date(event.dateTime) <= new Date();
          const disabled = soldOut || started;

          return (
            <div key={event._id} className="flex flex-col rounded-2xl bg-white p-5 shadow transition hover:shadow-lg">
              <span className="w-fit rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold capitalize text-indigo-700">
                {event.category}
              </span>
              <h2 className="mt-3 text-lg font-bold text-slate-800">{event.name}</h2>
              <p className="text-sm text-slate-500">📍 {event.venue}</p>
              <p className="text-sm text-slate-500">🗓️ {new Date(event.dateTime).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xl font-bold text-indigo-600">₹{event.price.toLocaleString("en-IN")}</span>
                <span className="text-sm text-slate-500">{event.seatsAvailable} seats left</span>
              </div>
              <button
                disabled={disabled}
                onClick={() => setSelected(event)}
                className="mt-4 rounded-lg bg-indigo-600 py-2 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {soldOut ? "Sold out" : started ? "Already started" : "Book"}
              </button>
            </div>
          );
        })}
      </div>

      {selected && (
        <BookModal event={selected} onClose={() => setSelected(null)} onBooked={handleBooked} />
      )}
    </div>
  );
}