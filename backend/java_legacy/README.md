# EleAid Backend

Micro-donation platform — Rs.1 or Rs.2 from everyone, viral share cards, achievement broadcasts.

## Tech stack
- Java 21, Spring Boot 3.2
- PostgreSQL + Flyway migrations
- Lombok, Spring Validation

## Quick start

### 1. Create database
```sql
CREATE DATABASE eleaid;
CREATE USER eleaid WITH PASSWORD 'eleaid';
GRANT ALL PRIVILEGES ON DATABASE eleaid TO eleaid;
```

### 2. Set environment variables
```bash
export DB_USERNAME=eleaid
export DB_PASSWORD=eleaid
export PHONE_ENCRYPTION_KEY=your-32-character-secret-key-here
export SHARE_BASE_URL=https://eleaid.in/s
```

### 3. Run
```bash
./mvnw spring-boot:run
```

Flyway will auto-run `V1__create_eleaid_schema.sql` on first start.

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/campaigns` | Create campaign (admin) |
| PATCH | `/api/v1/campaigns/{id}/status` | Update campaign status (admin) |
| GET | `/api/v1/campaigns/{slug}` | Get campaign page data |
| POST | `/api/v1/campaigns/{id}/payments` | Initiate Rs.1/Rs.2 donation |
| GET | `/api/v1/campaigns/{id}/payments/{pid}` | Poll payment status |
| POST | `/api/v1/webhooks/payment/confirm` | Gateway webhook (confirm payment) |
| GET | `/api/v1/share/d/{token}` | Resolve donation card share link |
| POST | `/api/v1/share/d/{token}/tap` | Record donation card share |
| GET | `/api/v1/share/a/{token}` | Resolve achievement card share link |
| POST | `/api/v1/share/a/{token}/tap` | Record achievement card reshare |

## Scheduled jobs

| Job | Schedule | Purpose |
|-----|----------|---------|
| Stale payment cleanup | Every 30 min | PENDING → FAILED after 30 min |
| Daily digest | 8 PM daily | Save update row + TODO: WhatsApp blast |
| Deadline reminder | 9 AM daily | 3-day warning for campaigns with deadline |

## Entities

```
Campaign ──1:N──▶ Payment ──1:1──▶ DonationCard
    │                │
    │             Donor (opted-in only)
    │
    └──1:N──▶ CampaignUpdate ──1:1──▶ AchievementCard
```

## Share link format

Configured via `SHARE_BASE_URL` (default `https://eleaid.in/s`):

| Card type | Public URL |
|-----------|------------|
| Donation | `{SHARE_BASE_URL}/d/{token}` |
| Achievement | `{SHARE_BASE_URL}/a/{token}` |

API resolve endpoints: `GET /api/v1/share/d/{token}` and `GET /api/v1/share/a/{token}`.

## Campaign status transitions

| From | Allowed next |
|------|----------------|
| `DRAFT` | `ACTIVE` |
| `ACTIVE` | `PAUSED`, `COMPLETED` |
| `PAUSED` | `ACTIVE`, `COMPLETED` |
| `COMPLETED` | *(none — terminal)* |

Campaigns auto-set to `COMPLETED` when `collected_paise >= target_amount_paise` after a successful payment.

## Notes
- Phone numbers are AES-256 encrypted at application layer. Raw phone never stored.
- `donor_sequence` ("You were donor #342") auto-assigned by PostgreSQL trigger.
- `collected_paise` incremented atomically via JPQL UPDATE — safe under concurrent donations.
- Payment gateway integration stub in `WebhookController` — add signature verification before prod.
