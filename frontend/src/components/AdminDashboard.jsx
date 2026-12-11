import { Pencil, Plus, PlusCircle, Trash2 } from "lucide-react";
import { formatCurrency, formatDateTime, hasEventStarted } from "../utils/formatters";

export function AdminDashboard({
  events,
  includePast,
  onToggleIncludePast,
  onCreateClick,
  onEditClick,
  onAddSeatsClick,
  onDeleteClick,
}) {
  const totalSeats = events.reduce((acc, ev) => acc + ev.seats_available, 0);
  const soldOutCount = events.filter((ev) => ev.seats_available === 0).length;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Admin Studio</h2>
          <p className="mt-1 text-sm text-slate-500">
            Create events, update details, manage seat capacity, or remove events.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={includePast}
              onChange={(e) => onToggleIncludePast(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Include past events</span>
          </label>

          <button
            type="button"
            onClick={onCreateClick}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            <span>Create Event</span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Managed Events
          </p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{events.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Seats Available
          </p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600">{totalSeats}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Sold Out Events
          </p>
          <p className="mt-1 text-2xl font-extrabold text-rose-600">{soldOutCount}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Code</th>
                <th className="px-4 py-3.5">Event</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Date & Time</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Seats</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-slate-600">
                    {ev.event_code}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-bold text-slate-900">{ev.name}</p>
                    <p className="text-xs text-slate-500">{ev.venue}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 capitalize text-slate-700">
                    {ev.category}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">
                    {formatDateTime(ev.date_time)}
                    {hasEventStarted(ev.date_time) && (
                      <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                        PAST
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-900">
                    {formatCurrency(ev.ticket_price)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <span
                      className={`font-bold ${
                        ev.seats_available === 0 ? "text-rose-600" : "text-emerald-700"
                      }`}
                    >
                      {ev.seats_available}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onAddSeatsClick(ev)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        <span>Seats</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditClick(ev)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteClick(ev)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {events.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                    No events found. Click &ldquo;Create Event&rdquo; to add one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
