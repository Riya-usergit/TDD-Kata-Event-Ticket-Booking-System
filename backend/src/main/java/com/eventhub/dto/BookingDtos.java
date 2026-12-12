package com.eventhub.dto;

import com.eventhub.entity.Booking;
import com.eventhub.entity.Event;
import com.eventhub.util.StrictIntegerDeserializer;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;

public final class BookingDtos {

    private BookingDtos() {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record BookingCreateRequest(
            @NotNull(message = "tickets is required.")
            @Min(value = 1, message = "tickets must be at least 1.")
            @Max(value = 10000, message = "tickets must be at most 10000.")
            @JsonDeserialize(using = StrictIntegerDeserializer.class)
            Integer tickets
    ) {}

    public record BookingEventSummary(
            Long id,
            @JsonProperty("event_code") String eventCode,
            String name,
            String venue,
            String category,
            @JsonProperty("date_time") Instant dateTime,
            @JsonProperty("ticket_price") Double ticketPrice
    ) {
        public static BookingEventSummary from(Event event) {
            return new BookingEventSummary(
                    event.getId(),
                    event.getEventCode(),
                    event.getName(),
                    event.getVenue(),
                    event.getCategory(),
                    event.getDateTime(),
                    event.getTicketPrice()
            );
        }
    }

    public record BookingRead(
            Long id,
            @JsonProperty("user_id") Long userId,
            @JsonProperty("event_id") Long eventId,
            Integer tickets,
            @JsonProperty("total_price") Double totalPrice,
            @JsonProperty("booked_at") Instant bookedAt,
            String status,
            @JsonProperty("cancelled_at") Instant cancelledAt,
            BookingEventSummary event
    ) {
        public static BookingRead from(Booking booking) {
            return new BookingRead(
                    booking.getId(),
                    booking.getUser().getId(),
                    booking.getEvent().getId(),
                    booking.getTickets(),
                    booking.getTotalPrice(),
                    booking.getBookedAt(),
                    booking.getStatus(),
                    booking.getCancelledAt(),
                    BookingEventSummary.from(booking.getEvent())
            );
        }
    }
}
