const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function getAuthHeaders(token) {
  const headers = { "Content-Type": "application/json" };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function request(path, { method = "GET", body, token } = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: getAuthHeaders(token),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { detail: text };
    }
  }

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    if (data && typeof data.detail === "string") {
      detail = data.detail;
    } else if (data && Array.isArray(data.detail)) {
      detail = data.detail.map((err) => err.msg || JSON.stringify(err)).join(", ");
    }
    throw new ApiError(detail, response.status);
  }

  return data;
}

export const api = {
  register: (payload) => request("/api/auth/register", { method: "POST", body: payload }),
  login: (payload) => request("/api/auth/login", { method: "POST", body: payload }),
  getMe: (token) => request("/api/auth/me", { token }),

  listEvents: (token, includePast = false) =>
    request(`/api/events${includePast ? "?include_past=true" : ""}`, { token }),

  getEvent: (token, eventId) => request(`/api/events/${eventId}`, { token }),

  generateEventCode: (token, category = "concert") =>
    request(`/api/events/generate-code?category=${encodeURIComponent(category || "concert")}`, {
      token,
    }),

  searchEvents: (token, filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        params.set(key, String(value).trim());
      }
    });
    const qs = params.toString();
    return request(`/api/events/search${qs ? `?${qs}` : ""}`, { token });
  },

  createEvent: (token, payload) =>
    request("/api/events", { method: "POST", body: payload, token }),

  updateEvent: (token, eventId, payload) =>
    request(`/api/events/${eventId}`, { method: "PUT", body: payload, token }),

  deleteEvent: (token, eventId) =>
    request(`/api/events/${eventId}`, { method: "DELETE", token }),

  addSeats: (token, eventId, seats) =>
    request(`/api/events/${eventId}/add-seats`, {
      method: "POST",
      body: { seats },
      token,
    }),

  bookTickets: (token, eventId, tickets) =>
    request(`/api/events/${eventId}/book`, {
      method: "POST",
      body: { tickets },
      token,
    }),

  getMyBookings: (token) => request("/api/bookings/me", { token }),

  cancelBooking: (token, bookingId) =>
    request(`/api/bookings/${bookingId}/cancel`, { method: "POST", token }),
};
