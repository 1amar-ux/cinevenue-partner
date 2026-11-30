# CineVenue Partner — Database Architecture & Data Governance

## 1. Primary Data Tier

All persistent enterprise entities are hosted on **CineVenue Core** (`D:\cinevenuefinal`) using:
- **Database Engine**: PostgreSQL 16.
- **ORM**: Prisma 5 / 6.
- **Cache & Concurrency**: Redis 7.

## 2. Shared Domain Entities

CineVenue Partner operates against the following schemas defined in Core:
1. `Theatre` (Auditorium configurations, laser projection specs, pricing tiers).
2. `Screen` (Row layout matrices, seat numbers, VIP / Club categories).
3. `MovieSchedule` (Daily show slots, screen allocations, audio formats).
4. `Booking` (Customer reservations, ticket statuses, booking references).
5. `StaffMember` (Employee roster, role allocations, duty stations).
6. `StaffShift` (Clock-in timestamps, attendance events, operational logs).
7. `Settlement` (Gross revenue, net revenue, distributor shares, platform fees).

## 3. Partner Local Cache & Offline State

For UI performance and resilience against intermittent network drops:
- Local browser storage (`localStorage`) maintains authenticated session tokens (`partner_token`, `partner_role`, `partner_theatre_id`).
- Migration and cache normalization is handled through `src/utils/dataMigration.ts`.
- Zero local SQLite or uncoordinated offline mutations occur, preventing split-brain transaction states.
