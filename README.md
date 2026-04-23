# 📧 Email Automation Service

An AI-powered REST API that receives, categorizes, and auto-responds to emails.

| Concern | Provider | Free Tier |
|---|---|---|
| 📥 **Inbound** | [Cloudmailin](https://cloudmailin.com) | 10,000 emails/month |
| 📤 **Outbound** | [Brevo](https://brevo.com) | 300 emails/day |
| 🤖 **AI** | [OpenRouter](https://openrouter.ai) | Free models available |

No domain, no credit card, no billing info required anywhere.

---

## ✨ Features

- Receives emails via **Cloudmailin** webhook (JSON, no IMAP polling)
- **AI categorization**: SUPPORT / SALES / BILLING / FEEDBACK / GENERAL / SPAM  
  — returns confidence score, sentiment, urgency, and suggested action
- **AI-written auto-replies** sent via Brevo (SPAM silently dropped)
- Full REST API: list, filter, and get stats on all processed emails
- Basic-auth webhook protection + rate limiting + Helmet security headers

---

## 🚀 Quick Start

```bash
npm install
cp .env.example .env   # fill in your 3 API keys
npm run dev
```

---

## 📦 Provider Setup

### 1. Cloudmailin — Inbound (free, no domain, no credit card)

1. Sign up at [cloudmailin.com](https://www.cloudmailin.com) — no credit card
2. A `@cloudmailin.net` inbox is created automatically (e.g. `abc123@cloudmailin.net`)
3. In address settings, set:
   - **Target URL**: `https://USERNAME:PASSWORD@yourapp.com/webhook/inbound`  
     *(choose any username + password — set them in `.env` below)*
   - **POST Format**: `JSON Format - Normalized`
4. For local dev: `ngrok http 3000` → use the ngrok URL as your target

> Any email sent to your Cloudmailin address is parsed and POSTed as JSON to your webhook within milliseconds.

### 2. Brevo — Outbound (free, no domain, no credit card)

1. Sign up at [app.brevo.com](https://app.brevo.com/account/register) — no credit card
2. Add a sender *(any email address you own — Gmail, Yahoo, Outlook all work)*:  
   **Settings → Senders, Domains & Dedicated IPs → Senders → Add a sender**  
   Brevo emails you a 6-digit code → enter it → verified. Done.
3. Get your API key: **Settings → API Keys → Generate a new API key**

> Note: Without domain verification, some replies may land in spam for Gmail/Yahoo recipients — an industry-wide limitation since 2024. If deliverability matters later, domain verification fixes this.

### 3. OpenRouter — AI (free models)

1. Sign up at [openrouter.ai](https://openrouter.ai)
2. Get a key at [openrouter.ai/keys](https://openrouter.ai/keys)
3. Pick a free model in `.env`:
```env
OPENROUTER_MODEL=mistralai/mistral-7b-instruct
```

---

## 📡 API Reference

### `POST /webhook/inbound` — Cloudmailin delivers here
Full pipeline runs automatically on every incoming email.

### `POST /api/emails/process` — Manual submission
```json
{ "from": "user@gmail.com", "subject": "Can't log in", "body": "Hi, I need help..." }
```

### `POST /api/emails/categorize` — Dry run (no email sent)
```json
{ "from": "user@gmail.com", "subject": "Feature request", "body": "..." }
```
Returns: `category`, `confidence`, `summary`, `sentiment`, `urgency`, `suggestedAction`

### `GET /api/emails` — List all processed emails
Query params: `category`, `status`, `limit`, `offset`

### `GET /api/emails/stats`
```json
{ "total": 42, "byCategory": {...}, "byStatus": {...}, "autoResponded": 38 }
```

### `POST /api/emails/send` — Send a one-off email via Brevo
```json
{ "to": "user@example.com", "subject": "Your issue is resolved", "textBody": "..." }
```

---

## 📂 Project Structure

```
src/
├── index.js
├── config/config.js            ← Cloudmailin + Brevo + OpenRouter config
├── middleware/errorHandler.js  ← Common error handler
├── routes/
│   ├── emailRoutes.js          ← /api/emails/* REST endpoints
│   └── webhookRoutes.js        ← POST /webhook/inbound (Cloudmailin)
└── services/
    ├── aiService.js            ← OpenRouter: categorize + generate reply
    ├── emailService.js         ← Cloudmailin: parse | Brevo: send
    ├── processor.js            ← Orchestrates the full pipeline
    └── store.js                ← In-memory store (swap for DB in prod)
```

---

## 🏷 Email Categories

| Category | Auto-Response | Priority |
|---|---|---|
| `SUPPORT` | ✅ | High |
| `SALES` | ✅ | High |
| `BILLING` | ✅ | High |
| `FEEDBACK` | ✅ | Medium |
| `GENERAL` | ✅ | Low |
| `SPAM` | ❌ Dropped | None |

---

## 📄 License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

## 🔴 Live App

The app is live in this [link](https://email-automation-service-ir3a.onrender.com) for serving webhook and other APIs. You will get an automated reply in the following email: <8e070fd91155170b3039@cloudmailin.net>.