package com.eventhub.config;

import com.eventhub.entity.Event;
import com.eventhub.entity.User;
import com.eventhub.repository.EventRepository;
import com.eventhub.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Component
public class SeedDataRunner implements CommandLineRunner {

    private final AppProperties props;
    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final PasswordEncoder passwordEncoder;

    public SeedDataRunner(
            AppProperties props,
            UserRepository userRepository,
            EventRepository eventRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.props = props;
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (!props.seedOnStartup()) {
            return;
        }
        seedInitialData();
    }

    public void seedInitialData() {
        String adminEmail = props.defaultAdminEmail().trim().toLowerCase();
        if (userRepository.findByEmailIgnoreCase(adminEmail).isEmpty()) {
            userRepository.save(new User(
                    props.defaultAdminName(),
                    adminEmail,
                    passwordEncoder.encode(props.defaultAdminPassword()),
                    "admin"
            ));
        }

        if (userRepository.findByEmailIgnoreCase("demo@eventhub.com").isEmpty()) {
            userRepository.save(new User(
                    "Alex Rivera",
                    "demo@eventhub.com",
                    passwordEncoder.encode("User@123"),
                    "user"
            ));
        }

        if (eventRepository.count() == 0) {
            Instant now = Instant.now();
            List<Event> samples = List.of(
                    buildEvent("EVT-CON-101", "Neon Horizons Synthwave Tour", "O2 Apollo Arena", "concert",
                            now.plus(7, ChronoUnit.DAYS).plus(3, ChronoUnit.HOURS), 68.0, 120,
                            "An immersive audio-visual live synthwave showcase with full lighting rig."),
                    buildEvent("EVT-TECH-202", "Cloud & AI Systems Summit 2027", "Metro Convention Center", "conference",
                            now.plus(14, ChronoUnit.DAYS).plus(1, ChronoUnit.HOURS), 149.0, 85,
                            "Full-day engineering conference on distributed systems, TDD, and applied AI."),
                    buildEvent("EVT-SPT-303", "Premier City Derby Finals", "Riverside National Stadium", "sports",
                            now.plus(21, ChronoUnit.DAYS).plus(5, ChronoUnit.HOURS), 95.5, 4,
                            "Championship final match under the floodlights. Limited seats remaining!"),
                    buildEvent("EVT-THT-404", "The Glass Orchestra", "Royal Lyric Theatre", "theatre",
                            now.plus(28, ChronoUnit.DAYS).plus(2, ChronoUnit.HOURS), 54.0, 60,
                            "Critically acclaimed contemporary drama with live chamber accompaniment."),
                    buildEvent("EVT-CON-505", "Midnight Acoustic Sessions", "Blue Note Jazz Hall", "concert",
                            now.plus(35, ChronoUnit.DAYS).plus(4, ChronoUnit.HOURS), 42.0, 0,
                            "Intimate acoustic evening featuring emerging indie and jazz vocalists."),
                    buildEvent("EVT-CONF-606", "DesignCraft Frontend Workshop", "Foundry Innovation Hub", "conference",
                            now.plus(42, ChronoUnit.DAYS), 79.0, 45,
                            "Hands-on workshop covering accessible UI architecture and design systems.")
            );
            eventRepository.saveAll(samples);
        }
    }

    private static Event buildEvent(
            String code,
            String name,
            String venue,
            String category,
            Instant dateTime,
            double price,
            int seats,
            String description
    ) {
        Event e = new Event();
        e.setEventCode(code);
        e.setName(name);
        e.setVenue(venue);
        e.setCategory(category);
        e.setDateTime(dateTime);
        e.setTicketPrice(price);
        e.setSeatsAvailable(seats);
        e.setDescription(description);
        return e;
    }
}
