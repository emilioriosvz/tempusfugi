
# Tempus Fugi - Setup & Build Guide

Tempus Fugi is a desktop Pomodoro manager built with React, Tailwind CSS, and Electron. It features session tagging, configurable timers, and AI-powered productivity insights via the Gemini API.

## 📋 Prerequisites

Before you begin, ensure you have the following installed on your machine:
- **Node.js**: Version 18.x or higher (LTS recommended).
- **npm**: Usually comes bundled with Node.js.

## 🚀 Getting Started

### 1. Installation
Extract the project files to your desired directory and run the following command to install all necessary dependencies (including Electron and Electron Builder):

```bash
npm install
```

### 2. Running in Development
To launch the application in a window and start working:

```bash
npm start
```

### 3. API Configuration
The application uses the Gemini API for the "Insights" tab. For the insights to work, the application expects an environment variable named `API_KEY`. 

In a local development environment, you can run:
- **Windows (Command Prompt):** `set API_KEY=your_key_here && npm start`
- **Windows (PowerShell):** `$env:API_KEY="your_key_here"; npm start`
- **macOS/Linux:** `API_KEY=your_key_here npm start`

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

## 🛡 Security & Permissions
- **Remote Content**: The app uses `esm.sh` to import React and Recharts dynamically. An active internet connection is required.
- **Node Integration**: Enabled in `main.js` to allow the app to interact with the local filesystem (for `localStorage` persistence).

## 📝 License
This project is licensed under the MIT License.
