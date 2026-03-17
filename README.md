# Chrome Prompt API Playground

A polished React + Vite playground for testing Chrome's on-device Prompt API with real-time streaming output, generation controls, and model availability feedback.

## Overview

This project is a local UI for experimenting with the Chrome Prompt API in a more practical way than raw examples. It lets you submit prompts, tune generation settings, inspect model readiness, and watch responses stream into the interface as they are generated.

## Features

- Real-time streaming responses
- Adjustable `temperature` and `topK` controls
- Model availability and download status feedback
- Prompt form designed around the user gesture requirement
- Responsive UI built with React and Material UI
- Local development setup with Vite

## Tech Stack

- React
- Vite
- Material UI
- Chrome Prompt API

## Requirements

- Google Chrome or Chrome Canary with support for on-device AI features
- Prompt API-related flags enabled in Chrome

Official documentation:

https://developer.chrome.com/docs/ai/prompt-api

## Getting Started

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm start
```

You can also run:

```bash
npm run dev
```

Then open the local URL shown by Vite in your browser.

## Notes

- If the model status is `downloadable`, the first submission may trigger local model preparation.
- If the model status is `downloading`, wait for completion and try again.
- This project depends on experimental Chrome APIs, so behavior may change as the platform evolves.

## License

MIT
