package com.eventhub.service;

import com.eventhub.dto.EventDtos.EventCreateRequest;
import com.eventhub.dto.EventDtos.EventUpdateRequest;
import com.eventhub.entity.Event;
import com.eventhub.exception.ApiException;
import com.eventhub.repository.BookingRepository;
import com.eventhub.repository.EventRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;

@Service
public class EventService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private final EventRepository eventRepository;
    private final BookingRepository bookingRepository;

    public EventService(EventRepository eventRepository, BookingRepository bookingRepository) {
        this.eventRepository = eventRepository;
        this.bookingRepository = bookingRepository;
    }

    public Event getEventOrThrow(Long eventId) {
        return eventRepository.findById(eventId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "Event with id " + eventId + " not found."
                ));
    }

    public String generateUniqueEventCode(String category) {
        String letters = category == null ? "" : category.replaceAll("[^A-Za-z]", "").toUpperCase();
        String prefix = letters.length() >= 3
                ? letters.substring(0, 3)
                : String.format("%-3s", letters.isEmpty() ? "GEN" : letters).replace(' ', 'X');
        for (int i = 0; i < 20; i++) {
            String candidate = String.format("EVT-%s-%04X", prefix, RANDOM.nextInt(0x10000));
            if (eventRepository.findByEventCodeIgnoreCase(candidate).isEmpty()) {
                return candidate;
            }
        }
        return String.format("EVT-%s-%08X", prefix, RANDOM.nextInt());
    }

    public Event createEvent(EventCreateRequest request) {
        String code;
        if (request.eventCode() == null) {
            code = generateUniqueEventCode(request.category());
        } else {
            code = request.eventCode().trim();
            if (code.isEmpty()) {
                throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "Event code cannot be blank.");
            }
        }

        if (eventRepository.findByEventCodeIgnoreCase(code).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Event code '" + code + "' already exists.");
        }

        Instant now = Instant.now();
        Event event = new Event();
        event.setEventCode(code);
        event.setName(request.name().trim());
        event.setVenue(request.venue().trim());
        event.setCategory(request.category().trim());
        event.setDateTime(request.dateTime());
        event.setTicketPrice(roundPrice(request.ticketPrice()));
        event.setSeatsAvailable(request.seatsAvailable());
        event.setDescription(request.description() == null ? "" : request.description().trim());
        event.setCreatedAt(now);
        event.setUpdatedAt(now);
        return eventRepository.save(event);
    }

    public List<Event> listEvents(boolean includePast) {
        if (includePast) {
            return eventRepository.findAllByOrderByDateTimeAscIdAsc();
        }
        return eventRepository.findByDateTimeAfterOrderByDateTimeAscIdAsc(Instant.now());
    }

    public List<Event> searchEvents(
            String q,
            String name,
            String venue,
            String category,
            String startDate,
            String endDate,
            Double minPrice,
            Double maxPrice,
            boolean includePast
    ) {
        Instant parsedStart = hasText(startDate) ? parseDateBound(startDate, false) : null;
        Instant parsedEnd = hasText(endDate) ? parseDateBound(endDate, true) : null;
        if (parsedStart != null && parsedEnd != null && parsedStart.isAfter(parsedEnd)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "start_date cannot be after end_date.");
        }
        if (minPrice != null && maxPrice != null && minPrice > maxPrice) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "min_price cannot exceed max_price.");
        }

        Specification<Event> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (!includePast) {
                predicates.add(cb.greaterThan(root.get("dateTime"), Instant.now()));
            }
            if (hasText(q)) {
                String pattern = "%" + q.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("venue")), pattern),
                        cb.like(cb.lower(root.get("eventCode")), pattern),
                        cb.like(cb.lower(root.get("category")), pattern)
                ));
            }
            if (hasText(name)) {
                predicates.add(cb.like(cb.lower(root.get("name")), "%" + name.trim().toLowerCase() + "%"));
            }
            if (hasText(venue)) {
                predicates.add(cb.like(cb.lower(root.get("venue")), "%" + venue.trim().toLowerCase() + "%"));
            }
            if (hasText(category)) {
                predicates.add(cb.equal(cb.lower(root.get("category")), category.trim().toLowerCase()));
            }
            if (parsedStart != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("dateTime"), parsedStart));
            }
            if (parsedEnd != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("dateTime"), parsedEnd));
            }
            if (minPrice != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("ticketPrice"), minPrice));
            }
            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("ticketPrice"), maxPrice));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        return eventRepository.findAll(spec, Sort.by(Sort.Order.asc("dateTime"), Sort.Order.asc("id")));
    }

    public Event updateEvent(Long eventId, EventUpdateRequest request) {
        Event event = getEventOrThrow(eventId);
        String code = request.eventCode().trim();
        if (eventRepository.findByEventCodeIgnoreCaseAndIdNot(code, eventId).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Event code '" + code + "' already exists.");
        }

        event.setEventCode(code);
        event.setName(request.name().trim());
        event.setVenue(request.venue().trim());
        event.setCategory(request.category().trim());
        event.setDateTime(request.dateTime());
        event.setTicketPrice(roundPrice(request.ticketPrice()));
        event.setSeatsAvailable(request.seatsAvailable());
        event.setDescription(request.description() == null ? "" : request.description().trim());
        event.setUpdatedAt(Instant.now());
        return eventRepository.save(event);
    }

    @Transactional
    public void deleteEvent(Long eventId) {
        Event event = getEventOrThrow(eventId);
        bookingRepository.deleteByEventId(eventId);
        eventRepository.delete(event);
    }

    @Transactional
    public Event addSeats(Long eventId, int seats) {
        Event event = getEventOrThrow(eventId);
        event.setSeatsAvailable(event.getSeatsAvailable() + seats);
        event.setUpdatedAt(Instant.now());
        return eventRepository.save(event);
    }

    private static boolean hasText(String value) {
        return value != null && !value.trim().isEmpty();
    }

    private static double roundPrice(double value) {
        return Math.round(value * 100.0) / 100.0;
    }

    private static Instant parseDateBound(String raw, boolean isEnd) {
        String clean = raw.trim();
        if (clean.length() == 10 && clean.charAt(4) == '-' && clean.charAt(7) == '-') {
            try {
                LocalDate date = LocalDate.parse(clean);
                LocalTime time = isEnd ? LocalTime.of(23, 59, 59, 999_999_999) : LocalTime.MIDNIGHT;
                return date.atTime(time).toInstant(ZoneOffset.UTC);
            } catch (DateTimeParseException ex) {
                throw new ApiException(
                        HttpStatus.UNPROCESSABLE_ENTITY,
                        "Invalid date format: '" + raw + "'. Use YYYY-MM-DD or ISO datetime."
                );
            }
        }
        try {
            return Instant.parse(clean);
        } catch (DateTimeParseException ex) {
            throw new ApiException(
                    HttpStatus.UNPROCESSABLE_ENTITY,
                    "Invalid datetime format: '" + raw + "'."
            );
        }
    }
}
