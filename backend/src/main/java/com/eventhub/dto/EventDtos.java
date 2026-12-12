package com.eventhub.dto;

import com.eventhub.entity.Event;
import com.eventhub.util.StrictIntegerDeserializer;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import jakarta.validation.constraints.*;

import java.time.Instant;

public final class EventDtos {

    private EventDtos() {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record EventCreateRequest(
            @JsonProperty("event_code")
            @Size(max = 64, message = "Event code must be at most 64 characters.")
            String eventCode,

            @NotBlank(message = "Event name cannot be blank.")
            @Size(max = 200)
            String name,

            @NotBlank(message = "Venue cannot be blank.")
            @Size(max = 200)
            String venue,

            @NotBlank(message = "Category cannot be blank.")
            @Size(max = 80)
            String category,

            @JsonProperty("date_time")
            @NotNull(message = "Event date_time is required.")
            Instant dateTime,

            @JsonProperty("ticket_price")
            @NotNull(message = "ticket_price is required.")
            @DecimalMin(value = "0.0", message = "ticket_price cannot be negative.")
            Double ticketPrice,

            @JsonProperty("seats_available")
            @NotNull(message = "seats_available is required.")
            @Min(value = 0, message = "seats_available cannot be negative.")
            Integer seatsAvailable,

            @Size(max = 2000)
            String description
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record EventUpdateRequest(
            @JsonProperty("event_code")
            @NotBlank(message = "Event code cannot be blank.")
            @Size(max = 64)
            String eventCode,

            @NotBlank(message = "Event name cannot be blank.")
            @Size(max = 200)
            String name,

            @NotBlank(message = "Venue cannot be blank.")
            @Size(max = 200)
            String venue,

            @NotBlank(message = "Category cannot be blank.")
            @Size(max = 80)
            String category,

            @JsonProperty("date_time")
            @NotNull(message = "Event date_time is required.")
            Instant dateTime,

            @JsonProperty("ticket_price")
            @NotNull(message = "ticket_price is required.")
            @DecimalMin(value = "0.0", message = "ticket_price cannot be negative.")
            Double ticketPrice,

            @JsonProperty("seats_available")
            @NotNull(message = "seats_available is required.")
            @Min(value = 0, message = "seats_available cannot be negative.")
            Integer seatsAvailable,

            @Size(max = 2000)
            String description
    ) {}

    public record EventRead(
            Long id,
            @JsonProperty("event_code") String eventCode,
            String name,
            String venue,
            String category,
            @JsonProperty("date_time") Instant dateTime,
            @JsonProperty("ticket_price") Double ticketPrice,
            @JsonProperty("seats_available") Integer seatsAvailable,
            String description,
            @JsonProperty("created_at") Instant createdAt,
            @JsonProperty("updated_at") Instant updatedAt
    ) {
        public static EventRead from(Event event) {
            return new EventRead(
                    event.getId(),
                    event.getEventCode(),
                    event.getName(),
                    event.getVenue(),
                    event.getCategory(),
                    event.getDateTime(),
                    event.getTicketPrice(),
                    event.getSeatsAvailable(),
                    event.getDescription(),
                    event.getCreatedAt(),
                    event.getUpdatedAt()
            );
        }
    }

    public record EventCodeResponse(@JsonProperty("event_code") String eventCode) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record AddSeatsRequest(
            @NotNull(message = "seats is required.")
            @Min(value = 1, message = "seats must be at least 1.")
            @Max(value = 100000, message = "seats must be at most 100000.")
            @JsonDeserialize(using = StrictIntegerDeserializer.class)
            Integer seats
    ) {}
}
