package com.ajalkar.cafe.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Data
@Configuration
@ConfigurationProperties(prefix = "app")
public class AppProperties {
    private Double gstRate = 5.0;
    private String frontendUrl;
    private String integrationSecret;
    private boolean seedDemoData = false;
    
    
    
    

    @Data
    public static class WebhookProperties {
        private String webhookSecret;
    }
}
