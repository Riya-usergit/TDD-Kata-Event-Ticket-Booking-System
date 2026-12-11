import { useEffect, useState } from "react";
import { Sparkles, X } from "lucide-react";
import { toDatetimeLocalValue } from "../utils/formatters";

const PRESET_CATEGORIES = [
  "concert",
  "conference",
  "sports",
  "theatre",
  "workshop",
  "festival",
  "comedy",
];

const EMPTY_FORM = {
  event_code: "",
  name: "",
  venue: "",
  category: "concert",
  customCategory: "",
  date_time: "",
  ticket_price: "50",
  seats_available: "100",
  description: "",
};

export function AdminEventModal({
  isOpen,
  initialEvent,
  onClose,
  onSave,
  onGenerateCode,
  loading,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [generatingCode, setGeneratingCode] = useState(false);

  useEffect(() => {
    if (initialEvent) {
      const catLower = String(initialEvent.category || "concert").trim().toLowerCase();
      const isPreset = PRESET_CATEGORIES.includes(catLower);
      setForm({
        event_code: initialEvent.event_code || "",
        name: initialEvent.name || "",
        venue: initialEvent.venue || "",
        category: isPreset ? catLower : "custom",
        customCategory: isPreset ? "" : initialEvent.category || "",
        date_time: toDatetimeLocalValue(initialEvent.date_time),
        ticket_price: String(initialEvent.ticket_price ?? "0"),
        seats_available: String(initialEvent.seats_available ?? "0"),
        description: initialEvent.description || "",
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [initialEvent, isOpen]);

  if (!isOpen) return null;

  const isEditing = Boolean(initialEvent);
  const resolvedCategory =
    form.category === "custom" ? form.customCategory.trim() : form.category.trim();

  const handleGenerateCodeClick = async () => {
    setGeneratingCode(true);
    try {
      if (onGenerateCode) {
        const code = await onGenerateCode(resolvedCategory || "concert");
        if (code) {
          setForm((prev) => ({ ...prev, event_code: code }));
          return;
        }
      }
      const prefix =
        (resolvedCategory || "EVT").replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase() || "EVT";
      const suffix = Math.random().toString(16).slice(2, 6).toUpperCase();
      setForm((prev) => ({ ...prev, event_code: `EVT-${prefix}-${suffix}` }));
    } finally {
      setGeneratingCode(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const isoDate = new Date(form.date_time).toISOString();
    onSave(
      {
        event_code: form.event_code.trim() || undefined,
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: resolvedCategory,
        date_time: isoDate,
        ticket_price: parseFloat(form.ticket_price),
        seats_available: parseInt(form.seats_available, 10),
        description: form.description.trim(),
      },
      initialEvent?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-event-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 id="admin-event-modal-title" className="text-xl font-extrabold text-slate-900">
            {isEditing ? "Update Event" : "Create New Event"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="ev-code" className="block text-xs font-bold text-slate-700">
                  Event Code
                </label>
                <button
                  type="button"
                  onClick={handleGenerateCodeClick}
                  disabled={generatingCode}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>{generatingCode ? "Generating..." : "Generate"}</span>
                </button>
              </div>
              <input
                id="ev-code"
                type="text"
                required={isEditing}
                value={form.event_code}
                onChange={(e) => setForm({ ...form, event_code: e.target.value })}
                placeholder="Auto-generated if left blank"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label htmlFor="ev-category" className="mb-1 block text-xs font-bold text-slate-700">
                Category
              </label>
              <select
                id="ev-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm capitalize outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              >
                {PRESET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="custom">Custom category...</option>
              </select>
            </div>
          </div>

          {form.category === "custom" && (
            <div>
              <label htmlFor="ev-custom-cat" className="mb-1 block text-xs font-bold text-slate-700">
                Custom Category Name
              </label>
              <input
                id="ev-custom-cat"
                type="text"
                required
                value={form.customCategory}
                onChange={(e) => setForm({ ...form, customCategory: e.target.value })}
                placeholder="e.g. esports, exhibition, charity"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          )}

          <div>
            <label htmlFor="ev-name" className="mb-1 block text-xs font-bold text-slate-700">
              Event Name
            </label>
            <input
              id="ev-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Summer Indie Music Festival"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label htmlFor="ev-venue" className="mb-1 block text-xs font-bold text-slate-700">
              Venue
            </label>
            <input
              id="ev-venue"
              type="text"
              required
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              placeholder="Grand Civic Arena"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label htmlFor="ev-price" className="mb-1 block text-xs font-bold text-slate-700">
                Ticket Price ($)
              </label>
              <input
                id="ev-price"
                type="number"
                required
                min="0"
                step="0.01"
                value={form.ticket_price}
                onChange={(e) => setForm({ ...form, ticket_price: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="sm:col-span-1">
              <label htmlFor="ev-seats" className="mb-1 block text-xs font-bold text-slate-700">
                Seats Available
              </label>
              <input
                id="ev-seats"
                type="number"
                required
                min="0"
                step="1"
                value={form.seats_available}
                onChange={(e) => setForm({ ...form, seats_available: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="sm:col-span-1">
              <label htmlFor="ev-date" className="mb-1 block text-xs font-bold text-slate-700">
                Date & Time
              </label>
              <input
                id="ev-date"
                type="datetime-local"
                required
                value={form.date_time}
                onChange={(e) => setForm({ ...form, date_time: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ev-desc" className="mb-1 block text-xs font-bold text-slate-700">
              Description
            </label>
            <textarea
              id="ev-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Brief overview of the event..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !resolvedCategory}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {loading ? "Saving..." : isEditing ? "Save Changes" : "Create Event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
