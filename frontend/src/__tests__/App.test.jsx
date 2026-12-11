import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import App from "../App";
import { AdminEventModal } from "../components/AdminEventModal";
import { BookingDetailsModal } from "../components/BookingDetailsModal";
import { BookingModal } from "../components/BookingModal";
import { BookingsView } from "../components/BookingsView";
import { EventCard } from "../components/EventCard";
import { EventDetailsModal } from "../components/EventDetailsModal";

const FUTURE_DATE = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const PAST_DATE = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

describe("EventCard", () => {
  const baseEvent = {
    id: 1,
    event_code: "EVT-101",
    name: "Synthwave Live",
    venue: "Apollo Arena",
    category: "concert",
    date_time: FUTURE_DATE,
    ticket_price: 50,
    seats_available: 12,
    description: "Live music show",
  };

  it("enables Book button for upcoming available events", async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();
    render(<EventCard event={baseEvent} isAdmin={false} onBook={onBook} />);

    const button = screen.getByRole("button", { name: /book tickets/i });
    expect(button).toBeEnabled();
    await user.click(button);
    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it("disables Book button when event is sold out", () => {
    render(<EventCard event={{ ...baseEvent, seats_available: 0 }} isAdmin={false} onBook={vi.fn()} />);
    const button = screen.getByRole("button", { name: /sold out/i });
    expect(button).toBeDisabled();
  });

  it("disables Book button when event has already started", () => {
    render(<EventCard event={{ ...baseEvent, date_time: PAST_DATE }} isAdmin={false} onBook={vi.fn()} />);
    const button = screen.getByRole("button", { name: /event started/i });
    expect(button).toBeDisabled();
  });
});

describe("BookingModal", () => {
  it("calculates live total price and confirms ticket booking", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const event = {
      id: 9,
      event_code: "EVT-9",
      name: "Tech Summit",
      venue: "Metro Hall",
      date_time: FUTURE_DATE,
      ticket_price: 45,
      seats_available: 5,
    };

    render(<BookingModal event={event} onClose={vi.fn()} onConfirm={onConfirm} loading={false} />);

    expect(screen.getByText("$45.00")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /increase tickets/i }));
    expect(screen.getByText("$90.00")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith(9, 2);
  });
});

describe("BookingsView", () => {
  it("shows Cancel Booking only for confirmed upcoming bookings", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const bookings = [
      {
        id: 10,
        tickets: 2,
        total_price: 100,
        booked_at: FUTURE_DATE,
        status: "confirmed",
        event: {
          event_code: "EVT-UP",
          name: "Upcoming Concert",
          venue: "Main Hall",
          date_time: FUTURE_DATE,
        },
      },
      {
        id: 11,
        tickets: 1,
        total_price: 50,
        booked_at: PAST_DATE,
        status: "cancelled",
        event: {
          event_code: "EVT-CAN",
          name: "Cancelled Show",
          venue: "Main Hall",
          date_time: FUTURE_DATE,
        },
      },
      {
        id: 12,
        tickets: 1,
        total_price: 50,
        booked_at: PAST_DATE,
        status: "confirmed",
        event: {
          event_code: "EVT-OLD",
          name: "Past Show",
          venue: "Main Hall",
          date_time: PAST_DATE,
        },
      },
    ];

    render(<BookingsView bookings={bookings} onCancelBooking={onCancel} cancellingId={null} />);

    const cancelButtons = screen.getAllByRole("button", { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);
    await user.click(cancelButtons[0]);
    expect(onCancel).toHaveBeenCalledWith(10);
  });
});

