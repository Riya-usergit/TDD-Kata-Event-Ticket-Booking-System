import { Calendar, Eye, MapPin, Pencil, PlusCircle, Ticket, Trash2, Users } from "lucide-react";
import {
  formatCurrency,
  formatDateTime,
  getCategoryStyle,
  hasEventStarted,
} from "../utils/formatters";

export function EventCard({ event, isAdmin, onBook, onViewDetails, onEdit, onDelete, onAddSeats }) {
  const soldOut = event.seats_available <= 0;
  const started = hasEventStarted(event.date_time);
  const bookDisabled = soldOut || started;
  const lowSeats = !soldOut && !started && event.seats_available <= 10;

  let bookLabel = "Book Tickets";
  if (started) bookLabel = "Event Started";
  else if (soldOut) bookLabel = "Sold Out";

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold capitalize ${getCategoryStyle(
                event.category
              )}`}
            >
              {event.category}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
              {event.event_code}
            </span>
          </div>

          {started ? (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              Past / Started
            </span>
          ) : soldOut ? (
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
              Sold Out
            </span>
          ) : lowSeats ? (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
              Only {event.seats_available} left
            </span>
          ) : (
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
              Available
            </span>
          )}
        </div>

        <h3 className="text-lg font-extrabold tracking-tight text-slate-900 group-hover:text-indigo-600">
          {event.name}
        </h3>

        {event.description && (
          <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{event.description}</p>
        )}

        <div className="mt-4 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-500" />
            <span className="font-medium text-slate-700">{formatDateTime(event.date_time)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-500" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-indigo-500" />
            <span>
              <strong className="text-slate-900">{event.seats_available}</strong> seats available
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Ticket Price
            </span>
            <span className="text-xl font-extrabold text-slate-900">
              {formatCurrency(event.ticket_price)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onViewDetails && (
              <button
                type="button"
                onClick={() => onViewDetails(event)}
                aria-label={`View details for ${event.name}`}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-indigo-600"
              >
                <Eye className="h-4 w-4" />
                <span>Details</span>
              </button>
            )}
            <button
              type="button"
              disabled={bookDisabled}
              onClick={() => onBook(event)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
            >
              <Ticket className="h-4 w-4" />
              <span>{bookLabel}</span>
            </button>
          </div>
        </div>

        {isAdmin && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => onAddSeats(event)}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Add Seats</span>
            </button>
            <button
              type="button"
              onClick={() => onEdit(event)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(event)}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
