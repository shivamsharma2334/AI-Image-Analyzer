# VisionLab — MERN Image Analyzer

Converted to a MERN architecture with **MongoDB Atlas + Express + React + Node**, with **LangChain + LangGraph** driving image analysis through **Groq Cloud**.

## What changed

- MongoDB Atlas database: `image_analyzer` stores analyses, images, admin users and encrypted settings.
- LangGraph workflow contains the image-analysis node; LangChain's `ChatGroq` is the model interface.
- Groq is the image-analysis provider. The model is configurable with `GROQ_VISION_MODEL`.
- Minimal React UI: Analyze, History, and Admin.
- `/admin` has email/password login using bcrypt + JWT.
- Admin can enable/disable Groq and replace the API key. The key is encrypted at rest with AES-256-GCM and is never returned to the browser.
- Removed frontend localStorage as a database fallback; MongoDB is the source of truth.

## Setup

### 1. MongoDB Atlas
Create an Atlas cluster, create a database/user, allow the application's IP, and copy the connection string.

### 2. Environment

```bash
cd backend
cp .env.example .env
```

Set:

- `MONGODB_URI`
- `MONGODB_DB_NAME=image_analyzer`
- `JWT_SECRET`
- `MASTER_ENCRYPTION_KEY`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `GROQ_API_KEY` (optional if you will add it from `/admin`)
- `GROQ_VISION_MODEL` (optional)
- `FRONTEND_ORIGIN`

The first startup creates the admin account if `ADMIN_EMAIL` and `ADMIN_PASSWORD` are provided and that email does not already exist.

### 3. Install and run

From the repository root:

```bash
npm install
npm run install:all
npm run dev
```

Frontend: `http://localhost:3000`  
API: `http://localhost:5000`

Admin: `http://localhost:3000/admin`

### Production

```bash
npm run build
cd backend
npm start
```

The backend serves `frontend/dist` after the production build.

## API

- `POST /api/analyze` — multipart image upload + optional prompt
- `GET /api/analyze/history`
- `GET /api/analyze/stats`
- `GET /api/analyze/:id`
- `POST /api/admin/login`
- `GET /api/admin/settings` — authenticated
- `PUT /api/admin/settings/groq` — authenticated
- `GET /api/admin/analyses` — authenticated
- `DELETE /api/admin/analyses/:id` — authenticated
- `DELETE /api/admin/analyses` — authenticated

## Notes

Images are stored as base64 inside MongoDB documents to keep the project self-contained. For very large production volumes, move image blobs to object storage (or MongoDB GridFS) while keeping metadata in Atlas.

Do not commit `.env`. Rotate any API key that has been exposed publicly.
