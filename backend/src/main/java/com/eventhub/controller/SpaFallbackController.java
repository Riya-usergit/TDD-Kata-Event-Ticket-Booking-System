package com.eventhub.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Forwards non-API SPA routes to index.html when the React bundle is packaged in static/.
 */
@Controller
public class SpaFallbackController {

    @GetMapping({"/", "/my-bookings", "/admin"})
    public String forwardSpa() {
        return "forward:/index.html";
    }
}
