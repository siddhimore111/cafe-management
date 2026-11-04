package com.ajalkar.cafe.entity;

import jakarta.persistence.*;
import lombok.*;
import com.ajalkar.cafe.entity.enums.OrderStatus;
import com.ajalkar.cafe.entity.enums.OrderType;
import com.ajalkar.cafe.entity.enums.PaymentMethod;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "cafe_orders")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafeOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long businessId;

    @Column(name = "branch_id")
    @Builder.Default
    private Long branchId = 1L;

    private Long tableId;
    private String tableNumber;

    @Column(nullable = false, unique = true)
    private String orderNumber;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private OrderType orderType; // DINE_IN, TAKEAWAY, DELIVERY

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrderStatus status;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal subtotal;

    @Column(precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal taxAmount = BigDecimal.ZERO;

    @Column(precision = 10, scale = 2)
    private BigDecimal taxableAmount;

    @Column(precision = 10, scale = 2)
    private BigDecimal cgstAmount;

    @Column(precision = 10, scale = 2)
    private BigDecimal sgstAmount;

    @Column(precision = 10, scale = 2)
    private BigDecimal igstAmount;

    @Column(length = 50)
    private String registrationType;

    @Column(length = 100)
    private String placeOfSupply;

    @Column(length = 50)
    private String customerGstin;

    @Column(precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @Column(precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal serviceChargeAmount = BigDecimal.ZERO;

    @Column(precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal roundOffAmount = BigDecimal.ZERO;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal totalAmount;

    @Column(length = 500)
    private String notes;

    private String customerName;
    private String customerPhone;

    @Column(length = 500)
    private String deliveryAddress;

    private String billId;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Builder.Default
    private List<CafeOrderItem> items = new ArrayList<>();

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    @Enumerated(EnumType.STRING)
    private PaymentMethod paymentMethod;

    @Version
    private Long version;
    
    public void addItem(CafeOrderItem item) {
        items.add(item);
        item.setOrder(this);
    }

    public void removeItem(CafeOrderItem item) {
        items.remove(item);
        item.setOrder(null);
    }
}
