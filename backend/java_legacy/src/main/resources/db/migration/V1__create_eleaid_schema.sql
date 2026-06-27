-- ═══════════════════════════════════════════════════════════════
-- EleAid micro-donation platform — V1 final schema
-- Tables: campaign, donor, payment, donation_card,
--         campaign_update, achievement_card
-- ═══════════════════════════════════════════════════════════════

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ───────────────────────────────────────────────────────────────
-- 1. CAMPAIGN
-- ───────────────────────────────────────────────────────────────
CREATE TABLE campaign (
    id                    UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    slug                  VARCHAR(100) NOT NULL UNIQUE,
    title                 VARCHAR(200) NOT NULL,
    patient_name          VARCHAR(100) NOT NULL,
    patient_age           INT          CHECK (patient_age BETWEEN 0 AND 120),
    hospital_name         VARCHAR(200),
    story                 TEXT         NOT NULL,
    image_url             VARCHAR(500),
    target_amount_paise   BIGINT       NOT NULL CHECK (target_amount_paise > 0),
    collected_paise       BIGINT       NOT NULL DEFAULT 0 CHECK (collected_paise >= 0),
    deadline_at           TIMESTAMPTZ,
    status                VARCHAR(20)  NOT NULL DEFAULT 'DRAFT'
                              CHECK (status IN ('DRAFT','ACTIVE','PAUSED','COMPLETED')),
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_campaign_slug     ON campaign (slug);
CREATE INDEX idx_campaign_status   ON campaign (status);
CREATE INDEX idx_campaign_deadline ON campaign (deadline_at) WHERE deadline_at IS NOT NULL;

-- ───────────────────────────────────────────────────────────────
-- 2. DONOR
-- ───────────────────────────────────────────────────────────────
CREATE TABLE donor (
    id                   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name                 VARCHAR(100) NOT NULL,
    phone_encrypted      TEXT         NOT NULL,
    phone_hash           VARCHAR(64)  NOT NULL UNIQUE,
    whatsapp_opted_in    BOOLEAN      NOT NULL DEFAULT FALSE,
    phone_verified       BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_donor_phone_hash ON donor (phone_hash);

-- ───────────────────────────────────────────────────────────────
-- 3. PAYMENT
-- ───────────────────────────────────────────────────────────────
CREATE TABLE payment (
    id                       UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id              UUID         NOT NULL REFERENCES campaign (id) ON DELETE RESTRICT,
    donor_id                 UUID                  REFERENCES donor (id) ON DELETE SET NULL,
    referred_by_payment_id   UUID                  REFERENCES payment (id) ON DELETE SET NULL,
    donor_name               VARCHAR(100) NOT NULL,
    amount_paise             BIGINT       NOT NULL CHECK (amount_paise IN (100, 200)),
    payment_ref              VARCHAR(200),
    status                   VARCHAR(20)  NOT NULL DEFAULT 'PENDING'
                                 CHECK (status IN ('PENDING','SUCCESS','FAILED','REFUNDED')),
    donor_sequence           INT,
    donated_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payment_campaign  ON payment (campaign_id);
CREATE INDEX idx_payment_donor     ON payment (donor_id);
CREATE INDEX idx_payment_referrer  ON payment (referred_by_payment_id);
CREATE INDEX idx_payment_status    ON payment (status);
CREATE INDEX idx_payment_donated   ON payment (donated_at);

-- ───────────────────────────────────────────────────────────────
-- 4. DONATION_CARD
-- ───────────────────────────────────────────────────────────────
CREATE TABLE donation_card (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id      UUID        NOT NULL UNIQUE REFERENCES payment (id) ON DELETE CASCADE,
    card_image_url  VARCHAR(500),
    share_token     VARCHAR(32) NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
    share_count     INT         NOT NULL DEFAULT 0 CHECK (share_count >= 0),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_donation_card_token ON donation_card (share_token);

-- ───────────────────────────────────────────────────────────────
-- 5. CAMPAIGN_UPDATE
-- ───────────────────────────────────────────────────────────────
CREATE TABLE campaign_update (
    id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id    UUID        NOT NULL REFERENCES campaign (id) ON DELETE CASCADE,
    message        TEXT        NOT NULL,
    type           VARCHAR(20) NOT NULL DEFAULT 'MANUAL'
                       CHECK (type IN ('MILESTONE','MANUAL','AUTO','DEADLINE_REMINDER')),
    milestone_pct  INT         CHECK (milestone_pct IN (25, 50, 75, 100)),
    sent_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_campaign_update_campaign ON campaign_update (campaign_id);

-- ───────────────────────────────────────────────────────────────
-- 6. ACHIEVEMENT_CARD
-- ───────────────────────────────────────────────────────────────
CREATE TABLE achievement_card (
    id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_update_id  UUID        NOT NULL UNIQUE REFERENCES campaign_update (id) ON DELETE CASCADE,
    card_image_url      VARCHAR(500),
    share_token         VARCHAR(32) NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
    total_share_count   INT         NOT NULL DEFAULT 0 CHECK (total_share_count >= 0),
    broadcast_status    VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                            CHECK (broadcast_status IN ('PENDING','SENT','PARTIAL','FAILED')),
    broadcasted_at      TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_achievement_card_token ON achievement_card (share_token);

-- ───────────────────────────────────────────────────────────────
-- TRIGGER: auto-update campaign.updated_at
-- ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_campaign_updated_at
    BEFORE UPDATE ON campaign
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ───────────────────────────────────────────────────────────────
-- TRIGGER: assign donor_sequence on payment SUCCESS
-- "You were donor #342" — auto-assigned, no app code needed
-- ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION assign_donor_sequence()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'SUCCESS' AND OLD.status = 'PENDING' THEN
        NEW.donor_sequence := (
            SELECT COUNT(*) + 1
            FROM payment
            WHERE campaign_id = NEW.campaign_id
              AND status = 'SUCCESS'
              AND id != NEW.id
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_assign_donor_sequence
    BEFORE UPDATE ON payment
    FOR EACH ROW EXECUTE FUNCTION assign_donor_sequence();
