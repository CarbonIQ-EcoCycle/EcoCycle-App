# EcoCycle Field OS

**Offline-First Circular Recovery, GRA Stamp PET Deduplication, Two-Stage Hub Weighbridge Verification & Dual-Track CBAM Provenance**

EcoCycle is a field-ready Progressive Web App (PWA) for Accra's informal and campus recycling value chains. It pairs zero-AI-cost **GRA Excise Tax Stamp** offline deduplication and **Gemini Vision** 11-class material screening with roaming collector manifests, **Stage-2 hub weighbridge locks (Â±15% mass balance)**, and permanent zero-PII public verification links (`/verify/[batchUuid]`).

- **Live App:** [eco-cycle-app-iota.vercel.app](https://eco-cycle-app-iota.vercel.app)
- **Repository:** [CarbonIQ-EcoCycle/EcoCycle-App](https://github.com/CarbonIQ-EcoCycle/EcoCycle-App)
- **Sister App (Vendor Green Supply & Craftware):** [Carbon-IQ](https://github.com/Marzuq-sci/Carbon-IQ) ([Live V2V App](https://carbon-iq-app.vercel.app))

---

## Dual-Track Regulatory Architecture

EcoCycle enforces a strict database-level separation between domestic circular plastics and industrial scrap metals so consumer waste never contaminates European customs pre-audit logs:

1. **Track 1 â€” Domestic Circularity & Voluntary rPET (Non-CBAM):**
   - Tracks post-Styrofoam (EPS) packaging transitions ahead of Ghana's January 1, 2027 ban, campus sanitation clubs (`CLB-UGL-GAYO`, `CLB-GH-ZOOMKIDS`, `CLB-ACC-FAFALI`, `CLB-UGL-WALKBY`), and UG Makerspace frugal digital drop bins (`BIN-UGL-...`).
   - Supports **offline GRA Excise Tax Stamp SHA-256 deduplication** (Act 873) for PET 01 beverage bottles at zero Vision API cost, aligned with coastal ocean-bound rPET traceability standards modeled on [Prevented Ocean Plastic](https://www.preventedoceanplastic.com/).
2. **Track 2 â€” EU/UK CBAM Pre-Audit Secondary Scrap Metals (`CBAM_SCRAP_METAL`):**
   - Strictly isolated stream for secondary aluminium, iron, and steel scrap (`cbam_scrap_manifests`).
   - Captures weighbridge ticket references, downstream CN codes, scale calibration dates, impurity deductions, net verified metal mass, and tamper-evident SHA-256 digests.
   - Provides pre-audit chain-of-custody evidence for exporters and importers; does not replace an accredited EU/UK CBAM verifier or customs declarant.

---

## Live Routes & Workflows

| Route | Tab | What It Does |
| :--- | :--- | :--- |
| `/` | **Home** | Overview of EcoCycle Field OS, offline status indicator, and bidirectional header switch to CarbonIQ. |
| `/scan` | **Scan** | **QR-First PET Fast Lane** (`<GraStampQrGate />`) for zero-AI-cost GRA stamp deduplication, followed by **Gemini Vision** 11-class waste/packaging classification, 2-second ceramic vs. melamine physical check, and Phase 2 training dataset flywheel. |
| `/walk-by` | **Walk-By** | Dedicated campus & street walk-by PET bottle logger linked to zero-PII **Sanitation Clubs** leaderboard (`v_public_club_pet_impact`) and **Frugal Digital Drop Bins** fill-level monitor. |
| `/collector` | **Collector** | Roaming-first pickup queue and stream-locked `collector_batches` manifest creation (blocks mixing plastics into CBAM scrap metal batches). |
| `/hub` | **Hub** | **Stage-2 Hub Weighbridge** (`verify_collector_batch` RPC enforcing Â±15% mass-balance tolerance), **CBAM Secondary Metal Manifest** issuance, and one-click **Copy Public Verify Link** bar (`PublicVerifyLinkBar`) for every `VERIFIED` batch. |
| `/dashboard` | **Impact** | Aggregated diversion metrics, zone-level post-Styrofoam substitution analytics, and dual-track overview. |
| `/verify/[batchUuid]` | **Public Proof** | Permanent, zero-login, zero-PII chain-of-custody verification page (`v_public_batch_verify`) showing verified mass, variance, SHA-256 batch digest, and one-click **Pre-Audit DPP JSON** export. |
| `/login` | **Sign In** | Role-aware Supabase authentication (`HOUSEHOLD_AUDITOR`, `ROAMING_COLLECTOR`, `HUB_WEIGHBRIDGE`, `EPA_VIEWER`). |

---

## Compliance, Privacy & Offline Guardrails

- **GRA Excise Tax Stamp Guardrail (Act 873):** Bottle stamp QR strings are hashed locally on-device using domain-separated SHA-256 (`ECOCYCLE_GH_GRA_EXCISE_PET_V1:...`) strictly for anti-duplicate PET counting. EcoCycle never stores raw stamp serials, never queries GRA servers, and never impersonates tax authentication.
- **Zero PII on Public & Club Views (Ghana Act 843):** Campus sanitation clubs use pseudonymous club codes (`CLB-...`) with zero student names or phone numbers; `/verify/[batchUuid]` exposes only batch-level mass, zone, stream, timestamp, and cryptographic digest.
- **Non-Custodial (Ghana Act 987):** EcoCycle holds zero deposits or escrow funds. Collector-to-generator and hub payouts remain directly negotiated and settled outside the platform.
- **Offline-First Edge Queue:** Both Vision scans and GRA stamp drops deduplicate and queue locally in browser storage (`IndexedDB` / `localStorage`) during connectivity drops and flush idempotently when back online.

---

## Tech Stack

- **Framework:** Next.js (App Router, TypeScript, Tailwind CSS, Lucide Icons)
- **Database & Auth:** Supabase (PostgreSQL, Row-Level Security, atomic PL/pgSQL RPCs, `pgcrypto`)
- **AI Vision:** Google Gemini Vision API + Phase 2 dataset collection bucket
- **Mobile Packaging:** Capacitor-ready PWA (`Deep Forest #193B33` / `Eco Emerald #306D52` / `Fresh Mint #AEEDCB`)
- **Hosting:** Vercel (auto-deployed from `main`)

---

## Local Setup

### 1. Install Dependencies
```bash
git clone https://github.com/CarbonIQ-EcoCycle/EcoCycle-App.git
cd EcoCycle-App
npm install
```

### 2. Configure Environment Variables
Create `.env.local` in the project root (never commit this file):

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

> Keep `SUPABASE_SERVICE_ROLE_KEY` server-only (Vercel Environment Variables / `.env.local`). Never prefix it with `NEXT_PUBLIC_`.

### 3. Run Supabase SQL Schema & Migrations
In your Supabase **SQL Editor** (`ecocycle-prod`), execute in order:
1. `supabase/schema.sql` â€” core `profiles`, `collector_batches`, `waste_events`, `devices`, `air_readings`, stream-homogeneity trigger, and `verify_collector_batch` RPC.
2. `supabase/phase2_dataset.sql` â€” Phase 2 training thumbnail bucket and dataset table.
3. `supabase/migrations/003_cbam_scrap_provenance.sql` â€” Track 2 `cbam_scrap_manifests` table and server-side net metal & SHA-256 triggers.
4. `supabase/migrations/004_gra_qr_clubs_dropbins.sql` â€” `sanitation_clubs`, `digital_drop_bins`, `gra_stamp_claims`, atomic `claim_gra_pet_stamp` RPC, and zero-PII public views (`v_public_club_pet_impact`, `v_public_batch_verify`).

### 4. Start the Dev Server
```bash
npm run dev
```
Open `http://localhost:3000`.

---

## Ecosystem

Part of the **CarbonIQ + EcoCycle** dual-platform circular economy initiative in Greater Accra, Ghana.