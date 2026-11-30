# CINEVENUE PARTNER — ENTERPRISE MULTI-CHANNEL PLATFORM

**Brand:** CineVenue  
**Tagline:** One Platform. Infinite Entertainment.  
**Repository:** `D:\cinevenue-partner`  
**Ecosystem Partner:** CineVenue Core (`D:\cinevenuefinal`)  
**Stack:** React 19 + TypeScript + Vite 8.3 + Tailwind CSS 4 + Flutter 3.8

---

## 1. Enterprise Architecture Overview

The CineVenue Partner platform is organized into distinct, modular subsystems separating Frontend, Mobile, Shared Contracts, Infrastructure, and Testing:

```text
cinevenue-partner/
│
├── src/                                # Frontend React 19 Web Application
│   ├── api/                            # Client API callers & transport wrappers
│   ├── assets/                         # High-res logos & transparent brand assets
│   ├── components/                     # Reusable UI widgets & domain subpages
│   │   ├── admin/                      # Partner review & approval panel
│   │   ├── auth/                       # Sign-in & gateway screens
│   │   ├── common/                     # Brand header, intro, notifications, status
│   │   ├── dashboards/                 # Category-specific workspaces
│   │   │   ├── theatre/                # Theatre Owner Portal & Operations Centre
│   │   │   ├── entertainment/          # Theme park & attraction workspace
│   │   │   ├── event/                  # Concert & live event organizer portal
│   │   │   ├── event_mgmt/             # Infrastructure management workspace
│   │   │   └── production/             # Film production house workspace
│   │   ├── employee/                   # Auxiliary staff & scanner simulator
│   │   ├── promotions/                 # Discounts, coupons & marketing
│   │   ├── registration/               # Partner onboarding wizard flow
│   │   └── support/                    # Ticket & support center
│   ├── contexts/                       # Global React state (Auth, Locations, Theme)
│   ├── data/                           # Fallback schemas & seed mock records
│   ├── hooks/                          # Reusable custom React hooks (debounce, storage)
│   ├── layouts/                        # Application layout shells & navigation frames
│   ├── routes/                         # Session & role-based routing engine
│   ├── services/                       # Operations, revenue & API services
│   ├── types/                          # Frontend domain type contracts
│   └── utils/                          # Migration, bank validation & formatters
│
├── shared/                             # Shared contracts across Web & Mobile
│   ├── constants/                      # Role permissions, partner categories
│   ├── types/                          # Canonical enterprise data types
│   └── utils/                          # Currency (INR) and date formatters
│
├── mobile/                             # Mobile & cross-platform client architecture
│   ├── android/                        # Native Android Gradle workspace
│   ├── ios/                            # Native iOS Xcode workspace
│   ├── lib/                            # Flutter Dart application (models, screens)
│   └── pubspec.yaml                    # Flutter package dependencies
│
├── infrastructure/                     # Server & deployment configuration
│   ├── deployment/                     # Production SPA rewrites (vercel.json)
│   ├── environment/                    # Safe runtime environment loader
│   └── server/                         # Dev server proxy & HMR specifications
│
├── backend/                            # Core backend integration boundary
│   └── README.md                       # Contract specifications to CineVenue Core
│
├── database/                           # Database tier specifications
│   └── README.md                       # PostgreSQL & Prisma ORM architecture in Core
│
├── tests/                              # Automated test suites
│   ├── unit/                           # Shared utility unit tests
│   ├── integration/                    # Dev server & endpoint integration checks
│   └── e2e/                            # End-to-end partner workflow audits
│
├── docs/                               # Architectural reports & guides
│
├── package.json                        # Root package manifest & npm scripts
├── tsconfig.json                       # TypeScript compiler & path aliases
├── vite.config.ts                      # Vite build & local proxy config
└── index.html                          # Single Page Application mount point
```

---

## 2. Quick Start & Development

### Prerequisites
- Node.js >= 22.12.0
- CineVenue Core running on port 3000 (`D:\cinevenuefinal`)

### Installation & Execution
```bash
# Install dependencies
npm install

# Start Vite Development Server on port 3001
npm run dev

# Run Production Build
npm run build

# Run TypeScript Type Check
npm run lint

# Run Unit & Integration Tests
npx tsx tests/unit/formatters.test.ts
npx tsx tests/integration/partner_rbac.test.ts
```

---

## 3. Role-Based Access Control (RBAC) Matrix

CineVenue Partner strictly enforces defense-in-depth Role-Based Access Control:

1. **THEATRE_OWNER**: Unrestricted access to all 12 Owner Portal modules + 2 Operations modules + Settings.
2. **GENERAL_MANAGER**: Operations, reports, staff management, and authorized finance. Settings blocked.
3. **FLOOR_MANAGER**: Screens, show scheduling, live seat monitoring, incidents, and ticket ops.
4. **CASHIER**: Lands directly on POS Box Office Counter (`pos-counter`). Finance & settings blocked.
5. **TICKET_CHECKER**: Lands directly on Gate QR Scanner (`qr-scanner`). All management modules blocked.
