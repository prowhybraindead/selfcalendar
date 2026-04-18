# Self Calendar v1.0.0

Self Calendar is a stylish subscription and personal event planner that blends practical productivity with a bold anime-inspired glassmorphism interface.

Built for mobile-first usage and smooth performance, it helps you track recurring payments, important timeline events, and financial snapshots in one place.

## Why Self Calendar?

- ✨ Premium anime + neon + glassmorphism UI
- 📱 Android-first UX with Capacitor support
- 💳 Subscription tracking with renew-date intelligence
- 🗓️ Full timeline and calendar views (Month, Week, Day, Agenda)
- 🔐 Supabase Auth + backend-enforced Personal Access Token security
- ⚡ Optimistic UI, graceful rollback, and polished toasts
- 💾 Full backup/export and restore/import flow
- 🧠 Reliable backend error envelopes for predictable clients

## Key Features

- 🎨 Theme Variants: 5 live-switch anime themes with persisted appearance settings
- 📊 Dashboard: quick stats, currency cards, financial overview, recent activity
- 🧾 Subscriptions: create, edit, delete, status filters, renewal timeline sync
- 🕒 Timeline Events: create, edit, delete, upcoming/past segmentation
- 🗂️ Calendar: multi-view event experience with subscription renewal visibility
- 🔁 Data Safety: export/import JSON for subscriptions, events, and settings
- 🛡️ Robust Auth: bearer session + PAT checks on protected endpoints

## Screenshots

![Dashboard overview with neon cards](docs/images/placeholder-dashboard.png)
![Subscriptions management list with glass cards](docs/images/placeholder-subscriptions.png)
![Timeline view with upcoming and past events](docs/images/placeholder-timeline.png)
![Calendar month and agenda views](docs/images/placeholder-calendar.png)
![Settings with anime theme variants and data backup](docs/images/placeholder-settings.png)

Note: Placeholder image paths are ready for real screenshots.

## Tech Stack

- Frontend: Next.js 15, React 19, TypeScript, Tailwind CSS, Framer Motion
- State/Data: Zustand + TanStack Query v5
- Forms: React Hook Form + Zod
- Mobile: Capacitor 6 (Android)
- Backend: FastAPI, Supabase (service role), Celery, Redis
- Auth: Supabase session token + X-Personal-Access-Token

## Quick Start (Local)

1. Clone repository and move into it.
2. Backend setup:
   - Copy backend/.env.example to backend/.env
   - Fill Supabase and SMTP placeholders
   - Run:
     - cd backend
     - pip install -r requirements.txt
     - python app.py
3. Frontend setup:
   - Copy frontend/.env.example to frontend/.env
   - Fill NEXT_PUBLIC values
   - Run:
     - cd frontend
     - npm install
     - npm run dev
4. Optional infrastructure:
   - From repository root run docker compose up -d

## Quick Start (Pterodactyl + Self-Hosted)

1. Deploy backend folder to your host.
2. Configure backend/.env from backend/.env.example.
3. Install dependencies and run app.py on startup.
4. Deploy frontend with NEXT_PUBLIC_BACKEND_URL set to your backend URL.
5. Verify with:
   - GET /health
   - GET /server/status
   - Login and PAT bootstrap in Settings

For a full beginner walkthrough, see docs/SELF-HOST.md.

## Project Layout

- frontend: Next.js app and mobile shell
- backend: FastAPI routes, middleware, services
- supabase: schema migrations and seed assets
- docs: deployment, API, contribution, and release guides

## Security Model

- Backend-mediated data access with Supabase service role
- RLS configured for service-role-only table access
- Protected routes require both bearer session and PAT headers
- Public signup should remain disabled in Supabase Auth

## Release Validation

Run backend smoke checks from backend:

- python backend_smoke_test.py
- python backend_smoke_test.py --require-valid-auth

Reference checklist: PHASE4-TEST-CHECKLIST.md

## Contributing

Please read docs/CONTRIBUTING.md before opening pull requests.

## License

MIT License. See LICENSE.
