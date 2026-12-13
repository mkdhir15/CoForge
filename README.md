# CoForge

**CoForge** is a high-trust, two-sided marketplace connecting verified **Startup Founders** with **Proof-of-Work Builders** (engineers, designers, early hires, and co-founders).

## Tech Stack

- **Frontend:** Vite, React, TypeScript, Tailwind CSS v4
- **Motion & UX:** Framer Motion, Lenis, Lucide Icons, Sonner
- **Data & Forms:** TanStack Query, React Hook Form, Zod, React Router DOM
- **Backend / Auth Ready:** Supabase (`@supabase/supabase-js`) for Google & GitHub OAuth and PostgreSQL + RLS

## Core Features

- **Editorial Landing Showcase (`/`):** Role-focused entry points, live preview showcase for Verified Startups and Proof-of-Work Builders, and workflow overview.
- **Google & GitHub OAuth (`/auth`):** Role-separated authentication wired to Supabase Auth.
- **Role Onboarding (`/onboarding`):** Zod-validated Founder and Builder onboarding forms with strict role separation.
- **Discovery Feed (`/discover`):** Filterable cards by Stage, Role Type, Tech Stack, and Compensation, paired with live GitHub repository proof-of-work cards (`ProofOfWorkCard`).
- **Mutual Match Contact Unlock (`/matches`):** Spring-animated match modal and direct contact channels (Email, LinkedIn, GitHub, Resume, WhatsApp).

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables in `.env`:
   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Type-check, lint, and build:
   ```bash
   npx tsc --noEmit && npm run lint && npm run build
   ```
