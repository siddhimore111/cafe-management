package com.ajalkar.cafe.platform.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "plan_features")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PlanFeature {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "plan_id", nullable = false)
    private Long planId;

    @Column(name = "module_id", nullable = false)
    private Long moduleId;

    @Builder.Default
    @Column(name = "allowed_permissions", nullable = false, length = 150)
    private String allowedPermissions = "VIEW,CREATE,UPDATE,DELETE,EXPORT,MANAGE";

    @Column(name = "feature_limit_json", columnDefinition = "NVARCHAR(MAX)")
    private String featureLimitJson;

    @Builder.Default
    @Column(nullable = false)
    private Boolean active = true;
}
