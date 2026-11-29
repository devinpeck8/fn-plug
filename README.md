# The FN Plug

**A modern Wi-Fi throttle for model railroads powered by JMRI.**

The FN Plug is a touch-friendly train controller for iPhone and web browsers. It connects to a JMRI installation over your local network and gives you convenient controls for locomotive speed, direction, functions, and turnouts — with game controller support built in.

> **Project status:** Active development. The iOS package is distributed as an unsigned IPA through GitHub Actions artifacts and Releases. The browser app is configured for GitHub Pages as an installable Progressive Web App (PWA).

---

## Features

- **Live locomotive throttle** — adjust speed with a responsive on-screen slider.
- **Direction control** — switch between forward and reverse.
- **Emergency stop** — send a stop command directly from the controller.
- **Locomotive functions** — access function buttons F0–F14 for supported JMRI throttle functions.
- **Keep Screen Awake** — prevents the iPhone display from automatically sleeping while FN Plug is open.
- **Turnout panel** — view, add, position, and operate turnouts from an interactive map.
- **Game controller support** — use compatible USB or Bluetooth gamepads through the browser Gamepad API.
- **JMRI connectivity** — communicate with JMRI over your layout's Wi-Fi network using its JSON WebSocket interface.
- **iPhone-focused interface** — dark FN Plug styling, touch controls, and a Capacitor-based iOS wrapper.

## Controller support

The FN Plug reads a connected gamepad through the browser's Gamepad API. D-pad left sends momentary JMRI F13 (Call Tower), and D-pad right sends momentary JMRI F6 (Crew Talk); the locomotive and command station must support the assigned functions. These labels do not provide native MTH DCS CrewTalk/TowerCom protocol support. The exact button layout depends on the controller and browser, but the current default mapping is:

| Controller input | Action |
| --- | --- |
| A / bottom face button | Momentary F2 |
| B / right face button | F1 |
| X / left face button | F0 |
| Y / top face button | Toggle direction |
| Left or right shoulder button | Emergency stop |
| D-pad up / down | Increase / decrease speed |
| D-pad left | Momentary F13 (labeled Call Tower) |
| D-pad right | Momentary F6 (labeled Crew Talk) |
| Right trigger | Increase speed proportionally |
| Left trigger | Decrease speed proportionally |
| Left stick vertical axis | Adjust speed |

Gamepad support depends on the controller, operating system, and browser. Connect the controller before or while using the app; the detected controller is shown in the interface.

## Requirements

- A computer running **JMRI** with its Web Server enabled.
- Your iPhone or browser device and the JMRI computer connected to the same local network.
- A locomotive and command-station connection configured and working in JMRI.
- A compatible browser or the iOS app.

The default JMRI JSON WebSocket address used by the app is:

```text
ws://<JMRI-COMPUTER-IP>:12080/json/v5
```

The default port may be different if you changed the JMRI Web Server configuration.

## Getting started

1. Start JMRI on the computer connected to your layout.
2. Enable the JMRI Web Server and make sure its JSON WebSocket service is available on your local network.
3. Find the computer's local IP address.
4. Open The FN Plug on a device connected to the same Wi-Fi network.
5. Enter the JMRI host address and port, then connect.
6. Enter the locomotive address and acquire its throttle.
7. Use the speed, direction, function, turnout, or gamepad controls.

**Network note:** The app is designed to connect to a JMRI server on your own local network. Your device must be able to reach the JMRI computer, and the computer's firewall must allow the configured JMRI port. Do not expose your JMRI server directly to the public internet.

## Install the web app

The web app is configured for GitHub Pages and can be added to a phone's Home Screen after the Pages deployment is enabled and completes.

- **iPhone:** Open the published site in Safari, tap Share, choose **Add to Home Screen**, and tap Add.
- **Android:** Open the site in Chrome and choose **Install app** or **Add to Home screen** from the browser menu.
- **Offline:** The service worker caches the app shell. A live connection to JMRI is still required to control locomotives and turnouts.

GitHub Pages URL (after deployment is enabled): `https://devinpeck8.github.io/fn-plug/`.

**JMRI network note:** GitHub Pages serves this PWA over HTTPS. The current JMRI connection uses an insecure `ws://` WebSocket, which browsers may block as mixed content from an HTTPS page. A secure WebSocket endpoint or same-network HTTPS reverse proxy is needed for reliable browser-based control. Do not expose JMRI directly to the public internet.

## Download

Visit the [GitHub Releases](https://github.com/devinpeck8/fn-plug/releases) page for published builds.

- **iOS:** Download the IPA release asset and sign it with a compatible sideloading service before installation. Public GitHub downloads are not automatically signed for every device.
- **Web:** The project includes the browser-based app source. A public hosted web-app URL will be added when deployment is configured.

## Development

The project uses Capacitor to package the web interface for iOS.

### Prerequisites

- Node.js 20 or newer
- npm
- Xcode on macOS for building the iOS app

### Install dependencies

```bash
npm install
```

### Build the iOS project

```bash
npx cap add ios
npm run assets
npx cap sync ios
```

Open `ios/App/App.xcworkspace` in Xcode to build and run the app.

GitHub Actions is configured to build an unsigned iOS IPA when changes are pushed and when the workflow is manually started. Check the [Actions page](https://github.com/devinpeck8/fn-plug/actions) for build status and downloadable workflow artifacts.

## Project links

- [Releases](https://github.com/devinpeck8/fn-plug/releases)
- [Builds and Actions](https://github.com/devinpeck8/fn-plug/actions)
- [Report a bug or request a feature](https://github.com/devinpeck8/fn-plug/issues)

## Disclaimer

The FN Plug is an independent community project and is not affiliated with or endorsed by JMRI, Lionel, M.T.H. Electric Trains, or other model railroad manufacturers. JMRI and other referenced product names belong to their respective owners.

---

**The FN Plug** — Your layout. Your throttle. Your control.
