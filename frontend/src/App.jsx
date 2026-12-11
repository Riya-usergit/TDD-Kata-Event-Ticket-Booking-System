import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CalendarDays, CheckCircle2, Plus } from "lucide-react";
import { api } from "./api/client";
import { AddSeatsModal } from "./components/AddSeatsModal";
import { AdminDashboard } from "./components/AdminDashboard";
import { AdminEventModal } from "./components/AdminEventModal";
import { AuthView } from "./components/AuthView";
import { BookingDetailsModal } from "./components/BookingDetailsModal";
import { BookingModal } from "./components/BookingModal";
import { BookingsView } from "./components/BookingsView";
import { EventCard } from "./components/EventCard";
import { EventDetailsModal } from "./components/EventDetailsModal";
import { EventFilters } from "./components/EventFilters";
import { Navbar } from "./components/Navbar";

const TOKEN_STORAGE_KEY = "eventhub_token";

const EMPTY_FILTERS = {
  name: "",
  venue: "",
  category: "",
  start_date: "",
  end_date: "",
  min_price: "",
  max_price: "",
};

export function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || "");
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [bootstrapping, setBootstrapping] = useState(Boolean(token));

  const [activeTab, setActiveTab] = useState("events");
  const [events, setEvents] = useState([]);
  const [adminEvents, setAdminEvents] = useState([]);
  const [includePastAdmin, setIncludePastAdmin] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  const [bookingEvent, setBookingEvent] = useState(null);
  const [detailsEvent, setDetailsEvent] = useState(null);
  const [detailsBooking, setDetailsBooking] = useState(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [seatsModalEvent, setSeatsModalEvent] = useState(null);

  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken("");
    setUser(null);
    setEvents([]);
    setAdminEvents([]);
    setBookings([]);
    setActiveTab("events");
  }, []);

  const loadBookings = useCallback(async (authToken) => {
    const data = await api.getMyBookings(authToken);
    setBookings(data);
  }, []);

  const loadUpcomingEvents = useCallback(async (authToken, activeFilters = EMPTY_FILTERS) => {
    setEventsLoading(true);
    try {
      const hasFilters = Object.values(activeFilters).some((v) => String(v).trim() !== "");
      const data = hasFilters
        ? await api.searchEvents(authToken, activeFilters)
        : await api.listEvents(authToken, false);
      setEvents(data);
    } finally {
      setEventsLoading(false);
    }
  }, []);

  const loadAdminEvents = useCallback(async (authToken, includePast) => {
    const data = await api.listEvents(authToken, includePast);
    setAdminEvents(data);
  }, []);

  const refreshAllData = useCallback(
    async (authToken, currentUser, currentFilters = filters, includePast = includePastAdmin) => {
      await Promise.all([
        loadUpcomingEvents(authToken, currentFilters),
        loadBookings(authToken),
        currentUser?.role === "admin"
          ? loadAdminEvents(authToken, includePast)
          : Promise.resolve(),
      ]);
    },
    [filters, includePastAdmin, loadAdminEvents, loadBookings, loadUpcomingEvents]
  );

  useEffect(() => {
    if (!token) {
      setBootstrapping(false);
      return;
    }
    if (user) {
      setBootstrapping(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const profile = await api.getMe(token);
        if (cancelled) return;
        setUser(profile);
        await refreshAllData(token, profile, EMPTY_FILTERS, false);
      } catch {
        if (!cancelled) {
          handleLogout();
        }
      } finally {
        if (!cancelled) {
          setBootstrapping(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, user]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
      window.scrollTo(0, 0);
    }
  }, [activeTab, user?.id]);

  const handleAuthSuccess = async (authResponse) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, authResponse.access_token);
    setToken(authResponse.access_token);
    setUser(authResponse.user);
    setAuthError("");
    await refreshAllData(authResponse.access_token, authResponse.user, EMPTY_FILTERS, false);
  };

  const handleLogin = async (credentials) => {
    setAuthLoading(true);
    setAuthError("");
    try {
      const res = await api.login(credentials);
      await handleAuthSuccess(res);
      showToast(`Welcome back, ${res.user.name}!`);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (payload) => {
    setAuthLoading(true);
    setAuthError("");
    try {
      const res = await api.register(payload);
      await handleAuthSuccess(res);
      showToast("Account created successfully!");
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSearch = async () => {
    try {
      await loadUpcomingEvents(token, filters);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleResetFilters = async () => {
    setFilters(EMPTY_FILTERS);
    try {
      await loadUpcomingEvents(token, EMPTY_FILTERS);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleBookConfirm = async (eventId, tickets) => {
    setActionLoading(true);
    try {
      await api.bookTickets(token, eventId, tickets);
      setBookingEvent(null);
      await refreshAllData(token, user);
      showToast(`Booked ${tickets} ticket${tickets > 1 ? "s" : ""} successfully!`);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    setCancellingId(bookingId);
    try {
      const updated = await api.cancelBooking(token, bookingId);
      setDetailsBooking((prev) => (prev?.id === bookingId ? updated : prev));
      await refreshAllData(token, user);
      showToast("Booking cancelled and seats returned to inventory.");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setCancellingId(null);
    }
  };

  const handleViewEventDetails = async (event) => {
    setDetailsEvent(event);
    try {
      const fresh = await api.getEvent(token, event.id);
      setDetailsEvent(fresh);
    } catch {
      // Keep optimistic snapshot if background refresh fails
    }
  };

  const handleGenerateEventCode = async (category) => {
    try {
      const data = await api.generateEventCode(token, category);
      return data?.event_code || "";
    } catch {
      return "";
    }
  };

  const handleSaveEvent = async (payload, eventId) => {
    setActionLoading(true);
    try {
      if (eventId) {
        await api.updateEvent(token, eventId, payload);
        showToast("Event updated successfully.");
      } else {
        await api.createEvent(token, payload);
        showToast("Event created successfully.");
      }
      setEventModalOpen(false);
      setEditingEvent(null);
      await refreshAllData(token, user);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteEvent = async (event) => {
    if (!window.confirm(`Delete "${event.name}" (${event.event_code})?`)) {
      return;
    }
    try {
      await api.deleteEvent(token, event.id);
      await refreshAllData(token, user);
      showToast("Event deleted.");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleAddSeatsConfirm = async (eventId, seats) => {
    setActionLoading(true);
    try {
      await api.addSeats(token, eventId, seats);
      setSeatsModalEvent(null);
      await refreshAllData(token, user);
      showToast(`Added ${seats} seats successfully.`);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleIncludePast = async (checked) => {
    setIncludePastAdmin(checked);
    try {
      await loadAdminEvents(token, checked);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  if (bootstrapping) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="mt-3 text-sm font-semibold text-slate-600">Loading EventHub...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthView
        onLogin={handleLogin}
        onRegister={handleRegister}
        loading={authLoading}
        error={authError}
      />
    );
  }

  const isAdmin = user.role === "admin";
  const confirmedBookingCount = bookings.filter((b) => b.status === "confirmed").length;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        user={user}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onLogout={handleLogout}
        bookingCount={confirmedBookingCount}
      />

      {toast && (
        <div className="pointer-events-none fixed right-5 top-20 z-50 max-w-sm">
          <div
            role="status"
            className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-lg ${
              toast.type === "error"
                ? "border-rose-200 bg-rose-50 text-rose-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === "events" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 p-6 text-white shadow-lg shadow-indigo-500/20 sm:p-8">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-indigo-200">
                  Upcoming Lineup
                </p>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  Discover & Book Live Events
                </h1>
                <p className="mt-1.5 max-w-xl text-sm text-indigo-100">
                  Filter by category, venue, date, or price range and reserve your seats instantly.
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingEvent(null);
                    setEventModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
                >
                  <Plus className="h-4 w-4" />
                  <span>New Event</span>
                </button>
              )}
            </div>

            <EventFilters
              filters={filters}
              categories={events.map((ev) => ev.category)}
              onChange={setFilters}
              onSearch={handleSearch}
              onReset={handleResetFilters}
              loading={eventsLoading}
            />

            {eventsLoading ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                  />
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <CalendarDays className="mx-auto h-10 w-10 text-slate-300" />
                <h3 className="mt-3 text-base font-bold text-slate-900">No upcoming events found</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Try clearing your search filters or check back soon for new listings.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    isAdmin={isAdmin}
                    onBook={setBookingEvent}
                    onViewDetails={handleViewEventDetails}
                    onEdit={(ev) => {
                      setEditingEvent(ev);
                      setEventModalOpen(true);
                    }}
                    onDelete={handleDeleteEvent}
                    onAddSeats={setSeatsModalEvent}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "bookings" && (
          <BookingsView
            bookings={bookings}
            onCancelBooking={handleCancelBooking}
            onViewDetails={setDetailsBooking}
            cancellingId={cancellingId}
          />
        )}

        {activeTab === "admin" && isAdmin && (
          <AdminDashboard
            events={adminEvents}
            includePast={includePastAdmin}
            onToggleIncludePast={handleToggleIncludePast}
            onCreateClick={() => {
              setEditingEvent(null);
              setEventModalOpen(true);
            }}
            onEditClick={(ev) => {
              setEditingEvent(ev);
              setEventModalOpen(true);
            }}
            onAddSeatsClick={setSeatsModalEvent}
            onDeleteClick={handleDeleteEvent}
          />
        )}
      </main>

      <BookingModal
        event={bookingEvent}
        onClose={() => setBookingEvent(null)}
        onConfirm={handleBookConfirm}
        loading={actionLoading}
      />

      <EventDetailsModal
        event={detailsEvent}
        onClose={() => setDetailsEvent(null)}
        onBook={setBookingEvent}
      />

      <BookingDetailsModal
        booking={detailsBooking}
        onClose={() => setDetailsBooking(null)}
        onCancelBooking={handleCancelBooking}
        cancelling={cancellingId === detailsBooking?.id}
      />

      <AdminEventModal
        isOpen={eventModalOpen}
        initialEvent={editingEvent}
        onClose={() => {
          setEventModalOpen(false);
          setEditingEvent(null);
        }}
        onSave={handleSaveEvent}
        onGenerateCode={handleGenerateEventCode}
        loading={actionLoading}
      />

      <AddSeatsModal
        event={seatsModalEvent}
        onClose={() => setSeatsModalEvent(null)}
        onConfirm={handleAddSeatsConfirm}
        loading={actionLoading}
      />
    </div>
  );
}

export default App;
