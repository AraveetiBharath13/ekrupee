package com.eleaid.controller;

import com.eleaid.service.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import java.util.UUID;

/**
 * Payment gateway webhook endpoint.
 * In production: verify Razorpay/PhonePe signature before processing.
 */
@RestController
@RequestMapping("/api/v1/webhooks")
@RequiredArgsConstructor
public class WebhookController {

    private final PaymentService paymentService;

    @PostMapping("/payment/confirm")
    public Map<String, String> confirmPayment(@RequestBody Map<String, String> payload) {
        UUID paymentId = UUID.fromString(payload.get("paymentId"));
        String paymentRef = payload.get("paymentRef");
        // TODO: verify gateway signature here before trusting payload
        paymentService.confirm(paymentId, paymentRef);
        return Map.of("status", "ok");
    }
}
