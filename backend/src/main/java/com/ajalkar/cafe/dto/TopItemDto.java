package com.ajalkar.cafe.dto;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class TopItemDto {
    private String name;
    private int count;
    private BigDecimal revenue;
}
