import { Calendar, MapPin, Tag, Ticket, Users, X } from "lucide-react";
import {
  formatCurrency,
  formatDateTime,
  getCategoryStyle,
  hasEventStarted,
} from "../utils/formatters";

export function EventDetailsModal({ event, onClose, onBook }) {
  if (!event) return null;

  const soldOut = event.seats_available <= 0;
  const started = hasEventStarted(event.date_time);
  const bookDisabled = soldOut || started;

  let statusLabel = "Available";
  let statusClass = "bg-emerald-100 text-emerald-700";
  if (started) {
    statusLabel = "Past / Started";
    statusClass = "bg-slate-100 text-slate-600";
  } else if (soldOut) {
    statusLabel = "Sold Out";
    statusClass = "bg-rose-100 text-rose-700";
  } else if (event.seats_available <= 10) {
    statusLabel = `Only ${event.seats_available} left`;
    statusClass = "bg-amber-100 text-amber-800";
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-details-modal-title"
    >
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold capitalize ${getCategoryStyle(
                event.category
              )}`}
            >
              {event.category}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-600">
              {event.event_code}
            </span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${statusClass}`}>
              {statusLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h2
          id="event-details-modal-title"
          className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900"
        >
          {event.name}
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          {event.description || "No additional description provided for this event."}
        </p>

        <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-600" />
            <span className="font-semibold">{formatDateTime(event.date_time)}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-600" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Tag className="h-4 w-4 shrink-0 text-indigo-600" />
            <span className="capitalize">{event.category}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Users className="h-4 w-4 shrink-0 text-indigo-600" />
            <span>
              <strong className="text-slate-900">{event.seats_available}</strong> seats available
            </span>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Ticket Price
            </span>
            <span className="text-2xl font-extrabold text-slate-900">
              {formatCurrency(event.ticket_price)}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="button"
              disabled={bookDisabled}
              onClick={() => {
                onClose();
                onBook(event);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              <Ticket className="h-4 w-4" />
              <span>{started ? "Event Started" : soldOut ? "Sold Out" : "Book Tickets"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
