package com.jai.service;

import java.util.List;

import com.jai.model.Notification;
import com.jai.model.Order;
import com.jai.model.Restaurant;
import com.jai.model.User;

public interface NotificationService {
	
	public Notification sendOrderStatusNotification(Order order);
	public void sendRestaurantNotification(Restaurant restaurant, String message);
	public void sendPromotionalNotification(User user, String message);
	
	public List<Notification> findUsersNotification(Long userId);

}
