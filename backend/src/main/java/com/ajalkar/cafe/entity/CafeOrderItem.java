package com.ajalkar.cafe.entity;

import jakarta.persistence.*;
import lombok.*;
import com.ajalkar.cafe.entity.enums.OrderItemStatus;

import java.math.BigDecimal;

@Entity
@Table(name = "cafe_order_items")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafeOrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @com.fasterxml.jackson.annotation.JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private CafeOrder order;

    private Long menuItemId;

    @Column(nullable = false)
    private String itemName;

    @Column(nullable = false)
    private Integer quantity;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal unitPrice;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal totalPrice;

    @Column(length = 255)
    private String specialInstructions;

    @Column(length = 255)
    private String notes;

    private String variant;

    private String kotId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private OrderItemStatus status = OrderItemStatus.PENDING; // PENDING, PREPARING, READY, SERVED

    @Column(length = 20)
    private String hsnCode;

    @Column(precision = 5, scale = 2)
    private BigDecimal taxRate;

    @Column(precision = 10, scale = 2)
    private BigDecimal taxableAmount;

    @Column(precision = 10, scale = 2)
    private BigDecimal cgstAmount;

    @Column(precision = 10, scale = 2)
    private BigDecimal sgstAmount;

    @Column(precision = 10, scale = 2)
    private BigDecimal igstAmount;
}
