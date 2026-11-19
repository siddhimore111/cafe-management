package com.ajalkar.cafe.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "cafe_kot_items")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafeKOTItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @com.fasterxml.jackson.annotation.JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "kot_id", nullable = false)
    private CafeKOT kot;

    private Long menuItemId;

    @Column(nullable = false)
    private String itemName;

    @Column(nullable = false)
    private Integer quantity;

    @Column(length = 255)
    private String notes;

    private String variant;
    
    private String image;
}
