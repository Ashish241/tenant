# Integration write-up

If this notification system had to be integrated into an existing AI-native CRM, I would keep the external API contract mostly the same, but I would not keep the simplified header-based authentication. In the real product, FastAPI middleware/dependencies should validate the existing JWT or session, derive `tenantId` and `userId` from trusted claims, and never accept those values directly from browser-controlled headers. The current implementation uses `X-Tenant-Id` and `X-User-Id` only because the challenge explicitly asks for that convention.

The notification creation logic should remain behind a small service boundary: `NotificationService.create(...)`. Product modules should not insert notification rows directly. Existing product events such as `team.member_invited`, `creator.message_replied`, `deal.stage_changed`, or `report.generated` should publish events to the existing event bus or job queue. A notification consumer would map each event into one or more notifications. That keeps notification formatting reusable and prevents unrelated controllers from hardcoding notification rules.

For the database design, I would keep tenant scoping, notification type, title, body, and timestamps. The challenge demo uses a file-backed JSON store only to make local review simple; in the real CRM I would use the product database, usually Postgres or MySQL, behind the same store/service boundary. I would redesign read-state for production. This challenge uses a single `read` boolean on the notification row, which is acceptable for the assignment but imperfect for tenant-wide notifications because one user's read action can mark it read for everyone. In production, I would split the model into `notifications` and `notification_recipients`, where each recipient has its own `readAt`. Tenant-wide notifications could either fan out to all current members or use a recipient query strategy depending on product scale.

For delivery, I would keep polling as a safe first version because it is simple and reliable. Later, I would add Server-Sent Events or WebSockets for instant badge updates. I would also add observability: notification-created counters, failed-event dead-letter queues, latency metrics from event occurrence to notification visibility, and audit logs for tenant-isolation-sensitive operations.

The frontend bell can fit into the existing app shell/header. It should use the product's current API client, auth session, design system, and route permissions. The backend must enforce tenant isolation on every query, count, and mutation, exactly as done here, so the UI is never the security boundary.

## What I would do differently with more time

With more time, I would add per-user read state, SSE/WebSocket delivery, notification preferences, email/push delivery channels, relational database migrations, Docker Compose, and CI checks that run tests before merge.
