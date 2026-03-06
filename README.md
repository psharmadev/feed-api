# Feed API

A production-ready backend for a public content feed with cursor pagination, replies, and upvotes.

## Stack

| Layer | Choice | Reason |
|---|---|---|
| Runtime | Node.js + Express.js | Lightweight, familiar, great ecosystem |
| Database | MongoDB (Mongoose) | Flexible schema, native cursor support, geo-ready |

---

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy env file and set your Mongo URI
cp .env.example .env

# 3. Start the server
node server.js

```

**Requires:** MongoDB running locally or a MongoDB Atlas URI.

---

## API Reference

### 1. Mock Authentication

```
POST /auth/mock
Content-Type: application/json

{ "userId": "u1" }
```

**Response:**
```json
{ "token": "mock-u1" }
```

All protected routes require:
```
Authorization: Bearer mock-<userId>
```

---

### 2. Create Post

```
POST /posts
Authorization: Bearer mock-u1
Content-Type: application/json

{ "text": "Hello world" }
```

**Response `201`:**
```json
{
  "id": "p_abc12345",
  "text": "Hello world",
  "authorId": "u1",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "upvoteCount": 0,
  "replyCount": 0
}
```

---

### 3. Feed (Cursor Pagination)

```
GET /feed?limit=10
GET /feed?cursor=<nextCursor>&limit=10
```

**Response `200`:**
```json
{
  "items": [
    {
      "id": "p_abc12345",
      "text": "Hello world",
      "authorId": "u1",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "upvoteCount": 3,
      "replyCount": 2
    }
  ],
  "nextCursor": "eyJjcmVhdGVkQXQi..."
}
```

- Sorted **newest first**
- `nextCursor` is `null` when no more pages exist
- `limit` default = **10**, max = **50**
- Cursor encodes `{ createdAt, _id }` — stable even if multiple posts share a timestamp

---

### 4. Add Reply

```
POST /posts/:id/replies
Authorization: Bearer mock-u1
Content-Type: application/json

{ "text": "Nice post" }
```

**Response `201`:**
```json
{
  "id": "r_xyz98765",
  "postId": "p_abc12345",
  "authorId": "u1",
  "text": "Nice post",
  "createdAt": "2024-01-01T00:01:00.000Z"
}
```

---

### 5. Upvote Toggle

```
POST /posts/:id/upvote
Authorization: Bearer mock-u1
```

**Response `200`:**
```json
{
  "postId": "p_abc12345",
  "upvoteCount": 5,
  "hasUpvoted": true
}
```

- Calling again on the same post **removes** the upvote (`hasUpvoted: false`)
- One upvote per user per post — enforced at both application and DB index level
- For checking upvote API MongoDB must have a replica set or USE MongoDB Atlas

---

## Project Structure

```
feed-api/
├── server.js               # Entry point, Express setup, DB connection
├── model/
│   ├── Post.js             # Post schema + indexes
│   ├── Reply.js            # Reply schema
│   └── Upvote.js           # Upvote schema + unique compound index
├── middleware/
│   ├── auth.js             # Bearer token extractor
```

---

## Key Design Decisions

### Cursor Pagination
Uses a compound cursor of `{ createdAt, _id }` encoded as base64url. This ensures stable, duplicate-free pages even when multiple posts share the same timestamp — a real edge case offset pagination can't handle cleanly.

```js
// Query for next page
{
  $or: [
    { createdAt: { $lt: cursorDate } },
    { createdAt: cursorDate, _id: { $lt: cursor.id } }
  ]
}
```

### Upvote Uniqueness
Enforced at two levels:
1. **Application layer** — `findOne` check before insert
2. **Database layer** — unique compound index `{ userId: 1, postId: 1 }` catches any race conditions

### Denormalized Counts
`upvoteCount` and `replyCount` are stored directly on the Post document using `$inc`. This avoids expensive `COUNT()` aggregations on every feed query.

---

## What I'd Use in Production (Beyond This MVP)

| Concern | Solution |
|---|---|
| Auth | Real JWT with RS256 signing + refresh token rotation |
| Database | MongoDB Atlas (M10+) with replica set for transactions |
| Caching | Redis for hot feed pages (TTL 60s) |
| Rate limiting | `express-rate-limit` + Redis store |
| Upvote race conditions at scale | MongoDB `findOneAndUpdate` with upsert + unique index |
| Observability | Winston structured logging + Datadog/CloudWatch |
| Deployment | Docker + ECS or Railway with auto-scaling |
| API versioning | `/api/v1/` prefix on all routes |
