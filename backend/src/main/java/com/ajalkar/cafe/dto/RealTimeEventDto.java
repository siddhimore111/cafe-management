package com.ajalkar.cafe.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RealTimeEventDto {
    private String eventType; // BILL_CREATED, BILL_UPDATED, ORDER_CREATED, ORDER_UPDATED, MENU_UPDATED, EXPENSE_CREATED, EXPENSE_DELETED, PAYMENT_RECORDED, BRANCH_UPDATED, BRANCH_STATUS_CHANGED
    private Long businessId;
    private Long branchId;
    private String branchName;
    private String entityId;
    private String action; // CREATE, UPDATE, DELETE, STATUS_CHANGE
    private Long timestamp;
    private String message;
    private Object payload;
}
