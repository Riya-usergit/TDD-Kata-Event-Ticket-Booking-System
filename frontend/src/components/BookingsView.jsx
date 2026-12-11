import { Calendar, CheckCircle2, Eye, MapPin, Ticket, XCircle } from "lucide-react";
import { formatCurrency, formatDateTime, hasEventStarted } from "../utils/formatters";

export function BookingsView({ bookings, onCancelBooking, onViewDetails, cancellingId }) {
  const confirmedCount = bookings.filter((b) => b.status === "confirmed").length;
  const activeTickets = bookings
    .filter((b) => b.status === "confirmed")
    .reduce((sum, b) => sum + b.tickets, 0);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">My Bookings</h2>
          <p className="mt-1 text-sm text-slate-500">
            Track your reserved tickets and cancel eligible bookings before the event starts.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Confirmed Bookings
            </span>
            <span className="text-lg font-extrabold text-emerald-600">{confirmedCount}</span>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Active Tickets
            </span>
            <span className="text-lg font-extrabold text-indigo-600">{activeTickets}</span>
          </div>
        </div>
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-base font-bold text-slate-900">No bookings yet</h3>
          <p className="mt-1 text-sm text-slate-500">
            Explore upcoming events and reserve your first tickets!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventStarted = hasEventStarted(booking.event?.date_time);
            const isConfirmed = booking.status === "confirmed";
            const canCancel = isConfirmed && !eventStarted;

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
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
                    <span className="text-xs text-slate-400">Booking #{booking.id}</span>
                  </div>

                  <h3 className="text-lg font-extrabold text-slate-900">
                    {booking.event?.name}
                  </h3>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-indigo-500" />
                      {formatDateTime(booking.event?.date_time)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-indigo-500" />
                      {booking.event?.venue}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400">
                    Booked on {formatDateTime(booking.booked_at)}
                    {booking.cancelled_at
                      ? ` • Cancelled on ${formatDateTime(booking.cancelled_at)}`
                      : ""}
                  </p>
                </div>

                <div className="flex flex-row items-center justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs font-semibold text-slate-500">
                      {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
                    </p>
                    <p className="text-xl font-extrabold text-slate-900">
                      {formatCurrency(booking.total_price)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {onViewDetails && (
                      <button
                        type="button"
                        onClick={() => onViewDetails(booking)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-indigo-600"
                      >
                        <Eye className="h-4 w-4" />
                        <span>Details</span>
                      </button>
                    )}

                    {canCancel ? (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => onCancelBooking(booking.id)}
                        className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                      >
                        {cancellingId === booking.id ? "Cancelling..." : "Cancel Booking"}
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-slate-400">
                        {!isConfirmed ? "Cancelled" : "Event already started"}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
