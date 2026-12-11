<div align="center">

<img src="./assets/readme/hero-banner.svg" alt="QualiPea — Spanish Peanut Kernels Grading and Post-Harvest Recommendations" width="100%"/>

<br/><br/>

[![Expo](https://img.shields.io/badge/Expo-~58.0.0-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React_Native-19.3-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactnative.dev)
[![Raspberry Pi 5](https://img.shields.io/badge/Raspberry_Pi_5-10.42.0.1:8000-C51A4A?style=for-the-badge&logo=raspberrypi&logoColor=white)](#-raspberry-pi-5-integration)
[![Android APK](https://img.shields.io/badge/Android-EAS_APK-3DDC84?style=for-the-badge&logo=android&logoColor=white)](#-building-the-android-apk)

<br/>

**Spanish Peanut Kernels Grading and Post-Harvest Recommendations**

[Grading Classes](#-grading-classes) • [Features](#-features) • [Architecture](#-architecture) • [Raspberry Pi 5 API](#-raspberry-pi-5-integration) • [Getting Started](#-getting-started) • [Build APK](#-building-the-android-apk)

</div>

---

## 🥜 Grading Classes

QualiPea evaluates Spanish peanut kernel samples across **four** quality classes using a dominant-class grading algorithm based on detected kernel counts:

| Class | Code | Description |
| :--- | :--- | :--- |
| **Extra Class** | `EX` | Superior whole-kernel quality with uniform size and clean seed coat |
| **Class I** | `I` | Good commercial whole kernels with minimal surface blemishes |
| **Class II** | `II` | Acceptable kernels with visible variation, splits, or minor blemishes |
| **Defect** | `DF` | Visibly defective kernels requiring isolation and sample inspection |

---

## ✨ Features

| Area | Highlights |
| :--- | :--- |
| **Interactive Launch** | Dark-emerald Splash screen with a root-anchored elastic swipe-up arrow + 4-step Onboarding flow |
| **Raspberry Pi 5 Chamber & Demo Mode** | Connects to the Raspberry Pi 5 imaging chamber (`http://10.42.0.1:8000`) with live MJPEG preview, full-res capture, and isolated Demo Mode |
| **Dominant-Class Grading** | Aggregates per-class kernel counts, computes class percentages, flags ambiguous ties or 0-kernel captures, and triggers defect warnings at ≥1% |
| **Clean Result & Zoom** | Displays the original unannotated sample photo (with pinch/double-tap zoom), read-only AI defect status, and class distribution |
| **Post-Harvest Recommendations** | Expandable class-based accordion cards for every detected class (`count > 0`) with provisional handling and storage guidance |
| **History & Pagination** | Filter by `All`, `Today`, class, `Flagged`, or `Oldest first` with 10-record pagination and full-history export |
| **Dashboard pricing and analytics** | Tap **Dashboard** in the bottom bar, between Scan and Settings. **Reference market price** is the first card, above Scan Distribution. Choose a location or tap refresh to check PSA OpenSTAT. |

[See the pricing screen and application revision checklist](REVISION_CHECKLIST.md).
| **Preferences** | Light/dark themes, animations toggle, sound & haptics toggle, skip scan prep, and configurable Pi 5 URL |

---

## 🧭 Architecture

<img src="./assets/readme/architecture.svg" alt="QualiPea Mobile App to Raspberry Pi 5 YOLO11-cls Architecture" width="100%"/>

---

## 🍓 Raspberry Pi 5 Integration

When **Demo mode** is turned **OFF** in **Settings**, QualiPea communicates directly with your Raspberry Pi 5 server over local Wi-Fi or hotspot.

- **Default Server URL:** `http://10.42.0.1:8000` *(editable anytime in **Settings → Raspberry Pi 5 server URL**)*
- **Health Endpoints:** `GET /status` → fallback `/health` → fallback `/`
- **Live Stream:** `GET /stream` *(MJPEG)* or `GET /live`
- **Capture:** `POST /capture` → returns `capture_id`, `image_url`, and `quality`
- **Analysis:** `POST /analyze` with `{"capture_id": "...", "preview": false}` → returns unannotated `image_url`, `counts`, `total_kernels`, `avg_confidence`, and optional `kernels`

> Both Android (`usesCleartextTraffic: true`) and iOS (`NSAllowsArbitraryLoads: true`) are preconfigured in [app.json](app.json) so local `http://` LAN requests work cleanly in standalone builds.

---

## 📁 Project Structure

```text
qualipea-expo/
├── App.jsx                    # Root entry wrapping AppProvider and Navigator
├── app.json                   # Expo manifest, camera/audio permissions & EAS config
├── eas.json                   # EAS Build profiles (Android APK)
├── assets/
│   ├── fonts/                 # OpenRunde typography (Regular, Medium, Semibold, Bold)
│   ├── readme/                # Custom vector SVGs for README documentation
│   └── sounds/                # Custom WAV audio cues (boot, shutter, nav, grades)
└── src/
    ├── api.js                 # Raspberry Pi 5 HTTP health, capture & strict response validation
    ├── AppContext.jsx         # Global state, Pi 5 sync, AsyncStorage persistence & toggles
    ├── grading.js             # Authoritative dominant-class grading & defect warning rules
    ├── pricing.js             # Modular optional pricing stub (disabled by default)
    ├── Navigator.jsx          # Screen router with directional transitions & gestures
    ├── storage.js             # Durable local image & AsyncStorage helpers
    ├── theme.js               # Light/dark palettes, grade colors, strict grade parser & AnimCtx
    ├── data.js                # Class descriptions, provisional recommendations & sample demo data
    ├── sound.js               # Audio playback engine
    ├── components/            # TabBar, SheetModal, ImageViewerModal, Kernel SVG, Ring, Bar, Card, Btn
    └── screens/               # Splash, Onboarding, Home, ScanPrep, Scanner, Processing,
                               # Result, Recommendations, History, Dashboard, Settings
```

---

## 🛠️ Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start the Expo dev server
npx expo start
```

Scan the QR code with **Expo Go** (or press `a` for Android emulator / `w` for web).

---

## 📦 Building the Android APK

QualiPea is preconfigured with [eas.json](eas.json) to build an installable standalone Android `.apk` via **EAS Build**:

```bash
npx eas-cli login
npx eas-cli build -p android --profile preview
```

Once the cloud build finishes, open the EAS build URL to download or QR-install the `.apk` directly onto any Android device.

---

<div align="center">

<sub>Built with 🥜 for Spanish Peanut Kernels Grading and Post-Harvest Recommendations.</sub>

</div>
