# EkRupee — Test Credentials

## Public donor flow
**No credentials required.** Donors just visit `/` and pay. No login, no signup.

## Admin (Emergent Google Auth)
Admin access is controlled by an email allowlist in `/app/backend/.env` → `ADMIN_EMAILS`.

Currently allowlisted:
- `admin@ekrupee.test`
- `bharath@ekrupee.in`

Anyone signing in with a Google account whose email is NOT in this list gets `role=donor` and is blocked from `/admin/*` routes with 403.

### To add a real admin email
1. Edit `/app/backend/.env` → append email to `ADMIN_EMAILS` (comma-separated)
2. `sudo supervisorctl restart backend`
3. That user must sign in ONCE with Google via `/admin/login` — role is set on first login (or updated on subsequent logins if allowlist changed).

### To manually seed a test admin session (for testing)
```
mongosh ekrupee --quiet --eval "
db.users.updateOne(
  {email:'admin@ekrupee.test'},
  {\$set:{user_id:'user_testadmin1', email:'admin@ekrupee.test', name:'Test Admin', role:'admin', created_at:new Date()}},
  {upsert:true}
);
db.user_sessions.updateOne(
  {session_token:'test_admin_session'},
  {\$set:{user_id:'user_testadmin1', session_token:'test_admin_session', expires_at:new Date(Date.now()+7*24*3600*1000), created_at:new Date()}},
  {upsert:true}
);
"
```
Then in the browser, set cookie: `document.cookie = "session_token=test_admin_session; path=/; secure; samesite=none"` and reload `/admin`.

## Razorpay (Test Mode)
Stored in `/app/backend/.env` (never in code):
- `RAZORPAY_KEY_ID` = `rzp_test_T8JDCl0gmjhvRS`
- `RAZORPAY_KEY_SECRET` = *(in backend .env only)*
- `RAZORPAY_WEBHOOK_SECRET` = `ekrupee_dev_webhook_secret_change_in_prod`

### Razorpay Test Mode success VPAs
Use these in the Razorpay Checkout UPI field to simulate:
- `success@razorpay` → payment succeeds instantly
- `failure@razorpay` → payment fails

### Razorpay test cards (if UPI not visible on desktop)
- Card: `4111 1111 1111 1111` · Any CVV · Any future expiry · OTP `1234`

### Webhook configuration (do this in Razorpay dashboard when going live)
- URL: `https://<your-domain>/api/razorpay/webhook`
- Events: `payment.captured`, `payment.failed`
- Secret: same as `RAZORPAY_WEBHOOK_SECRET` in `.env`
