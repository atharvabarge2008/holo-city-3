# HOLO-CITY 3.0 — Deployment Instructions
_New deployment (separate from https://holo-city-3-vercel.vercel.app/)_

## Prerequisites
- GitHub account (repo will be created in Step 1)
- Vercel account (free)
- Render account (free)

---

## Step 1 — Push to GitHub

```powershell
cd "C:\Users\admin\Downloads\kiro ai\holo-city"
git remote add origin https://github.com/[YOUR-USERNAME]/holo-city-3.git
git push -u origin master
```

Create the empty repository on GitHub first (no README, no .gitignore — the local repo has them).

**After push:** send me the repo URL and I'll verify it.

---

## Step 2 — Deploy Backend to Render

1. Go to https://render.com → **New → Web Service**
2. Connect your GitHub account and select the `holo-city-3` repo
3. Render reads `render.yaml` from the repo root automatically. If it asks for manual settings, use:

| Setting | Value |
|---------|-------|
| **Name** | `holo-city-3-api` |
| **Region** | Singapore (or nearest) |
| **Branch** | `master` |
| **Runtime** | Python 3 (uses `backend/runtime.txt` → 3.11.9) |
| **Build Command** | `pip install -r backend/requirements.txt` |
| **Start Command** | `cd backend && uvicorn main:app --host 0.0.0.0 --port $PORT` |
| **Health Check Path** | `/api/health` |
| **Instance Type** | Free |

4. **Before deploying, add environment variables** (Render dashboard → Environment):

| Variable | Value | Notes |
|----------|-------|-------|
| `ADMIN_PASSWORD` | *(strong password)* | **Secret — never commit** |
| `SECRET_KEY` | *(64+ random chars)* | **Secret — never commit**. Generate: `python -c "import secrets; print(secrets.token_hex(32))"` |

5. **Ephemeral storage note:** Render Free has no persistent filesystem. The database auto-seeds on every cold start (all data is synthetic — nothing real is lost). Uploaded images are cleared on restart.

6. Wait for deployment (~3–5 min on free tier). The service URL will be:
   `https://holo-city-3-api.onrender.com`

7. **Verify:** open `https://holo-city-3-api.onrender.com/api/health` — you should see:
   ```json
   {"status": "operational", "version": "3.0.0", ...}
   ```

8. **Verify ML model loaded:** open `https://holo-city-3-api.onrender.com/api/analysis/status` — check `"ml_available": true`.

   > If `ml_available` is false, check the Render logs — the fallback retrains automatically, but if scikit-learn failed to install, the logs will show it.

9. **Add your Vercel URL to CORS** (after Step 3): edit the `ALLOWED_ORIGINS` env var in the Render dashboard to include your Vercel domain, e.g.:
   ```
   https://holo-city-3-abc123.vercel.app,http://localhost:5173
   ```

---

## Step 3 — Deploy Frontend to Vercel

> ⚠️ This must be a NEW project. Do NOT touch the existing
> `holo-city-3-vercel.vercel.app` deployment.

1. Go to https://vercel.com → **Add New → Project**
2. Import the SAME GitHub repo (`holo-city-3`)
3. Configure:

| Setting | Value |
|---------|-------|
| **Framework Preset** | Vite |
| **Root Directory** | `frontend` ← **critical** |
| **Build Command** | `npm run build` (auto-detected) |
| **Output Directory** | `dist` (auto-detected) |
| **Install Command** | `npm install` (auto-detected) |

4. **Add environment variable** (Vercel → Settings → Environment Variables):

| Variable | Value |
|----------|-------|
| `VITE_API_URL` | `https://holo-city-3-api.onrender.com/api` |

5. Deploy. Your new URL will be `https://holo-city-3-[random].vercel.app`
   (distinct from the existing `holo-city-3-vercel.vercel.app`).

6. **Verify:** open the new URL, check the Dashboard page loads real data (not connection errors).

---

## Step 4 — Connect the Two

1. Copy your new Vercel URL from Step 3
2. In Render dashboard → Environment → edit `ALLOWED_ORIGINS`:
   ```
   https://your-new-vercel-url.vercel.app,http://localhost:5173
   ```
3. Save (triggers a redeploy)
4. Open the new Vercel frontend → Dashboard → data should now load from the Render backend

---

## Environment Variables Reference

### Frontend (Vercel)
| Variable | Example | Required |
|----------|---------|----------|
| `VITE_API_URL` | `https://holo-city-3-api.onrender.com/api` | Yes (production) |

### Backend (Render)
| Variable | Example | Required |
|----------|---------|----------|
| `ADMIN_PASSWORD` | *(strong password)* | Yes |
| `SECRET_KEY` | *(64 hex chars)* | Yes |
| `ALLOWED_ORIGINS` | `https://your-vercel.vercel.app,http://localhost:5173` | Yes |
| `DATABASE_URL` | `sqlite:////var/data/holo_city.db` | Set by render.yaml |
| `UPLOAD_DIR` | `/var/data/uploads` | Set by render.yaml |
| `MAX_UPLOAD_MB` | `10` | Set by render.yaml |

---

## Free-Tier Caveats

| Issue | Impact | Mitigation |
|-------|--------|------------|
| Render free tier spins down after 15 min idle | First request after idle takes ~30s to wake | Acceptable for demo; mention it to judges |
| SQLite at /tmp (ephemeral) | Database and uploads wiped on every deploy/restart; re-seeded automatically at startup (~2 s) | Demo fully functional; no real data is ever lost |
| No real geographic data | Synthetic city everywhere | Documented; by design |

---

## Manual Browser Verification Checklist

After both services are deployed, open the new Vercel URL and verify:

1. [ ] Landing page loads with hero + features
2. [ ] Dashboard shows stats (15 buildings, 56 road segments) and charts
3. [ ] **3D Digital Twin**: city renders, orbit/zoom works
4. [ ] Click a building → info panel appears
5. [ ] Click "Run AI Condition Assessment" → condition + recommendations show
6. [ ] Flood Simulation: set 100 mm/hr, 4 hr, Run → flood map + affected buildings
7. [ ] Emergency Routing: Calculate route → path highlighted; block a road → recalculate
8. [ ] AI Analysis: upload any JPEG → ML condition card with probability bars
9. [ ] Data page: charts render
10. [ ] Admin login at `/admin/login` (use your ADMIN_PASSWORD)

**Screenshot list for submission** (capture while verifying):
1. 3D city overview
2. Building selected + AI assessment result
3. AI Analysis ML condition card (probabilities visible)
4. Flood simulation map
5. Emergency route (before + after blocking a road)
6. Dashboard with charts

---

## Rollback

Each deploy on Vercel/Render is versioned — use the dashboard's rollback to any prior deploy. Git history provides source-level rollback (`git revert`).
