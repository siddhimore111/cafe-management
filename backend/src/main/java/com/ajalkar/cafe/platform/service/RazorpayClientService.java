package com.ajalkar.cafe.platform.service;

import com.ajalkar.cafe.platform.config.PlatformProperties;
import com.ajalkar.cafe.platform.entity.PlatformSetting;
import com.ajalkar.cafe.platform.repository.PlatformSettingRepository;
import com.ajalkar.cafe.platform.security.AesEncryptionService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class RazorpayClientService {

    private final PlatformSettingRepository settingRepository;
    private final PlatformProperties platformProperties;
    private final AesEncryptionService aesEncryptionService;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public String getKeyId() {
        String dbVal = getSettingPlain("payment.razorpay_key_id");
        return (dbVal != null && !dbVal.isBlank()) ? dbVal : platformProperties.getRazorpay().getKeyId();
    }

    public String getKeySecret() {
        String dbVal = getSettingDecrypted("payment.razorpay_key_secret");
        return (dbVal != null && !dbVal.isBlank()) ? dbVal : platformProperties.getRazorpay().getKeySecret();
    }

    public String getWebhookSecret() {
        String dbVal = getSettingDecrypted("payment.razorpay_webhook_secret");
        return (dbVal != null && !dbVal.isBlank()) ? dbVal : platformProperties.getRazorpay().getWebhookSecret();
    }

    public String createOrder(long amountInPaise, String currency, String receiptRef, Map<String, Object> notes) {
        String keyId = getKeyId();
        String keySecret = getKeySecret();
        if (keyId == null || keyId.isBlank() || keySecret == null || keySecret.isBlank()) {
            throw new IllegalStateException("Razorpay API credentials are not configured in Platform Settings or environment variables.");
        }
        try {
            String body = objectMapper.writeValueAsString(Map.of(
                    "amount", amountInPaise,
                    "currency", currency,
                    "receipt", receiptRef,
                    "notes", notes
            ));
            String auth = Base64.getEncoder().encodeToString((keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.razorpay.com/v1/orders"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Basic " + auth)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
                throw new IllegalStateException("Razorpay order creation failed (" + resp.statusCode() + "): " + resp.body());
            }
            JsonNode json = objectMapper.readTree(resp.body());
            return json.get("id").asText();
        } catch (IllegalStateException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to create Razorpay order: " + ex.getMessage(), ex);
        }
    }

    public String createRefund(String gatewayPaymentId, BigDecimal amountInRupees, String reason) {
        String keyId = getKeyId();
        String keySecret = getKeySecret();
        if (keyId == null || keyId.isBlank() || keySecret == null || keySecret.isBlank()) {
            throw new IllegalStateException("Razorpay API credentials are not configured in Platform Settings or environment variables.");
        }
        try {
            long paise = amountInRupees.multiply(new BigDecimal("100")).longValue();
            String body = objectMapper.writeValueAsString(Map.of(
                    "amount", paise,
                    "notes", Map.of("reason", reason != null ? reason : "Super Admin Refund")
            ));
            String auth = Base64.getEncoder().encodeToString((keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.razorpay.com/v1/payments/" + gatewayPaymentId + "/refund"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Basic " + auth)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
                throw new IllegalStateException("Razorpay refund failed (" + resp.statusCode() + "): " + resp.body());
            }
            JsonNode json = objectMapper.readTree(resp.body());
            return json.get("id").asText();
        } catch (IllegalStateException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to process Razorpay refund: " + ex.getMessage(), ex);
        }
    }

    public boolean verifyPaymentSignature(String orderId, String paymentId, String signature) {
        String secret = getKeySecret();
        if (secret == null || secret.isBlank()) return false;
        String payload = orderId + "|" + paymentId;
        return constantTimeHexEquals(hmacSha256Hex(payload, secret), signature);
    }

    public boolean verifyWebhookSignature(String rawPayload, String headerSignature) {
        String secret = getWebhookSecret();
        if (secret == null || secret.isBlank() || headerSignature == null || headerSignature.isBlank()) {
            return false;
        }
        return constantTimeHexEquals(hmacSha256Hex(rawPayload, secret), headerSignature);
    }

    public String hmacSha256Hex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] bytes = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(bytes.length * 2);
            for (byte b : bytes) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception ex) {
            throw new IllegalStateException("HMAC calculation failed", ex);
        }
    }

    private boolean constantTimeHexEquals(String expected, String actual) {
        if (expected == null || actual == null) return false;
        return MessageDigest.isEqual(
                expected.toLowerCase().getBytes(StandardCharsets.UTF_8),
                actual.trim().toLowerCase().getBytes(StandardCharsets.UTF_8)
        );
    }

    private String getSettingPlain(String key) {
        return settingRepository.findBySettingKey(key).map(PlatformSetting::getSettingValue).orElse(null);
    }

    private String getSettingDecrypted(String key) {
        return settingRepository.findBySettingKey(key)
                .map(s -> {
                    if (s.getSettingValue() == null || s.getSettingValue().isBlank()) return null;
                    return Boolean.TRUE.equals(s.getIsEncrypted())
                            ? aesEncryptionService.decrypt(s.getSettingValue())
                            : s.getSettingValue();
                }).orElse(null);
    }
}
