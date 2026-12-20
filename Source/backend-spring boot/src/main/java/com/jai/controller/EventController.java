
package com.jai.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.jai.Exception.RestaurantException;
import com.jai.model.Events;
import com.jai.response.ApiResponse;
import com.jai.service.EventsService;

@RestController
@RequestMapping("/api")
public class EventController {

    private final EventsService eventService;

    public EventController(EventsService eventService) {
        this.eventService = eventService;
    }

    @PostMapping("/admin/events/restaurant/{restaurantId}")
    public ResponseEntity<Events> createEvents(
            @RequestBody Events event,
            @PathVariable Long restaurantId) throws RestaurantException {

        Events createdEvents =
                eventService.createEvent(event, restaurantId);

        return new ResponseEntity<>(createdEvents, HttpStatus.CREATED);
    }

    @GetMapping("/events")
    public ResponseEntity<List<Events>> findAllEvents() {

        List<Events> events = eventService.findAllEvent();

        return ResponseEntity.ok(events);
    }

    @GetMapping("/admin/events/restaurant/{restaurantId}")
    public ResponseEntity<List<Events>> findRestaurantsEvents(
            @PathVariable Long restaurantId) {

        List<Events> events =
                eventService.findRestaurantsEvent(restaurantId);

        return ResponseEntity.ok(events);
    }

    @DeleteMapping("/admin/events/{id}")
    public ResponseEntity<ApiResponse> deleteEvents(
            @PathVariable Long id) throws Exception {

        eventService.deleteEvent(id);

        ApiResponse response =
                new ApiResponse("Events Deleted", true);

        return ResponseEntity.ok(response);
    }
}
