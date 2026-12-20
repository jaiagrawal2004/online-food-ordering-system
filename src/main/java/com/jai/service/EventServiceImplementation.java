
package com.jai.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.jai.Exception.RestaurantException;
import com.jai.model.Events;
import com.jai.model.Restaurant;
import com.jai.repository.EventRepository;

@Service
public class EventServiceImplementation implements EventsService {

    private final EventRepository eventRepository;
    private final RestaurantService restaurantService;

    public EventServiceImplementation(
            EventRepository eventRepository,
            RestaurantService restaurantService) {
        this.eventRepository = eventRepository;
        this.restaurantService = restaurantService;
    }

    @Override
    public Events createEvent(Events event, Long restaurantId)
            throws RestaurantException {

        Restaurant restaurant =
                restaurantService.findRestaurantById(restaurantId);

        Events createdEvent = new Events();
        createdEvent.setRestaurant(restaurant);
        createdEvent.setImage(event.getImage());
        createdEvent.setStartedAt(event.getStartedAt());
        createdEvent.setEndsAt(event.getEndsAt());
        createdEvent.setLocation(event.getLocation());
        createdEvent.setName(event.getName());

        return eventRepository.save(createdEvent);
    }

    @Override
    public List<Events> findAllEvent() {
        return eventRepository.findAll();
    }

    @Override
    public List<Events> findRestaurantsEvent(Long id) {
        return eventRepository.findEventsByRestaurantId(id);
    }

    @Override
    public void deleteEvent(Long id) throws Exception {
        Events event = findById(id);
        eventRepository.delete(event);
    }

    @Override
    public Events findById(Long id) throws Exception {
        return eventRepository.findById(id)
                .orElseThrow(() ->
                        new Exception("Event not found with id: " + id));
    }
}
