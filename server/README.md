# EchoAssist Server

Node/Express + MongoDB (Mongoose) API for the browser DAW.

## Setup

1) Create `server/.env` from the example:

- Copy `server/.env.example` to `server/.env`
- Set `MONGODB_URI` (local MongoDB or MongoDB Atlas)
- Set `CORS_ORIGIN` to your client URL (Vite default: `http://localhost:5173`)

2) Install and run:

```bash
cd server
npm install
npm run dev
```

Optional: seed a few presets:

```bash
npm run seed
```

## API

- `GET /api/health`
- `GET /api/projects`
- `POST /api/projects`
- `GET /api/projects/:projectId`
- `PATCH /api/projects/:projectId`
- `DELETE /api/projects/:projectId`
- `GET /api/projects/:projectId/tracks`
- `POST /api/projects/:projectId/tracks`
- `PATCH /api/tracks/:trackId`
- `DELETE /api/tracks/:trackId`
- `GET /api/presets?instrumentType=...`
- `POST /api/presets`
- `POST /api/ai/suggest` (MVP prompt -> FX suggestion)

