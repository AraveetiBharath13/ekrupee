package com.eleaid.controller;

import com.eleaid.dto.*;
import com.eleaid.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/campaigns/{campaignId}/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    /** Donor submits Rs.1 / Rs.2 — creates PENDING payment */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse initiate(@PathVariable UUID campaignId,
                                    @Valid @RequestBody DonateRequest req) {
        return paymentService.initiate(campaignId, req);
    }

    /** Poll payment status after gateway redirect */
    @GetMapping("/{paymentId}")
    public PaymentResponse getById(@PathVariable UUID campaignId,
                                   @PathVariable UUID paymentId) {
        return paymentService.getById(paymentId);
    }
}
