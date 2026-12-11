import { useState } from "react";
import { PlusCircle, X } from "lucide-react";

export function AddSeatsModal({ event, onClose, onConfirm, loading }) {
  const [seats, setSeats] = useState(50);

  if (!event) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const amount = parseInt(seats, 10);
    if (amount >= 1) {
      onConfirm(event.id, amount);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-seats-modal-title"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-xs font-bold text-emerald-700">
              {event.event_code}
            </span>
            <h2 id="add-seats-modal-title" className="mt-1.5 text-lg font-extrabold text-slate-900">
              Add Seats
            </h2>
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

        <p className="mt-2 text-sm text-slate-600">
          Current seats available for <strong>{event.name}</strong>:{" "}
          <strong className="text-slate-900">{event.seats_available}</strong>
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="flex gap-2">
            {[25, 50, 100].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setSeats(preset)}
                className={`flex-1 rounded-xl border py-2 text-xs font-bold transition ${
                  Number(seats) === preset
                    ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                +{preset}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="seats-amount" className="mb-1 block text-xs font-bold text-slate-700">
              Seats to Add
            </label>
            <input
              id="seats-amount"
              type="number"
              min={1}
              step={1}
              required
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || Number(seats) < 1}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              <PlusCircle className="h-4 w-4" />
              <span>{loading ? "Adding..." : "Add Seats"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
