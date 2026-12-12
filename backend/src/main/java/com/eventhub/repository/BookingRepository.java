package com.eventhub.repository;

import com.eventhub.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    List<Booking> findByUserIdOrderByBookedAtDescIdDesc(Long userId);
    void deleteByEventId(Long eventId);
}
