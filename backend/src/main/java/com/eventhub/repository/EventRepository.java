package com.eventhub.repository;

import com.eventhub.entity.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface EventRepository extends JpaRepository<Event, Long>, JpaSpecificationExecutor<Event> {

    Optional<Event> findByEventCodeIgnoreCase(String eventCode);

    Optional<Event> findByEventCodeIgnoreCaseAndIdNot(String eventCode, Long id);

    List<Event> findByDateTimeAfterOrderByDateTimeAscIdAsc(Instant now);

    List<Event> findAllByOrderByDateTimeAscIdAsc();

    @Modifying
    @Query("UPDATE Event e SET e.seatsAvailable = e.seatsAvailable - :tickets, e.updatedAt = :now "
            + "WHERE e.id = :id AND e.seatsAvailable >= :tickets")
    int decrementSeatsAtomically(
            @Param("id") Long id,
            @Param("tickets") int tickets,
            @Param("now") Instant now
    );
}
