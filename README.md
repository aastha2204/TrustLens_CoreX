# 🛡️ TrustLens
### Understand What You Can Trust.

**TrustLens** is a full-stack, AI-powered digital trust investigation platform that helps users identify suspicious content, detect potential scams, and understand the evidence behind digital threats.

From phishing messages and malicious URLs to suspicious documents and misleading online claims, TrustLens brings multiple investigation capabilities together in one platform.

> **Don't just trust it. Verify it with TrustLens.**

---

### Project Presentation & Demo

Explore TrustLens through our presentation and working demo.

Project Demo Video : https://drive.google.com/file/d/1a1SO8gkqJXEgFAop3AxGSyEGIjBXKvH9/view?usp=drivesdk

---

## Live Demo

**Try TrustLens:** https://trust-lens-core-x.vercel.app/

The application is deployed on Vercel and currently runs in **Demo Mode**, so you can explore its features without creating an account.

### Demo Mode
- No signup or login required.
- Explore the dashboard and sample investigations.
- Test message and URL analysis using the AI-powered detection system.
- View investigation history and Trust Receipts.
- Demo data may reset between sessions or server restarts.

**Note:** TrustLens uses Google Gemini for AI-powered analysis. Availability depends on the configured backend integration.

---

## ✨ Features

### 🔍 1. Multi-Modal Investigation
Investigate different types of suspicious digital content from one platform.

- **Message Analysis:** Detects urgency, impersonation, OTP requests, credential theft, payment demands and suspicious language.
- **URL Analysis:** Checks suspicious links for phishing indicators, typosquatting, unusual domains and potential security risks.
- **Image Analysis:** Investigates uploaded images and screenshots for suspicious content.
- **Document Analysis:** Checks supported documents and files for potential warning signs.
- **Claim Verification:** Examines online claims and identifies information that requires further verification.

### 📡 2. Threat Radar
An interactive radar visualisation that displays threats identified through investigations.

- Animated scanning radar.
- Visual threat signals based on risk levels.
- Clickable signals for exploring investigation details.

### 📊 3. Risk Pulse
A visual overview of investigation risk trends.

- Displays Safe, Caution and High-Risk results.
- Tracks risk patterns over time.
- Helps users understand their overall investigation activity.

### 🚨 4. Scam of the Day
A daily scam-awareness feature that helps users recognise common scam techniques.

- Realistic scam examples.
- Highlighted suspicious phrases.
- Important warning signs.
- Practical safety recommendations.

### 🎯 5. Can You Spot the Scam?
An interactive awareness game where users identify suspicious phrases in sample messages, test their scam-detection skills and learn to recognise fraud.

### 🗺️ 6. Recent Threat Map
An interactive geographical view for exploring reported digital threats across regions, wherever reliable location information is available.

### 📄 7. Investigation Reports
Every investigation produces a structured report with:

- Final investigation verdict.
- Risk level and assessment confidence.
- Identified warning signs.
- Explanation of suspicious indicators.
- Recommended safety actions.

### 🔗 8. Evidence Trail
An interactive visual journey explaining how an investigation reaches its conclusion.

**Submitted Content → Claims → Evidence → Verification → Conclusion**

Users can explore supporting and contradicting evidence and understand how individual findings contribute to the final assessment.

### 🕸️ 9. Interactive Trust Graph
A visual node-link graph that explores relationships between submissions, domains, claims, signals, entities and probed sources.

- Interactive node selection.
- Connected relationship highlighting.
- Zoom and pan.
- Filters and labels toggle.

### 🧾 10. Trust Receipts
Generates frozen, printable records of investigation results.

- Unique receipt identifiers.
- Private-by-default receipts.
- Shareable public links.
- Sensitive information redaction.

### 🕘 11. Investigation History
Keeps previous investigations organised and accessible.

- Search past investigations.
- Filter by investigation type and risk.
- Sort investigation records.
- Reopen previous reports.
- Delete investigations with confirmation.

### 🛡️ 12. Recovery & Safety Guide
Provides practical guidance for responding to digital scams and security incidents.

Includes situation-specific recovery checklists and Indian cybercrime reporting resources, including:

- Cyber fraud helpline: **1930**
- Official reporting portal: https://cybercrime.gov.in/

-------

## AI Integration & AI-Assisted Development

TrustLens uses AI both as a core part of its investigation engine and as a development assistant throughout the project lifecycle.

### 1. AI Inside TrustLens

**Google Gemini API (`@google/genai`)** powers the AI-driven investigation capabilities.

