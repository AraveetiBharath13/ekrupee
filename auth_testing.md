# EkRupee — Emergent Google Auth Testing Playbook

Source: official Emergent Auth integration playbook.

## Test Identity (admin)
- Email allowlisted to grant `admin` role: see `/app/backend/server.py` → `ADMIN_EMAILS`
- Any other Google account → role = `donor` (no access to admin/verification routes)

## Step 1 — Seed a test admin session in Mongo
```
mongosh --eval "
use('ekrupee');
var uid = 'user_' + Math.random().toString(16).slice(2,14);
var token = 'test_session_' + Date.now();
db.users.insertOne({
  user_id: uid,
  email: 'admin@ekrupee.test',
  name: 'Test Admin',
  picture: 'https://via.placeholder.com/150',
  role: 'admin',
  created_at: new Date()
});
db.user_sessions.insertOne({
  user_id: uid,
  session_token: token,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('Session token: ' + token);
print('User ID: ' + uid);
"
```

## Step 2 — Test the backend
```
curl -X GET "$REACT_APP_BACKEND_URL/api/auth/me" \
  -H "Authorization: Bearer <SESSION_TOKEN>"

# Admin-only: list pending campaigns
curl -X GET "$REACT_APP_BACKEND_URL/api/admin/campaigns/pending" \
  -H "Authorization: Bearer <SESSION_TOKEN>"
```

## Step 3 — Browser cookie injection
```
await page.context.add_cookies([{
  "name": "session_token",
  "value": "<SESSION_TOKEN>",
  "domain": "<host>",
  "path": "/",
  "httpOnly": true,
  "secure": true,
  "sameSite": "None"
}]);
await page.goto("https://<host>/admin");
```

## Cleanup
```
mongosh --eval "use('ekrupee'); db.users.deleteMany({email:/admin@ekrupee\.test/}); db.user_sessions.deleteMany({session_token:/test_session/})"
```

## Checklist
- [ ] `users` doc has `user_id` (UUID-like), `email`, `name`, `role`
- [ ] Session `user_id` matches the user's `user_id`
- [ ] All Mongo queries use `{"_id": 0}` projection
- [ ] `/api/auth/me` returns role correctly
- [ ] Donor account is blocked from `/api/admin/*` with 403
