# Real-Time Web Video Editing Server

A deployable web-based video editing server with real-time timeline sync, media upload/import, Pixabay search, project persistence, and browser-accessible editor UI.

## Features
- Express backend with Socket.IO real-time project rooms
- Media upload (drag/drop or file picker)
- URL-based media import with safe content-type checks
- Pixabay stock search integration
- Project save/load with undo-ready timeline model
- Multi-user live timeline updates
- Basic preview pipeline (clip trim + timeline)
- Deployment-ready Dockerfile + GitHub Actions CI

## Quick start
1. Install dependencies
   ```bash
   npm install
   ```
2. Create environment file
   ```bash
   cp .env.example .env
   ```
3. Run development server
   ```bash
   npm run dev
   ```
4. Open `http://localhost:5173`

## Environment variables
- `PORT` (default: `5173`)
- `BASE_URL` (default: `http://localhost:5173`)
- `PIXBAY_API_KEY` (optional for stock search)
- `MAX_UPLOAD_MB` (default: `500`)

## API overview
- `POST /api/upload` — upload local media
- `POST /api/import/url` — import media from URL
- `GET /api/pixabay/search?q=...&type=videos|images` — stock search
- `GET /api/projects/:id` — get project data
- `PUT /api/projects/:id` — save project data
- `GET /api/health` — health check

## Real-time events
- Client emit: `project:join`, `timeline:update`
- Server emit: `timeline:updated`

## Deployment
- Docker included (`Dockerfile`).
- GitHub Actions workflow (`.github/workflows/ci.yml`) runs lint + tests.
- For auto-deploy, connect this repo to Render/Railway/Fly.io and enable deploy-on-push.

