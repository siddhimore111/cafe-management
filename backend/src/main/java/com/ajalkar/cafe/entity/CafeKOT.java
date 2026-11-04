package com.ajalkar.cafe.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import com.ajalkar.cafe.entity.enums.KotStatus;
import com.ajalkar.cafe.entity.enums.OrderType;
import com.ajalkar.cafe.entity.enums.KotPriority;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "cafe_kots")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafeKOT {

    @Id
    @Column(length = 50)
    private String id; // Use string for KOT ID as defined in frontend (e.g., KOT-1234)

    @Column(name = "business_id", nullable = false)
    @Builder.Default
    private Long businessId = 1L;

    @Column(name = "branch_id")
    @Builder.Default
    private Long branchId = 1L;

    @Column(nullable = false, unique = true)
    private String kotNumber;

    @Column(nullable = false)
    private Long orderId;

    @Column(nullable = false)
    private String orderNumber;

    private Long tableId;
    private String tableNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrderType orderType; // DINE_IN, TAKEAWAY, DELIVERY

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private KotStatus status; // PENDING, PREPARING, READY, SERVED, CANCELLED

    @Enumerated(EnumType.STRING)
    private KotPriority priority; // HIGH, MEDIUM, LOW

    @OneToMany(mappedBy = "kot", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Builder.Default
    private List<CafeKOTItem> items = new ArrayList<>();

    @Column(length = 500)
    private String notes;

    private String station;

    private String customerName;
    private String customerPhone;

    @Column(length = 500)
    private String deliveryAddress;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime servedAt;

    public void addItem(CafeKOTItem item) {
        items.add(item);
        item.setKot(this);
    }

    public void removeItem(CafeKOTItem item) {
        items.remove(item);
        item.setKot(null);
    }
}
