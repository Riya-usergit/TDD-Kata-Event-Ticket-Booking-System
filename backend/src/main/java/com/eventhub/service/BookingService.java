package com.eventhub.service;

import com.eventhub.entity.Booking;
import com.eventhub.entity.Event;
import com.eventhub.entity.User;
import com.eventhub.exception.ApiException;
import com.eventhub.repository.BookingRepository;
import com.eventhub.repository.EventRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final EventRepository eventRepository;
    private final EventService eventService;

    public BookingService(
            BookingRepository bookingRepository,
            EventRepository eventRepository,
            EventService eventService
    ) {
        this.bookingRepository = bookingRepository;
        this.eventRepository = eventRepository;
        this.eventService = eventService;
    }

    @Transactional
    public Booking bookTickets(User user, Long eventId, int tickets) {
        Event event = eventService.getEventOrThrow(eventId);
        Instant now = Instant.now();

        if (!event.getDateTime().isAfter(now)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot book tickets for an event that has already started or passed."
            );
        }

        if (tickets > event.getSeatsAvailable()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Not enough seats available. Only " + event.getSeatsAvailable() + " seat(s) left."
            );
        }

        int updatedRows = eventRepository.decrementSeatsAtomically(eventId, tickets, now);
        if (updatedRows == 0) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Not enough seats available to complete this booking."
            );
        }

        double totalPrice = Math.round(event.getTicketPrice() * tickets * 100.0) / 100.0;
        Booking booking = new Booking();
        booking.setUser(user);
        booking.setEvent(event);
        booking.setTickets(tickets);
        booking.setTotalPrice(totalPrice);
        booking.setBookedAt(now);
        booking.setStatus("confirmed");
        return bookingRepository.save(booking);
    }

    public List<Booking> listUserBookings(Long userId) {
        return bookingRepository.findByUserIdOrderByBookedAtDescIdDesc(userId);
    }

    @Transactional
    public Booking cancelBooking(User user, Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "Booking with id " + bookingId + " not found."
                ));

        if (!booking.getUser().getId().equals(user.getId())) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "You can only cancel bookings that you created."
            );
        }

        if ("cancelled".equals(booking.getStatus())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Booking is already cancelled.");
        }

        Instant now = Instant.now();
        Event event = booking.getEvent();
        if (!event.getDateTime().isAfter(now)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot cancel a booking after the event has already started."
            );
        }

        booking.setStatus("cancelled");
        booking.setCancelledAt(now);
        event.setSeatsAvailable(event.getSeatsAvailable() + booking.getTickets());
        event.setUpdatedAt(now);
        eventRepository.save(event);
        return bookingRepository.save(booking);
    }
}
