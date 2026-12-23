website link:https://swiggy-splitverse-api.onrender.com/

<<<<<<< HEAD
# Swiggy SplitVerse (Demo Prototype)

> **Important Disclaimer:** This is a **campus group food ordering prototype** using fictional restaurants, seeded menus, and simulated payments/tracking. It is **not** an official Swiggy product, does not scrape or call Swiggy APIs, and never collects real payment details or sensitive personal data.

## Quick Start

From the project root (`c:\web\Swiggy Split`):

```bash
# 1. Install dependencies (already done if cloned/built here)
npm run setup

# 2. Build the frontend (served directly by Express!)
npm run build

# 3. Start the full-stack server on http://localhost:3001
npm start
```

Or run frontend + backend separately in dev mode:
```bash
# Terminal 1 (API on :3001)
npm run dev:server

# Terminal 2 (Vite dev server on :5173 with /api proxy)
npm run dev:client
```

## What's Inside

### Backend (`server/`)
- **Node.js + Express + built-in SQLite (`node:sqlite`)** — zero native build steps needed, persistent file stored at `server/data/splitverse.sqlite`.
- **Real-time updates via Server-Sent Events (`/api/events`)** — open two browser tabs and watch joins, basket additions, simulated payments, and tracking updates sync live!
- **Server-side rule enforcement (`server/src/rules.js`)**:
  - **Compatibility**: Same restaurant **and** same delivery zone required to join; mismatches return `400`.
  - **10-minute timer**: Background loop automatically transitions expired `Matching` groups to `Locked` (or `Expired` if empty), disabling further joins/edits.
  - **Personal ownership**: Every `order_line` stores `participant_id` and `user_id`. Even the host cannot edit or delete another participant's items (`403`).
  - **Transparent fee allocation**: Food costs are **never** split equally. Each participant pays their own item subtotal + 5% est. GST + ₹5 demo platform fee + equal share of the ₹40 demo delivery fee (clearly labeled as an estimate).
  - **Simulated payments**: Independent `Paid` / `Pending` / `Failed` states per participant with demo reference IDs. Group auto-advances to `Confirmed` when all active participants are `Paid`.

### Frontend (`client/`)
- **Swiggy-inspired orange-and-white responsive UI** (React + TypeScript + Vite + Tailwind v4).
- All 9 blueprint screens:
  1. **Welcome / Onboarding** (instant demo sign-in or custom name + campus zone picker)
  2. **Home / Live Groups** (hero banner, category carousel, live countdown cards, Nearby Zone / Ending Soon / Restaurant filters, Popular Restaurants, live pitch metrics)
  3. **Create a Group** (restaurant picker, zone selector, 10-min default window slider, capacity slider, live preview)
  4. **Group Details & Menu + Personal Basket** (clear orange **Your Basket** ownership vs read-only group members, Host Early-Lock, Leave Group before lock-in)
  5. **Split Checkout** (transparent per-participant math + visible allocation rule)
  6. **Payment Result** (independent simulated Paid / Pending / Failed states + confetti burst)
  7. **Group Tracking** (animated 7-stage pipeline: `Matching → Locked → Checkout → Confirmed → Preparing → Out for delivery → Delivered` with animated scooter + demo stage-advance control)
  8. **My Orders / Profile** (active orders, past demo orders, saved campus zone switcher, reset demo data)

## Demo Walkthrough (Blueprint Scenario)
1. Click **Aarav S.** on the Welcome screen to jump straight in.
2. Open **Late Night Campus Crust Run** (`Campus Crust · Hostel Block A`) — you'll see all 4 seeded students:
   - Aarav S.: Classic Smash Burger (₹149)
   - Diya K.: Peri-Peri Loaded Fries (₹89)
   - Kabir M.: Margherita Overload Pizza (₹229)
   - Meera R.: Iced Cold Coffee (₹99)
3. Use the **Demo Persona Switcher** (bottom-left pill) to switch between students and verify:
   - You can only edit **your own** items.
   - Everyone pays their own share + equal delivery-fee share estimate (~₹10 each instead of ₹40).
4. Click **Proceed to Split Checkout → Proceed to Simulated Pay**, simulate `Paid` / `Pending` / `Failed` independently, and advance the 7-stage animated delivery tracker!
5. Click **Reset Demo Data** anytime in Profile or the Demo Persona Switcher to restore the fresh seeded scenario.
=======
# Swiggy-Splitverse
Swiggy Split lets students and nearby people join food groups ordering from the same restaurant. Through a 10-minute matching window, users can discover groups, choose their favourite meals, pay individually, and share delivery costs. Enjoy your cravings, connect with others, and make food ordering more affordable!
>>>>>>> c3b17c03772d71721a7626a61362467a85ac3b57
