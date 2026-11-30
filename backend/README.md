# CineVenue Partner — Backend Architecture & Integration Boundary

## 1. System Context & Separation of Concerns

In the CineVenue enterprise ecosystem, **CineVenue Core** (`D:\cinevenuefinal`) is the authoritative backend server, handling:
- Multi-tenant PostgreSQL database operations via Prisma ORM.
- Distributed Redis caching and seat locks.
- Role-Based Access Control (RBAC) token issuance (`JWT_ACCESS_SECRET`).
- Payment gateway webhooks (Razorpay / Stripe) and reconciliation.
- Booking confirmation state machines and QR ticket generation.

**CineVenue Partner** (`D:\cinevenue-partner`) is the specialized Partner Management tier. It connects to CineVenue Core via authenticated REST APIs:
- Base URL: `http://localhost:3000/api/v1` (configurable via `VITE_API_URL`).
- Local proxy: Vite dev server proxies `/api` requests to `http://localhost:3000`.
- Authentication: All outgoing HTTP requests include `Authorization: Bearer <partner_token>`.

## 2. API Contract Endpoints

| Resource | Method | Path | Required Role |
| :--- | :---: | :--- | :--- |
| **Theatre Config** | `GET, PUT` | `/api/v1/theatres/:id` | `THEATRE_OWNER` |
| **Show Scheduler** | `GET, POST` | `/api/v1/theatres/:id/shows` | `OWNER`, `MANAGER`, `FLOOR` |
| **Auditorium Screens** | `GET, POST`| `/api/v1/theatres/:id/screens` | `OWNER`, `MANAGER`, `FLOOR` |
| **Settlement Summary** | `GET` | `/api/v1/theatres/:id/settlements-summary`| `THEATRE_OWNER` |
| **Staff Roster** | `GET, POST` | `/api/v1/theatres/:id/staff-roster` | `THEATRE_OWNER`, `MANAGER` |
| **Staff Activity** | `POST` | `/api/v1/theatres/:id/staff-activity` | All Staff Personas |
| **Ticket Verification** | `POST` | `/api/v1/bookings/verify-ticket` | `TICKET_CHECKER`, `FLOOR`, `OWNER` |

Zero duplication of backend logic or databases exists in the Partner application, ensuring complete tenant isolation and data integrity.
