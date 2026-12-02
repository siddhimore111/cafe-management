package com.ajalkar.cafe.platform.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Data
@Configuration
@ConfigurationProperties(prefix = "app")
public class PlatformProperties {
    private String encryptionKey = "ajalkar_cafe_platform_aes_secret_32b";
    private SuperAdminBootstrap superadmin = new SuperAdminBootstrap();
    private RazorpayConfig razorpay = new RazorpayConfig();

    @Data
    public static class SuperAdminBootstrap {
        private String bootstrapEmail = "superadmin@ajalkar.com";
        private String bootstrapUsername = "superadmin";
        private String bootstrapPassword = "SuperAdmin@2026!";
        private String bootstrapName = "Platform Super Admin";
    }

    @Data
    public static class RazorpayConfig {
        private String keyId = "";
        private String keySecret = "";
        private String webhookSecret = "";
    }
}
