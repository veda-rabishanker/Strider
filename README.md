<div align="center">
  <img src="assets/images/strider-logo.png" alt="Strider" width="420" />

  <h1>Strider</h1>

  <p><strong>An accessible walking companion for blind and low-vision people.</strong></p>
  <p>Collar-camera obstacle cues, crosswalk drift assistance, spoken walking directions, and community-reported route alerts—designed to complement a white cane, never replace it.</p>

  <p>
    <img alt="Expo SDK 58" src="https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white" />
    <img alt="React Native 0.88" src="https://img.shields.io/badge/React_Native-0.88-20232A?logo=react&logoColor=61DAFB" />
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" />
    <img alt="Python 3" src="https://img.shields.io/badge/Python-3-3776AB?logo=python&logoColor=white" />
    <img alt="MIT license" src="https://img.shields.io/badge/License-MIT-6CF2D2" />
  </p>
</div>

> [!IMPORTANT]
> Strider is a research prototype, not a certified mobility or safety device. It never says a path or crossing is safe, and it must not replace a white cane, guide dog, orientation and mobility training, or the user’s own judgment.

## Why Strider

A white cane is excellent at finding the ground and nearby obstacles. Some hazards—head-height branches, objects farther ahead, and drift during a street crossing—benefit from an additional signal. Strider explores that layer with short spoken and haptic cues while deliberately avoiding “all clear” language.

### What is implemented

| Capability | What it does | Current state |
| --- | --- | --- |
| Obstacle guidance | Detects named obstacles, approaching people or vehicles, head-height hazards, and drops | Bench-tested; collar thresholds still need field tuning |
| Crosswalk assistance | Uses phone motion sensors and route crossings to detect sideways drift | Core logic tested; route-aware flow needs more device walks |
| Walking directions | Searches nearby places, compares alternatives, and speaks maneuvers | Implemented with public routing services |
| Route Alerts | Shares static obstacle sightings and warns before mapped hazards | Supabase backend verified; end-to-end walks remain limited |
| Accessible input | Keyboard, speech, and six-dot braille destination entry | Implemented; speech requires a development build |
| Companion hardware | ESP32-CAM collar and optional haptic wristband firmware | Prototype hardware and printable enclosure included |

The detailed verification record and hardware notes live in [`docs/HANDOFF.md`](docs/HANDOFF.md).

## System at a glance

```mermaid
flowchart LR
    CAM[ESP32-CAM<br/>collar camera] -->|MJPEG over local Wi-Fi| APP[Expo / React Native app]
    CAM -->|optional bench path| CV[Python + ONNX Runtime]
    CV -->|live cues and sightings| APP
    APP --> MOTION[Phone motion + GPS<br/>crosswalk drift detection]
    APP --> ROUTING[Valhalla + OpenStreetMap<br/>walking routes and crossings]
    APP --> MAP[(Supabase + PostGIS<br/>community obstacle map)]
    APP --> WRIST[Optional ESP32<br/>haptic wristband]
```

The intended product path runs perception on the phone. The Python viewer remains a useful test bench and fallback while on-device performance is validated.

### Safety principles

- Add information; never replace established mobility tools.
- Say what was detected, not that a route is clear or a crossing is safe.
- Keep cues short and prioritize the most urgent event.
- Never upload moving people, bicycles, or vehicles to the community map.
- Degrade honestly when the camera, location, network, or backend is unavailable.

## Repository map

```text
src/app/                 Expo Router screens
src/components/          Accessible reusable UI
src/hooks/               Device, guidance, and data-flow hooks
src/lib/                 Pure routing, detection, map, and cue logic
computer-vision/         Python detector, viewer, firmware, and enclosure
supabase/migrations/     PostGIS obstacle-map schema and RPCs
plugins/                 Expo config plugin for bundled ONNX models
docs/                    Build guides, validation notes, and handoffs
```

## Getting started

### Prerequisites

- Node.js 22 or newer
- npm (the repository uses `package-lock.json`)
- A physical phone for motion, location, camera-network, and haptic testing
- Python 3.11+ for the computer-vision bench tools

