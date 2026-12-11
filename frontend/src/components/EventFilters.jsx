import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";

const DEFAULT_CATEGORIES = ["concert", "conference", "sports", "theatre", "workshop", "festival", "comedy"];

export function EventFilters({ filters, categories = [], onChange, onSearch, onReset, loading }) {
  const mergedCategories = Array.from(
    new Set([
      ...DEFAULT_CATEGORIES,
      ...categories.map((c) => String(c || "").trim().toLowerCase()).filter(Boolean),
    ])
  );
  const updateField = (field, value) => {
    onChange({ ...filters, [field]: value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="glass-panel rounded-2xl p-4 sm:p-5"
      aria-label="Search and filter events"
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
          <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
          <span>Search & Filter Upcoming Events</span>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-indigo-600"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label htmlFor="filter-name" className="mb-1 block text-xs font-semibold text-slate-600">
            Event Name
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              id="filter-name"
              type="text"
              value={filters.name}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="Search by event name..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-venue" className="mb-1 block text-xs font-semibold text-slate-600">
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            value={filters.venue}
            onChange={(e) => updateField("venue", e.target.value)}
            placeholder="e.g. Arena"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div>
          <label htmlFor="filter-category" className="mb-1 block text-xs font-semibold text-slate-600">
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => updateField("category", e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm capitalize outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All Categories</option>
            {mergedCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-start-date" className="mb-1 block text-xs font-semibold text-slate-600">
            From Date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.start_date}
            onChange={(e) => updateField("start_date", e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div>
          <label htmlFor="filter-end-date" className="mb-1 block text-xs font-semibold text-slate-600">
            To Date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.end_date}
            onChange={(e) => updateField("end_date", e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="filter-min-price" className="mb-1 block text-xs font-semibold text-slate-600">
              Min Price ($)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              step="0.01"
              value={filters.min_price}
              onChange={(e) => updateField("min_price", e.target.value)}
              placeholder="0"
              className="w-28 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="mb-1 block text-xs font-semibold text-slate-600">
              Max Price ($)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="0.01"
              value={filters.max_price}
              onChange={(e) => updateField("max_price", e.target.value)}
              placeholder="500"
              className="w-28 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
        >
          <Search className="h-4 w-4" />
          <span>{loading ? "Searching..." : "Apply Filters"}</span>
        </button>
      </div>
    </form>
  );
}
