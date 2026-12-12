package com.eventhub;

import com.eventhub.entity.Event;
import com.eventhub.repository.EventRepository;
import com.eventhub.support.IntegrationTestBase;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.hamcrest.Matchers.containsStringIgnoringCase;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class BookingControllerIntegrationTest extends IntegrationTestBase {

    @Autowired
    private EventRepository eventRepository;

    private long createEvent(String adminBearer, String code, double price, int seats, Instant dateTime) throws Exception {
        String body = """
                {
                  "event_code": "%s",
                  "name": "Event %s",
                  "venue": "Main Hall",
                  "category": "concert",
                  "date_time": "%s",
                  "ticket_price": %s,
                  "seats_available": %d,
                  "description": "Test event"
                }
                """.formatted(code, code, dateTime.toString(), price, seats);
        var res = mockMvc.perform(post("/api/events")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        return readJson(res).get("id").asLong();
    }

    @Test
    void bookingAndAddSeatsEndpointsRequireAuth() throws Exception {
        mockMvc.perform(post("/api/events/1/book").contentType(MediaType.APPLICATION_JSON).content("{\"tickets\":1}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/events/1/add-seats").contentType(MediaType.APPLICATION_JSON).content("{\"seats\":10}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/bookings/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/bookings/1/cancel")).andExpect(status().isUnauthorized());
    }

    @Test
    void adminCanAddSeatsAndNonAdminForbidden() throws Exception {
        String adminBearer = createUserAndBearer("Admin", "admin@example.com", "admin");
        String userBearer = createUserAndBearer("User", "user@example.com", "user");
        long eventId = createEvent(adminBearer, "EVT-SEATS", 50.0, 20, Instant.now().plus(10, ChronoUnit.DAYS));

        mockMvc.perform(post("/api/events/" + eventId + "/add-seats")
                        .header("Authorization", userBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seats\":50}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/events/" + eventId + "/add-seats")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seats\":0}"))
                .andExpect(status().isUnprocessableEntity());

        mockMvc.perform(post("/api/events/" + eventId + "/add-seats")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seats\":5.5}"))
                .andExpect(status().isUnprocessableEntity());

        mockMvc.perform(post("/api/events/" + eventId + "/add-seats")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seats\":50}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seats_available").value(70));
    }

    @Test
    void bookTicketsDecrementsSeatsAndSnapshotsPrice() throws Exception {
        String adminBearer = createUserAndBearer("Admin", "admin@example.com", "admin");
        String userBearer = createUserAndBearer("User", "user@example.com", "user");
        Instant eventTime = Instant.now().plus(10, ChronoUnit.DAYS);
        long eventId = createEvent(adminBearer, "EVT-BK-1", 42.5, 10, eventTime);

        mockMvc.perform(post("/api/events/" + eventId + "/book")
                        .header("Authorization", userBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tickets\":3}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tickets").value(3))
                .andExpect(jsonPath("$.total_price").value(127.5))
                .andExpect(jsonPath("$.status").value("confirmed"))
                .andExpect(jsonPath("$.event.event_code").value("EVT-BK-1"));

        mockMvc.perform(get("/api/events/" + eventId).header("Authorization", userBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seats_available").value(7));

        // Updating event price later must not alter historical booking total_price
        mockMvc.perform(put("/api/events/" + eventId)
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "event_code":"EVT-BK-1",
                                  "name":"Event EVT-BK-1",
                                  "venue":"Main Hall",
                                  "category":"concert",
                                  "date_time":"%s",
                                  "ticket_price":99.0,
                                  "seats_available":7,
                                  "description":"Updated"
                                }
                                """.formatted(eventTime.toString())))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/bookings/me").header("Authorization", userBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].total_price").value(127.5));
    }

    @Test
    void invalidTicketCountsAndOversellRejectedWithoutChangingSeats() throws Exception {
        String adminBearer = createUserAndBearer("Admin", "admin@example.com", "admin");
        String userBearer = createUserAndBearer("User", "user@example.com", "user");
        long eventId = createEvent(adminBearer, "EVT-VAL", 50.0, 4, Instant.now().plus(10, ChronoUnit.DAYS));

        for (String bad : new String[]{"{\"tickets\":0}", "{\"tickets\":-2}", "{\"tickets\":1.5}", "{\"tickets\":true}"}) {
            mockMvc.perform(post("/api/events/" + eventId + "/book")
                            .header("Authorization", userBearer)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(bad))
                    .andExpect(status().isUnprocessableEntity());
        }

        mockMvc.perform(post("/api/events/" + eventId + "/book")
                        .header("Authorization", userBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tickets\":5}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", containsStringIgnoringCase("seats")));

        mockMvc.perform(get("/api/events/" + eventId).header("Authorization", userBearer))
                .andExpect(jsonPath("$.seats_available").value(4));
    }

    @Test
    void cannotBookPastEvent() throws Exception {
        String adminBearer = createUserAndBearer("Admin", "admin@example.com", "admin");
        String userBearer = createUserAndBearer("User", "user@example.com", "user");
        long pastId = createEvent(adminBearer, "EVT-OLD", 20.0, 25, Instant.now().minus(1, ChronoUnit.DAYS));

        mockMvc.perform(post("/api/events/" + pastId + "/book")
                        .header("Authorization", userBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tickets\":2}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void cancelRestoresSeatsPreventsDoubleCancelAndEnforcesOwnershipAndStartTime() throws Exception {
        String adminBearer = createUserAndBearer("Admin", "admin@example.com", "admin");
        String user1Bearer = createUserAndBearer("User1", "u1@example.com", "user");
        String user2Bearer = createUserAndBearer("User2", "u2@example.com", "user");

        long eventId = createEvent(adminBearer, "EVT-CAN", 30.0, 10, Instant.now().plus(10, ChronoUnit.DAYS));

        var bookRes = mockMvc.perform(post("/api/events/" + eventId + "/book")
                        .header("Authorization", user1Bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tickets\":3}"))
                .andExpect(status().isCreated())
                .andReturn();
        long bookingId = readJson(bookRes).get("id").asLong();

        // Other user and admin cannot cancel user1's booking
        mockMvc.perform(post("/api/bookings/" + bookingId + "/cancel").header("Authorization", user2Bearer))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/bookings/" + bookingId + "/cancel").header("Authorization", adminBearer))
                .andExpect(status().isForbidden());

        // Owner cancels successfully
        mockMvc.perform(post("/api/bookings/" + bookingId + "/cancel").header("Authorization", user1Bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("cancelled"));

        mockMvc.perform(get("/api/events/" + eventId).header("Authorization", user1Bearer))
                .andExpect(jsonPath("$.seats_available").value(10));

        // Double cancel rejected
        mockMvc.perform(post("/api/bookings/" + bookingId + "/cancel").header("Authorization", user1Bearer))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", containsStringIgnoringCase("already cancelled")));

        // Booking on an event that subsequently starts cannot be cancelled
        var bookRes2 = mockMvc.perform(post("/api/events/" + eventId + "/book")
                        .header("Authorization", user1Bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tickets\":1}"))
                .andExpect(status().isCreated())
                .andReturn();
        long bookingId2 = readJson(bookRes2).get("id").asLong();

        Event ev = eventRepository.findById(eventId).orElseThrow();
        ev.setDateTime(Instant.now().minus(5, ChronoUnit.MINUTES));
        eventRepository.save(ev);

        mockMvc.perform(post("/api/bookings/" + bookingId2 + "/cancel").header("Authorization", user1Bearer))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", containsStringIgnoringCase("started")));
    }
}
