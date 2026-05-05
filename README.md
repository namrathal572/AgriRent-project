# AgriRent - Local Setup Guide

Follow these steps to run the AgriRent application on your own computer (laptop/desktop).

## Prerequisites

1.  **Node.js**: Install version 18 or higher from [nodejs.org](https://nodejs.org/).
2.  **Code**: Download the project files as a ZIP or clone the repository.

## Installation

Open your terminal (Command Prompt, PowerShell, or Terminal) in the project folder and run:

```bash
npm install
```

## Running the App

To start the development server with the Express backend and Vite frontend:

```bash
npm run dev
```

The app will be available at:
-   **Laptop**: `http://localhost:3000`
-   **Phone**: Use the IP address shown in the terminal (ensure your phone is on the same Wi-Fi).

## Android Studio Integration

To run this app in Android Studio (as a mobile app):

1.  Create a new **Empty Activity** project in Android Studio.
2.  Add a **WebView** to your main layout.
3.  In `MainActivity.java` (or `.kt`), enable JavaScript and point the WebView to your hosted URL:
    -   If running locally: `http://YOUR_LAPTOP_IP:3000`
    -   If using the Shared URL: `https://...asia-east1.run.app`

```java
WebView myWebView = (WebView) findViewById(R.id.webview);
myWebView.getSettings().setJavaScriptEnabled(true);
myWebView.loadUrl("YOUR_APP_URL");
```

## Production Build

To build the static files for production:

```bash
npm run build
npm start
```
