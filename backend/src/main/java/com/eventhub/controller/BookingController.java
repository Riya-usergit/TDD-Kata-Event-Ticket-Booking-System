package com.eventhub.controller;

import com.eventhub.dto.BookingDtos.BookingCreateRequest;
import com.eventhub.dto.BookingDtos.BookingRead;
import com.eventhub.security.UserPrincipal;
import com.eventhub.service.BookingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping("/events/{eventId}/book")
    @ResponseStatus(HttpStatus.CREATED)
    public BookingRead bookTickets(
            @PathVariable Long eventId,
            @Valid @RequestBody BookingCreateRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return BookingRead.from(bookingService.bookTickets(principal.getUser(), eventId, request.tickets()));
    }

    @GetMapping("/bookings/me")
    public List<BookingRead> getMyBookings(@AuthenticationPrincipal UserPrincipal principal) {
        return bookingService.listUserBookings(principal.getId()).stream()
                .map(BookingRead::from)
                .toList();
    }

    @PostMapping("/bookings/{bookingId}/cancel")
    public BookingRead cancelBooking(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return BookingRead.from(bookingService.cancelBooking(principal.getUser(), bookingId));
    }
}
