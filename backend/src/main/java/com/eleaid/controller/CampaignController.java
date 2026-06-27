package com.eleaid.controller;

import com.eleaid.dto.*;
import com.eleaid.service.CampaignService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/campaigns")
@RequiredArgsConstructor
public class CampaignController {

    private final CampaignService campaignService;

    /** Admin creates a campaign */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CampaignResponse create(@Valid @RequestBody CampaignRequest req) {
        return campaignService.create(req);
    }

    /** Public — campaign page data loaded from Instagram link slug */
    @GetMapping("/{slug}")
    public CampaignResponse getBySlug(@PathVariable String slug) {
        return campaignService.getBySlug(slug);
    }

    /** Internal UUID lookup */
    @GetMapping("/id/{id}")
    public CampaignResponse getById(@PathVariable UUID id) {
        return campaignService.getById(id);
    }

    /** Admin — publish, pause, resume, or close a campaign */
    @PatchMapping("/{id}/status")
    public CampaignResponse updateStatus(@PathVariable UUID id,
                                         @Valid @RequestBody CampaignStatusRequest req) {
        return campaignService.updateStatus(id, req.status());
    }
}
