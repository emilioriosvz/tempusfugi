
# ☠️ Tempus Fugi - Setup & Build Guide

Tempus Fugi is a desktop Pomodoro manager built with React, and Electron. It features session tagging, configurable timers.

## 🚀 Getting Started
### 1. Installation
```bash
npm install
```

### 2. Running in Development
To launch the application in a window and start working:

```bash
npm start
```

## 📦 Building for Production

We use `electron-builder` to package the application into a standalone executable.

### Build Commands

- **Test Build (Unpacked):**
  Generates the executable in a subfolder without creating an installer. Good for a quick check.
  ```bash
  npm run pack
  ```

- **Full Distribution (Installer):**
  Creates an installer (e.g., `.exe` on Windows, `.dmg` on macOS, `.AppImage` on Linux).
  ```bash
  npm run dist
  ```

### Build Outputs
All generated binaries will be located in the `dist/` folder at the project root.

## 🛠 Project Structure

- `main.js`: Electron's main process (handles window management).
- `index.html`: The entry point for the renderer process.
- `index.tsx`: Main React application logic.
- `components/`: UI components (Timer, Stats, Settings, History).
- `services/`: External integrations (Gemini API).
- `types.ts`: TypeScript definitions and shared constants.
- `package.json`: Manifest file containing scripts and dependencies.

## 📝 License
This project is licensed under the MIT License.
