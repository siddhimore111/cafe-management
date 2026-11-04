package com.ajalkar.cafe.entity;

import jakarta.persistence.*;
import lombok.*;
import com.ajalkar.cafe.entity.enums.TableStatus;

@Entity
@Table(name = "cafe_tables")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CafeTable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long businessId;

    @Column(name = "branch_id")
    @Builder.Default
    private Long branchId = 1L;

    @Column(nullable = false)
    private String tableNumber;

    @Column(nullable = false)
    private Integer seatingCapacity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private TableStatus status = TableStatus.AVAILABLE;

    @Column(nullable = false)
    private String section;

    private Long currentOrderId;
    private String currentOrderNumber;
    private Integer guests;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "merged_into_table_id")
    @com.fasterxml.jackson.annotation.JsonIgnore
    private CafeTable mergedIntoTable;
    
    @Column(length = 500)
    private String note;

    private String time;

    @Version
    private Long version;
}
