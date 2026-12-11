import { Calendar, CheckCircle2, MapPin, Receipt, X, XCircle } from "lucide-react";
import { formatCurrency, formatDateTime, hasEventStarted } from "../utils/formatters";

export function BookingDetailsModal({ booking, onClose, onCancelBooking, cancelling }) {
  if (!booking) return null;

  const isConfirmed = booking.status === "confirmed";
  const canCancel = isConfirmed && !hasEventStarted(booking.event?.date_time);
  const unitPrice =
    booking.tickets > 0 ? Number(booking.total_price) / Number(booking.tickets) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-details-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400">Booking #{booking.id}</p>
              <h2 id="booking-details-modal-title" className="text-lg font-extrabold text-slate-900">
                Booking Receipt
              </h2>
            </div>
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

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-600">
            {booking.event?.event_code}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
              isConfirmed
                ? "bg-emerald-100 text-emerald-700"
                : "bg-rose-100 text-rose-700"
            }`}
          >
            {isConfirmed ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <XCircle className="h-3.5 w-3.5" />
            )}
            <span>{booking.status}</span>
          </span>
          {booking.event?.category && (
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-indigo-700">
              {booking.event.category}
            </span>
          )}
        </div>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <h3 className="text-base font-extrabold text-slate-900">{booking.event?.name}</h3>
          <div className="mt-2.5 space-y-1.5 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-indigo-500" />
              <span>{formatDateTime(booking.event?.date_time)}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-indigo-500" />
              <span>{booking.event?.venue}</span>
            </div>
          </div>
        </div>

        <dl className="mt-4 space-y-2.5 text-sm">
          <div className="flex justify-between text-slate-600">
            <dt>Booked At</dt>
            <dd className="font-semibold text-slate-900">{formatDateTime(booking.booked_at)}</dd>
          </div>
          {booking.cancelled_at && (
            <div className="flex justify-between text-rose-600">
              <dt>Cancelled At</dt>
              <dd className="font-semibold">{formatDateTime(booking.cancelled_at)}</dd>
            </div>
          )}
          <div className="flex justify-between text-slate-600">
            <dt>Tickets</dt>
            <dd className="font-semibold text-slate-900">{booking.tickets}</dd>
          </div>
          <div className="flex justify-between text-slate-600">
            <dt>Price per Ticket (at booking)</dt>
            <dd className="font-semibold text-slate-900">{formatCurrency(unitPrice)}</dd>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-slate-900">
            <dt>Total Paid</dt>
            <dd className="text-indigo-700">{formatCurrency(booking.total_price)}</dd>
          </div>
        </dl>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
          {canCancel && (
            <button
              type="button"
              disabled={cancelling}
              onClick={() => onCancelBooking(booking.id)}
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
            >
              {cancelling ? "Cancelling..." : "Cancel Booking"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
