import { useState } from "react";
import { Minus, Plus, Ticket, X } from "lucide-react";
import { formatCurrency, formatDateTime } from "../utils/formatters";

export function BookingModal({ event, onClose, onConfirm, loading }) {
  const [tickets, setTickets] = useState(1);

  if (!event) return null;

  const maxSeats = Math.max(1, event.seats_available);
  const totalPrice = Number(event.ticket_price) * Number(tickets || 0);

  const handleCountChange = (val) => {
    const parsed = parseInt(val, 10);
    if (Number.isNaN(parsed)) {
      setTickets(1);
      return;
    }
    setTickets(Math.min(maxSeats, Math.max(1, parsed)));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(event.id, tickets);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700">
              {event.event_code}
            </span>
            <h2 id="booking-modal-title" className="mt-1.5 text-xl font-extrabold text-slate-900">
              Book Tickets
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="font-bold text-slate-900">{event.name}</p>
          <p className="mt-1 text-xs text-slate-600">{formatDateTime(event.date_time)}</p>
          <p className="text-xs text-slate-600">{event.venue}</p>
          <div className="mt-3 flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-500">Unit Price: {formatCurrency(event.ticket_price)}</span>
            <span className="text-emerald-700">{event.seats_available} seats available</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="ticket-quantity"
              className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600"
            >
              Number of Tickets
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease tickets"
                onClick={() => handleCountChange(tickets - 1)}
                disabled={tickets <= 1}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="ticket-quantity"
                type="number"
                min={1}
                max={event.seats_available}
                step={1}
                value={tickets}
                onChange={(e) => handleCountChange(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 text-center text-lg font-extrabold text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                aria-label="Increase tickets"
                onClick={() => handleCountChange(tickets + 1)}
                disabled={tickets >= event.seats_available}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-indigo-50 px-4 py-3.5">
            <span className="text-sm font-semibold text-indigo-900">Total Amount</span>
            <span className="text-2xl font-extrabold text-indigo-700">
              {formatCurrency(totalPrice)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || event.seats_available < 1}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Ticket className="h-4 w-4" />
              <span>{loading ? "Booking..." : "Confirm Booking"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
