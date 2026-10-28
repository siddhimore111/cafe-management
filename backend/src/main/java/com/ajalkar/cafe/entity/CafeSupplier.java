package com.ajalkar.cafe.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "cafe_suppliers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafeSupplier {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    @Builder.Default
    private Long businessId = 1L;

    @Column(nullable = false)
    private String name;

    private String contact;
    private String phone;
    private String email;
    private String category;

    @Builder.Default
    private String status = "Active";

    private String gstin;
    private String state;
    private String stateCode;

    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
