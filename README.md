# TrustLens

**TrustLens — Understand what you can trust.**

A full-stack, evidence-aware digital trust investigation platform for checking suspicious messages, URLs, images, documents, and online claims.

## Key Features

- **Secure authentication**: JWT stored in `httpOnly` + `SameSite=Lax` cookies (`bcryptjs` password hashing, Zod validation, protected user-scoped routes).
- **Multi-modal investigation engine**:
  - **Text checks**: urgency, OTP/credential requests, remote-access apps, payment/fee cues, threats, impersonation language, and contact/payment entity extraction.
  - **URL checks & SSRF guard**: syntax, HTTP/HTTPS check, IP literals, punycode/homoglyphs, typosquatting signals, unusual TLDs, DNS-pinned safe metadata probing, redirect revalidation (max 3), 5s timeout, 64 KB cap.
  - **File checks**: PNG, JPG, JPEG, WEBP, PDF, TXT (max 8 MB) validated by magic bytes in memory with SHA-256 fingerprinting (never written to disk or executed).
  - **Server-side Gemini AI**: structured contextual analysis via `@google/genai` validated with Zod; falls back honestly to `heuristics_only` when unavailable.
- **Evidence-first reports**: separates **Risk Level** from **Assessment Confidence**, and labels every item as **Observed Fact**, **External Evidence**, or **AI Inference**.
- **Evidence / Source Trail**: interactive claim ↔ supporting/contradicting evidence navigator and explicit unknowns.
- **Interactive Trust Graph**: zero-dependency SVG node-link graph connecting submissions, domains, claims, signals, entities, and probed sources with node selection, highlighting, filters, labels toggle, zoom, and pan.
- **Trust Receipts**: frozen, printable point-in-time snapshots. **Private by default**; public share links use unguessable tokens and redact user PII, raw message excerpts, filenames, query strings, emails, phone numbers, and long digit codes.
- **Investigation History**: MongoDB-backed search, type/risk filtering, sorting, and delete confirmations.
- **Recovery & Safety Guide**: 6 situation-specific checklists including India financial cyber fraud reporting (**1930** helpline & **cybercrime.gov.in**).

## Tech Stack

- **Frontend**: React 18, Vite 6, React Router 7, Tailwind CSS v4, Lucide icons
- **Backend**: Node.js, Express 4, Mongoose 8, Multer (memory storage), `@google/genai`, Zod, `bcryptjs`, `jsonwebtoken`
- **Database**: MongoDB

## Environment Variables (`server/.env`)

Copy `server/.env.example` to `server/.env` and configure:

- `PORT=5000`
- `NODE_ENV=development`
- `CLIENT_URL=http://localhost:5173`
- `MONGODB_URI=mongodb://127.0.0.1:27017/trustlens`
- `JWT_SECRET=` (minimum 16 characters, keep private)
- `GEMINI_API_KEY=` (optional — if omitted, reports run in `heuristics_only` mode)
- `GEMINI_MODEL=gemini-3.5-flash-lite`

Never commit `.env` or expose API keys to the frontend.

## Run Locally

```powershell
# 1. Install dependencies (first time only)
cd C:\Users\DELL\OneDrive\Desktop\trust_issues\server
npm install
cd C:\Users\DELL\OneDrive\Desktop\trust_issues\client
npm install

# 2. Terminal 1 — Start backend API (http://localhost:5000)
cd C:\Users\DELL\OneDrive\Desktop\trust_issues\server
npm run dev

# 3. Terminal 2 — Start frontend (http://localhost:5173)
cd C:\Users\DELL\OneDrive\Desktop\trust_issues\client
npm run dev
```

Health check: `GET http://localhost:5000/api/health`

## Current Limitations

- WHOIS/RDAP domain age lookups and third-party threat-intelligence blocklists are not integrated.
- Deep image manipulation forensics (ELA, EXIF provenance, deepfake classification, reverse image search) are not integrated.
- External fact-check APIs / live web search are not queried automatically for viral claims.
- Confidence ratings are qualitative assessments of evidence completeness, not calibrated statistical probabilities.
- Recovery checklist checkmarks stay local to the current browser tab.
