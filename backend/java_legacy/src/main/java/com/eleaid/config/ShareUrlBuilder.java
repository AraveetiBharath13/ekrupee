package com.eleaid.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Builds public share links from {@code eleaid.share-base-url}.
 * Donation cards: {base}/d/{token}
 * Achievement cards: {base}/a/{token}
 */
@Component
public class ShareUrlBuilder {

    private final String baseUrl;

    public ShareUrlBuilder(@Value("${eleaid.share-base-url}") String baseUrl) {
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
    }

    public String donationCardUrl(String shareToken) {
        return baseUrl + "/d/" + shareToken;
    }

    public String achievementCardUrl(String shareToken) {
        return baseUrl + "/a/" + shareToken;
    }
}
