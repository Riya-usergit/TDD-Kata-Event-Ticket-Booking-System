package com.eventhub.controller;

import com.eventhub.dto.EventDtos.*;
import com.eventhub.service.EventService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/events")
public class EventController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping
    public List<EventRead> listUpcomingEvents(
            @RequestParam(name = "include_past", defaultValue = "false") boolean includePast
    ) {
        return eventService.listEvents(includePast).stream().map(EventRead::from).toList();
    }

    @GetMapping("/search")
    public List<EventRead> searchEvents(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String venue,
            @RequestParam(required = false) String category,
            @RequestParam(name = "start_date", required = false) String startDate,
            @RequestParam(name = "end_date", required = false) String endDate,
            @RequestParam(name = "min_price", required = false) Double minPrice,
            @RequestParam(name = "max_price", required = false) Double maxPrice,
            @RequestParam(name = "include_past", defaultValue = "false") boolean includePast
    ) {
        return eventService.searchEvents(
                q, name, venue, category, startDate, endDate, minPrice, maxPrice, includePast
        ).stream().map(EventRead::from).toList();
    }

    @GetMapping("/generate-code")
    @PreAuthorize("hasRole('ADMIN')")
    public EventCodeResponse generateEventCode(
            @RequestParam(defaultValue = "concert") String category
    ) {
        return new EventCodeResponse(eventService.generateUniqueEventCode(category));
    }

    @GetMapping("/{eventId}")
    public EventRead getEvent(@PathVariable Long eventId) {
        return EventRead.from(eventService.getEventOrThrow(eventId));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public EventRead createEvent(@Valid @RequestBody EventCreateRequest request) {
        return EventRead.from(eventService.createEvent(request));
    }

    @PutMapping("/{eventId}")
    @PreAuthorize("hasRole('ADMIN')")
    public EventRead updateEvent(
            @PathVariable Long eventId,
            @Valid @RequestBody EventUpdateRequest request
    ) {
        return EventRead.from(eventService.updateEvent(eventId, request));
    }

    @DeleteMapping("/{eventId}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, String> deleteEvent(@PathVariable Long eventId) {
        eventService.deleteEvent(eventId);
        return Map.of("message", "Event deleted successfully.");
    }

    @PostMapping("/{eventId}/add-seats")
    @PreAuthorize("hasRole('ADMIN')")
    public EventRead addSeats(
            @PathVariable Long eventId,
            @Valid @RequestBody AddSeatsRequest request
    ) {
        return EventRead.from(eventService.addSeats(eventId, request.seats()));
    }
}