This project uses Expo SDK 58 and Continuous Native Generation; `ios/` and `android/` are generated and intentionally not committed. See the [Expo SDK 58 reference](https://docs.expo.dev/versions/v58.0.0/) and [development build guide](https://docs.expo.dev/develop/development-builds/introduction/).

### Install and run the app

```bash
npm install
npx expo start
```

Expo Go can exercise screens that only use its bundled native modules. Speech recognition and on-device ONNX inference require a development build:

```bash
npx expo prebuild --clean
npx expo run:ios --device
# or
npx expo run:android --device
```

For a cloud build, use `npx eas-cli@latest build --profile development --platform ios|android`. The full iPhone and model-bundling procedure is in [`docs/IPHONE-BUILD.md`](docs/IPHONE-BUILD.md).

### Configure local environment values

```bash
cp .env.example .env.local
```

On PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Set the public Supabase URL and publishable/anon key in `.env.local`. Never add a secret or service-role key. Without those values, Strider uses an empty in-memory map that stays on the current device.

Model weights, local environment files, recordings, datasets, generated native projects, and device Wi-Fi credentials are ignored by Git.

## Computer-vision bench

The bench pipeline accepts a webcam or ESP32-CAM stream, runs YOLOE-26n and Depth Anything V2 Small through ONNX Runtime, tracks motion, and emits one prioritized cue.

```bash
cd computer-vision
python -m pip install -r requirements.txt
python detector/download_model.py
python viewer/server.py
```

Open `http://127.0.0.1:8080`. Detector weights are not stored in Git; export instructions, licenses, controls, and hardware caveats are in the [`computer-vision` guide](computer-vision/README.md).

## Quality checks

Run these before opening a pull request:

```bash
npx expo lint
npx tsc --noEmit
npx expo-doctor
```

Pure TypeScript tests use Node’s built-in test runner:

```bash
node --experimental-strip-types --test src/lib/veer.test.ts src/lib/height.test.ts src/lib/sighting-bridge.test.ts src/lib/live-cues.test.ts
node --experimental-strip-types --import ./src/lib/obstacle-map/test-resolve.mjs --test src/lib/obstacle-map/*.test.ts src/lib/routing/*.test.ts src/lib/session-indicators.test.ts src/lib/wrist-cues.test.ts
node --experimental-strip-types --import ./src/lib/obstacle-map/test-resolve.mjs --test src/lib/detector/*.test.ts
```

Python tests do not require a camera or model weights:

```bash
cd computer-vision
python -m pytest detector tools -q
```

## Data flow and privacy

- Camera video stays on the local network unless a developer deliberately records it.
- Public routing and geocoding services receive route endpoints or place searches.
- Supabase receives static obstacle sightings with location, accuracy, time, confidence, and an app-generated device identifier.
- Local logs and recordings are ignored by Git.

Before any real deployment, replace community-operated routing endpoints with a service that has an appropriate production agreement and complete a formal privacy, security, accessibility, and safety review.

## Known limitations

- This repository is a prototype with unfinished field validation, not a production release.
- On-device perception is implemented primarily for iOS and has not been benchmarked across supported phones.
- Monocular depth is unreliable on glass, mirrors, low light, and thin objects.
- Collar placement, lens angle, clothing movement, and power quality materially affect results.
- Cue preferences are not yet wired into delivery behavior.
- Public Valhalla and Overpass instances are suitable for development, not guaranteed production traffic.

## Contributing

Start with [`docs/HANDOFF.md`](docs/HANDOFF.md); it records what has and has not been tested. Keep route files inside `src/app/`, put pure logic in `src/lib/`, preserve screen-reader labels and large touch targets, and add tests beside pure modules.

When changing Expo or React Native behavior, consult the versioned [Expo SDK 58 documentation](https://docs.expo.dev/versions/v58.0.0/) rather than relying on older examples.

## License

Project source is available under the [MIT License](LICENSE). Third-party models, datasets, services, fonts, and dependencies retain their own licenses and terms; notably, review the model licensing notes before redistributing detector weights.
