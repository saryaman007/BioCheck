# BioCheck: Firebase AI Logic, App Check & Gemini Nano Setup

This guide explains how BioCheck uses **Firebase AI Logic**, **Firebase App Check**, and **Gemini Nano** (hybrid on-device + cloud inference).

---

## 1. Architecture Overview

```
                      +---------------------------------------+
                      |               BioCheck                |
                      |          (React + TypeScript)         |
                      +-------------------+-------------------+
                                          |
                      +-------------------+-------------------+
                      |         Literature Retrieval          |
                      |      PubMed & Europe PMC APIs         |
                      +-------------------+-------------------+
                                          |
                               [ Retrieved Papers ]
                                          |
                                          v
                      +-------------------+-------------------+
                      |        Firebase AI Logic SDK          |
                      |   (firebase/ai + firebase/app-check)  |
                      +-------------------+-------------------+
                                          |
                   Hybrid Inference Routing (PREFER_ON_DEVICE)
                                          |
                     +--------------------+--------------------+
                     |                                         |
            [Gemini Nano Available?]                           |
              /                     \                          |
           YES                       NO                        |
            v                         v                        |
+-----------------------+  +------------------------+          |
|  Gemini Nano          |  |  Gemini 2.5 Flash      |          |
|  (On-Device Inference)|  |  (Google AI Cloud)     |          |
|  - Instant Latency    |  |  - Full Multimodal     |          |
|  - Zero API Cost      |  |  - Deep Synthesis      |          |
|  - 100% Client Privacy|  |  - Secured by App Check|          |
+-----------------------+  +------------------------+          |
            \                         /                        |
             +-----------+-----------+                         |
                         |                                     |
                         v                                     |
              [ Structured Assessment ]                        |
              - Scientific Verdict                             |
              - Supporting & Contradicting Evidence            |
              - Study Quality & Limitations                    |
              - Citation Validation                            |
```

---

## 2. Firebase Project & AI Logic Provisioning

1. Go to the [Firebase Console](https://console.firebase.google.com/) and select or create your Firebase project.
2. Register a **Web App** under **Project Settings > General > Your Apps**.
3. Provision Firebase AI Logic using the Firebase CLI in your project terminal:
   ```bash
   npx -y firebase-tools@latest init ailogic
   ```
   *Note: This enables the Gemini Developer API in the Google Cloud / Firebase console.*

---

## 3. Firebase App Check Configuration

App Check ensures that only your legitimate web application can call your Firebase AI backend, preventing unauthorized script scrapers and quota abuse.

### Production Setup (reCAPTCHA)
1. In the [Google reCAPTCHA Console](https://www.google.com/recaptcha/admin), create a **reCAPTCHA Enterprise** or **reCAPTCHA v3** key for your production domain.
2. In the [Firebase Console](https://console.firebase.google.com/) navigate to **App Check > Apps**, select your web app, and register your reCAPTCHA site secret.
3. Add your reCAPTCHA site key to `.env`:
   ```env
   VITE_FIREBASE_RECAPTCHA_SITE_KEY=your_recaptcha_site_key
   VITE_FIREBASE_RECAPTCHA_ENTERPRISE=false
   ```

### Localhost Development (Debug Tokens)
When running locally (`localhost:5173`), standard reCAPTCHA attestation fails. BioCheck is pre-configured to automatically enable debug tokens in development:
1. Start your local dev server (`npm run dev`).
2. Open the browser Developer Console (`F12`).
3. Look for the logged debug token:
   ```
   AppCheck debug token: 123a4567-b89c-12d3-e456-789012345678
   ```
4. Copy the UUID and register it in the Firebase Console under:
   **App Check > Apps > [Your Web App] > Manage debug tokens > Add debug token**.

---

## 4. Enabling Gemini Nano On-Device Inference (Chrome)

BioCheck is configured with `InferenceMode.PREFER_ON_DEVICE`. When users visit the app in a browser with Gemini Nano enabled, prompts execute **100% locally on their device**. If Gemini Nano is not available, it automatically falls back to **Gemini 2.5 Flash** in the cloud.

To enable Gemini Nano locally in Google Chrome:
1. Open Google Chrome (version 128 or newer, Dev, Canary, or Stable with experimental AI).
2. Go to `chrome://flags/#prompt-api-for-gemini-nano` -> Set to **Enabled**.
3. Go to `chrome://flags/#optimization-guide-on-device-model` -> Set to **Enabled (BypassPerfRequirement)**.
4. Relaunch Chrome.
5. In Chrome, go to `chrome://components` and find **Optimization Guide On Device Model**. Click **Check for update** to download the Gemini Nano model binaries.
6. Once downloaded, BioCheck will display `⚡ On-Device: Gemini Nano` on assessment reports!

---

## 5. Environment Variables

Your `.env` has been populated with your Firebase project (`biocheck-7209b`):

```env
# Firebase Configuration
VITE_FIREBASE_API_KEY=AIzaSyC758uqVoXGPOAbA6BpycShDrkjrhrKp_0
VITE_FIREBASE_AUTH_DOMAIN=biocheck-7209b.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=biocheck-7209b
VITE_FIREBASE_STORAGE_BUCKET=biocheck-7209b.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=114951222448
VITE_FIREBASE_APP_ID=1:114951222448:web:d4507487ff06081a6e7775
VITE_FIREBASE_MEASUREMENT_ID=G-ZSKCBJSZT6

# Firebase App Check
VITE_FIREBASE_RECAPTCHA_SITE_KEY=
VITE_FIREBASE_RECAPTCHA_ENTERPRISE=false
```
