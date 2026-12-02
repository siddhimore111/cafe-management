package com.ajalkar.cafe.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "cafe_menu_items")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafeMenuItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long businessId;

    private Long branchId;

    @Column(nullable = false)
    private String categoryName;

    @Column(nullable = false)
    private String itemName;

    @Column(length = 1000)
    private String description;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Column(nullable = false)
    @Builder.Default
    private Boolean vegetarian = true;

    private Integer preparationTimeMins;

    @Column(nullable = false)
    @Builder.Default
    private Boolean available = true;

    @Column(columnDefinition = "NVARCHAR(MAX)")
    private String image;

    @Column(length = 20)
    @Builder.Default
    private String hsnCode = "996331";

    @Column(length = 255)
    private String hsnDescription;

    @Column(precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal taxRate = new BigDecimal("5.00");

    @Column(length = 50)
    @Builder.Default
    private String taxPreference = "TAXABLE";

    @Builder.Default
    private Boolean taxInclusive = false;

    @Column(columnDefinition = "NVARCHAR(MAX)")
    private String customizations;
}