- **Content Understanding:** Analyses suspicious messages and extracted content to understand context and identify potential scam patterns.
- **Scam Detection:** Identifies indicators such as urgency, impersonation, OTP requests, payment demands and suspicious statements.
- **Claim Analysis:** Helps break down claims and generate insights about their credibility.
- **Risk Assessment:** Assists in evaluating suspicious signals and generating structured investigation findings.
- **AI Explanations:** Generates understandable explanations and actionable safety recommendations.
- **Structured Output:** Zod validates AI-generated responses before they are used in investigation reports.

TrustLens combines Gemini's contextual understanding with rule-based detection and security checks. When Gemini is unavailable, the application can fall back to rule-based analysis.

### 2. AI-Assisted Project Development

AI tools supported the development process from initial planning to final refinement.

| Development Stage | AI Contribution |
|---|---|
| Ideation & Planning | Brainstorming features, project direction and architecture. |
| UI/UX Design | Exploring layouts, visual concepts and user interactions. |
| Frontend Development | Assistance with React components, styling and interface implementation. |
| Backend Development | Assistance with API logic, database operations and authentication. |
| Debugging | Identifying errors, troubleshooting and refining implementation. |
| Documentation | Preparing README content and technical explanations. |

**Development Tools:** ChatGPT and Antigravity.

AI-assisted tools helped accelerate development, while the team made technical decisions, integrated the components and tested the final application.

---

## 🧰 Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite 6 |
| Routing | React Router 7 |
| Styling | Tailwind CSS v4 |
| Icons | Lucide |
| Backend | Node.js, Express 4 |
| Database | MongoDB, Mongoose 8 |
| AI Integration | Google Gemini API |
| Authentication | JWT, bcryptjs |
| Validation | Zod |
| File Handling | Multer (memory storage) |

---

## 🏗️ Project Architecture

```text
TrustLens/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── assets/
│   │   └── ...
│   ├── package.json
│   └── package-lock.json
│
├── server/
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── ...
│   ├── .env.example
│   ├── package.json
│   └── package-lock.json
│
├── .gitignore
└── README.md
```

---

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have installed:

- Node.js and npm
- MongoDB
- Git
- Google Gemini API key (optional)

### 1. Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd TrustLens
```

### 2. Install Backend Dependencies

```bash
cd server
npm install
```

### 3. Configure Environment Variables

Create a `.env` file inside the `server` directory.

Copy the example configuration:

```bash
cp .env.example .env
```

For Windows, you can also copy the file manually.

Configure the following variables:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

MONGODB_URI=mongodb://127.0.0.1:27017/trustlens

JWT_SECRET=your_secure_secret
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

**Important:** Keep your `.env` file private. Never upload API keys or secrets to GitHub.

### 4. Start the Backend

From the `server` directory:

```bash
npm run dev
```

Backend API:

`http://localhost:5000`

### 5. Install Frontend Dependencies

Open a second terminal:

```bash
cd client
npm install
```

### 6. Start the Frontend

```bash
npm run dev
```

Open the URL displayed by Vite, usually:

`http://localhost:5173`

### 7. Health Check

Verify that the backend is running:

```http
GET http://localhost:5000/api/health
```

---

## 🔐 Security & Privacy

TrustLens follows security-conscious investigation practices:

- JWT authentication using `httpOnly` and `SameSite=Lax` cookies.
- Password hashing using bcryptjs.
- Zod-based input validation.
- Protected, user-scoped investigation routes.
- SSRF protection for URL investigations.
- DNS-pinned metadata probing and redirect revalidation.
- In-memory file processing with file-type validation.
- SHA-256 file fingerprinting.
- Public Trust Receipt redaction to protect sensitive information.

---

## ⚠️ Current Limitations

TrustLens is designed to support evidence-aware investigations, but some capabilities are outside the current implementation:

- WHOIS/RDAP domain-age lookups and third-party threat-intelligence blocklists are not integrated.
- Deep image forensics, including ELA, EXIF provenance, deepfake classification and reverse image search, are not integrated.
- External fact-checking APIs and automatic live web searches are not integrated.
- Assessment confidence is qualitative and is not a calibrated statistical probability.

When Gemini is unavailable, the investigation engine can fall back to heuristic-based analysis and identify the analysis mode accordingly.

---

## 🚀 Future Improvements

- Advanced voice scam investigation and audio analysis.
- Integration with external threat-intelligence databases.
- Reverse image search and advanced media forensics.
- Automated verification through trusted fact-checking sources.
- Expanded threat intelligence and relationship discovery.

---

## 🎯 Our Mission

Online scams and digital misinformation are becoming increasingly difficult to recognise.

TrustLens aims to make digital verification more accessible by bringing threat detection, evidence exploration and safety guidance into one unified platform.

**Understand the threat. Explore the evidence. Make informed decisions.**

---

### 🛡️ TrustLens
**Understand What You Can Trust.**