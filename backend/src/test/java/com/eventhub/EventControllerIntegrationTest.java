package com.eventhub;

import com.eventhub.support.IntegrationTestBase;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;

import static org.hamcrest.Matchers.containsStringIgnoringCase;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class EventControllerIntegrationTest extends IntegrationTestBase {

    private String futureIso(int days) {
        return Instant.now().plus(days, ChronoUnit.DAYS).toString();
    }

    private String pastIso(int days) {
        return Instant.now().minus(days, ChronoUnit.DAYS).toString();
    }

    private String eventJson(String code, String name, String venue, String category, String dateTime, double price, int seats) {
        return """
                {
                  "event_code": %s,
                  "name": "%s",
                  "venue": "%s",
                  "category": "%s",
                  "date_time": "%s",
                  "ticket_price": %s,
                  "seats_available": %d,
                  "description": "Test event"
                }
                """.formatted(
                code == null ? "null" : "\"" + code + "\"",
                name, venue, category, dateTime, price, seats
        );
    }

    @Test
    void eventsEndpointsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/api/events")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/events/search")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/events").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/events/1").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/api/events/1")).andExpect(status().isUnauthorized());
    }

    @Test
    void nonAdminCannotCreateUpdateOrDeleteEvent() throws Exception {
        String userBearer = createUserAndBearer("User", "user@example.com", "user");
        String adminBearer = createUserAndBearer("Admin", "admin@example.com", "admin");
        String payload = eventJson("EVT-1", "Rock Night", "Arena", "concert", futureIso(10), 50.0, 100);

        mockMvc.perform(post("/api/events")
                        .header("Authorization", userBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden());

        var created = mockMvc.perform(post("/api/events")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn();
        long eventId = readJson(created).get("id").asLong();

        mockMvc.perform(put("/api/events/" + eventId)
                        .header("Authorization", userBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/events/" + eventId)
                        .header("Authorization", userBearer))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCreatesAndListsUpcomingEventsOnlyChronologically() throws Exception {
        String adminBearer = createUserAndBearer("Admin", "admin@example.com", "admin");
        String userBearer = createUserAndBearer("User", "user@example.com", "user");

        mockMvc.perform(post("/api/events").header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(eventJson("EVT-LATER", "Tech Summit", "Metro", "conference", futureIso(20), 99, 50)))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/events").header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(eventJson("EVT-SOON", "Jazz Night", "Club", "concert", futureIso(5), 40, 50)))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/events").header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(eventJson("EVT-PAST", "Old Play", "Theatre", "theatre", pastIso(1), 30, 50)))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/events").header("Authorization", userBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].event_code").value("EVT-SOON"))
                .andExpect(jsonPath("$[1].event_code").value("EVT-LATER"));
    }

    @Test
    void uniqueEventCodeEnforcedOnCreateAndUpdate() throws Exception {
        String adminBearer = createUserAndBearer("Admin", "admin@example.com", "admin");

        var res1 = mockMvc.perform(post("/api/events").header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(eventJson("EVT-UNIQ-1", "Event One", "Hall", "concert", futureIso(10), 50, 100)))
                .andExpect(status().isCreated())
                .andReturn();
        long id1 = readJson(res1).get("id").asLong();

        mockMvc.perform(post("/api/events").header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(eventJson("evt-uniq-1", "Dup", "Hall", "concert", futureIso(10), 50, 100)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsStringIgnoringCase("event code")));

        var res2 = mockMvc.perform(post("/api/events").header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(eventJson("EVT-UNIQ-2", "Event Two", "Hall", "concert", futureIso(10), 50, 100)))
                .andExpect(status().isCreated())
                .andReturn();
        long id2 = readJson(res2).get("id").asLong();

        mockMvc.perform(put("/api/events/" + id2).header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(eventJson("EVT-UNIQ-1", "Conflict", "Hall", "concert", futureIso(10), 50, 100)))
                .andExpect(status().isConflict());

        mockMvc.perform(put("/api/events/" + id1).header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(eventJson("EVT-UNIQ-1", "Updated One", "Hall", "concert", futureIso(10), 99.0, 100)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Updated One"))
                .andExpect(jsonPath("$.ticket_price").value(99.0));
    }

    @Test
    void searchEventsByNameVenueCategoryPriceAndDateRange() throws Exception {
        String adminBearer = createUserAndBearer("Admin", "admin@example.com", "admin");
        String userBearer = createUserAndBearer("User", "user@example.com", "user");

        String[] payloads = {
                eventJson("EVT-S1", "Rock Legends Live", "Madison Arena", "concert", futureIso(5), 120, 50),
                eventJson("EVT-S2", "PyCon Developer Summit", "Tech Center", "conference", futureIso(12), 45, 50),
                eventJson("EVT-S3", "City Marathon Finals", "Riverside Stadium", "sports", futureIso(25), 25, 50),
                eventJson("EVT-S4", "Hamlet Modern", "Madison Theatre", "theatre", futureIso(30), 80, 50)
        };
        for (String p : payloads) {
            mockMvc.perform(post("/api/events").header("Authorization", adminBearer)
                            .contentType(MediaType.APPLICATION_JSON).content(p))
                    .andExpect(status().isCreated());
        }

        mockMvc.perform(get("/api/events/search?name=rock").header("Authorization", userBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].event_code").value("EVT-S1"));

        mockMvc.perform(get("/api/events/search?venue=madison").header("Authorization", userBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].event_code").value("EVT-S1"))
                .andExpect(jsonPath("$[1].event_code").value("EVT-S4"));

        mockMvc.perform(get("/api/events/search?category=CONFERENCE").header("Authorization", userBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].event_code").value("EVT-S2"));

        mockMvc.perform(get("/api/events/search?min_price=40&max_price=90").header("Authorization", userBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].event_code").value("EVT-S2"))
                .andExpect(jsonPath("$[1].event_code").value("EVT-S4"));

        String startDate = LocalDate.now(ZoneOffset.UTC).plusDays(10).toString();
        String endDate = LocalDate.now(ZoneOffset.UTC).plusDays(27).toString();
        mockMvc.perform(get("/api/events/search?start_date=" + startDate + "&end_date=" + endDate)
                        .header("Authorization", userBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].event_code").value("EVT-S2"))
                .andExpect(jsonPath("$[1].event_code").value("EVT-S3"));
    }

    @Test
    void adminCanGenerateUniqueEventCodeAndAutoGenerateOnCreate() throws Exception {
        String adminBearer = createUserAndBearer("Admin", "admin@example.com", "admin");
        String userBearer = createUserAndBearer("User", "user@example.com", "user");

        mockMvc.perform(get("/api/events/generate-code").header("Authorization", userBearer))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/events/generate-code?category=concert").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.event_code", startsWith("EVT-CON-")));

        mockMvc.perform(post("/api/events").header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(eventJson(null, "Auto Coded", "Hall", "sports", futureIso(8), 30, 50)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.event_code", startsWith("EVT-SPO-")));
    }

    @Test
    void deleteEventAndMissingReturns404() throws Exception {
        String adminBearer = createUserAndBearer("Admin", "admin@example.com", "admin");
        var res = mockMvc.perform(post("/api/events").header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(eventJson("EVT-DEL", "To Delete", "Hall", "concert", futureIso(5), 20, 10)))
                .andExpect(status().isCreated())
                .andReturn();
        long id = readJson(res).get("id").asLong();

        mockMvc.perform(delete("/api/events/" + id).header("Authorization", adminBearer))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/events/" + id).header("Authorization", adminBearer))
                .andExpect(status().isNotFound());
    }
}