describe("App end-to-end UI flow", () => {
  it("supports login, browsing events, booking, and viewing admin studio", async () => {
    const user = userEvent.setup();
    const mockEvents = [
      {
        id: 1,
        event_code: "EVT-LIVE-1",
        name: "Indie Rock Night",
        venue: "Blue Hall",
        category: "concert",
        date_time: FUTURE_DATE,
        ticket_price: 30,
        seats_available: 15,
        description: "Great show",
      },
    ];
    let mockBookings = [];

    globalThis.fetch = vi.fn(async (url, options = {}) => {
      const target = String(url);
      if (target.endsWith("/api/auth/login")) {
        return new Response(
          JSON.stringify({
            access_token: "test-jwt",
            token_type: "bearer",
            user: { id: 1, name: "Admin User", email: "admin@eventhub.com", role: "admin" },
          }),
          { status: 200 }
        );
      }
      if (target.endsWith("/api/auth/me")) {
        return new Response(
          JSON.stringify({ id: 1, name: "Admin User", email: "admin@eventhub.com", role: "admin" }),
          { status: 200 }
        );
      }
      if (target.includes("/api/events") && (!options.method || options.method === "GET")) {
        return new Response(JSON.stringify(mockEvents), { status: 200 });
      }
      if (target.endsWith("/api/bookings/me")) {
        return new Response(JSON.stringify(mockBookings), { status: 200 });
      }
      if (target.endsWith("/api/events/1/book")) {
        mockEvents[0] = { ...mockEvents[0], seats_available: 14 };
        const created = {
          id: 50,
          user_id: 1,
          event_id: 1,
          tickets: 1,
          total_price: 30,
          booked_at: new Date().toISOString(),
          status: "confirmed",
          event: mockEvents[0],
        };
        mockBookings = [created];
        return new Response(JSON.stringify(created), { status: 201 });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });

    render(<App />);

    await user.click(screen.getByRole("button", { name: /demo admin/i }));
    const submitBtn = screen
      .getAllByRole("button", { name: /^sign in$/i })
      .find((btn) => btn.getAttribute("type") === "submit");
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText("Indie Rock Night")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /book tickets/i }));
    await user.click(screen.getByRole("button", { name: /confirm booking/i }));

    await waitFor(() => {
      expect(screen.getByText(/booked 1 ticket successfully/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /my bookings/i }));
    expect(screen.getByText("Booking #50")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /admin studio/i }));
    expect(screen.getByRole("heading", { name: /admin studio/i })).toBeInTheDocument();
  });
});

describe("EventDetailsModal, BookingDetailsModal, and AdminEventModal", () => {
  it("displays event details and triggers booking modal", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onBook = vi.fn();
    const ev = {
      id: 2,
      event_code: "EVT-DET-1",
      name: "Full Orchestra Gala",
      venue: "Symphony Hall",
      category: "concert",
      date_time: FUTURE_DATE,
      ticket_price: 85,
      seats_available: 30,
      description: "Full evening gala with 80 musicians.",
    };

    render(<EventDetailsModal event={ev} onClose={onClose} onBook={onBook} />);
    expect(screen.getByText("Full evening gala with 80 musicians.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /book tickets/i }));
    expect(onClose).toHaveBeenCalled();
    expect(onBook).toHaveBeenCalledWith(ev);
  });

  it("displays booking receipt details and allows cancelling eligible bookings", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const booking = {
      id: 77,
      tickets: 2,
      total_price: 170,
      booked_at: FUTURE_DATE,
      status: "confirmed",
      event: {
        event_code: "EVT-DET-1",
        name: "Full Orchestra Gala",
        venue: "Symphony Hall",
        category: "concert",
        date_time: FUTURE_DATE,
      },
    };

    render(
      <BookingDetailsModal
        booking={booking}
        onClose={vi.fn()}
        onCancelBooking={onCancel}
        cancelling={false}
      />
    );
    expect(screen.getByText("Booking Receipt")).toBeInTheDocument();
    expect(screen.getByText("$85.00")).toBeInTheDocument();
    expect(screen.getByText("$170.00")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /cancel booking/i }));
    expect(onCancel).toHaveBeenCalledWith(77);
  });

  it("generates unique event codes and supports custom categories in AdminEventModal", async () => {
    const user = userEvent.setup();
    const onGenerateCode = vi.fn(async () => "EVT-ESP-99A1");
    const onSave = vi.fn();

    render(
      <AdminEventModal
        isOpen
        initialEvent={null}
        onClose={vi.fn()}
        onSave={onSave}
        onGenerateCode={onGenerateCode}
        loading={false}
      />
    );

    await user.selectOptions(screen.getByLabelText(/category/i), "custom");
    await user.type(screen.getByLabelText(/custom category name/i), "esports");
    await user.click(screen.getByRole("button", { name: /generate/i }));

    await waitFor(() => {
      expect(screen.getByLabelText(/event code/i)).toHaveValue("EVT-ESP-99A1");
    });
    expect(onGenerateCode).toHaveBeenCalledWith("esports");
  });
});
