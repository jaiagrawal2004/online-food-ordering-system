
package com.jai.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.jai.model.DeliveryAssignment;

public interface DeliveryAssignmentRepository
        extends JpaRepository<DeliveryAssignment, Long> {

    // Delivery partner ke assigned orders
    List<DeliveryAssignment>
    findByDeliveryPartner_IdOrderByAssignedAtDesc(Long deliveryPartnerId);

    // Order ki delivery assignment
    Optional<DeliveryAssignment> findByOrder_Id(Long orderId);

    // Check whether order is already assigned
    boolean existsByOrder_Id(Long orderId);
}
