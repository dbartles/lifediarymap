# LifeDiaryMap

A self-hosted interactive life diary web app. A scrollable timeline (left) is bidirectionally synced to an animated map (right). As you scroll through life events, the map flies to each location and draws the route.

**Tech:** SvelteKit · SQLite · Leaflet.js · OSRM routing · Nominatim geocoding · Claude AI parsing

---

## Quick Start

### With Docker (recommended)

```bash
# 1. Copy the example env file and fill in your password
cp .env.example .env
# Edit .env — at minimum set DIARY_PASSWORD and SESSION_SECRET

# 2. Start the app
docker compose up --build -d

# 3. Open http://localhost:3000 and log in
```

### Running locally (Node 20+)

```bash
npm install
cp .env.example .env   # fill in DIARY_PASSWORD, SESSION_SECRET

npm run dev            # development server on http://localhost:5173
# or:
npm run build && node build   # production server on http://localhost:3000
```

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `DIARY_PASSWORD` | Yes | Password to log into the app |
| `SESSION_SECRET` | Yes | Random string for session signing (64+ chars) |
| `ORIGIN` | Production | Your public URL e.g. `https://diary.example.com` |
| `DB_PATH` | No | Path to SQLite file (default: `./data/diary.db`) |
| `OSRM_BASE_URL` | No | OSRM routing server (default: public demo) |
| `ANTHROPIC_API_KEY` | No | Enables AI biography parsing |

Generate a session secret: `openssl rand -hex 32`

---

## Adding Diary Entries

### Method 1 — CSV Import (bulk)

Go to **Admin → Import → CSV tab**. Paste CSV with these columns:

```csv
type,title,description,category,travel_mode,date_start,date_end,location_name,dest_name,companions
point,Born in London,,life_event,none,1985-03-14,,London UK,,
point,Childhood Home,Grew up here,dwelling,none,1985-03-14,2003-06-30,Oxford UK,,
trip,First Holiday,Family trip,vacation,flight,1998-07-15,1998-07-22,London UK,Florence Italy,"Mum, Dad"
trip,University Move,,graduation,drive,2003-09-01,,Oxford UK,Edinburgh UK,
trip,Emigrated to Canada,,dwelling,flight,2010-04-01,,Edinburgh UK,Vancouver Canada,
```

**Column reference:**

| Column | Values | Notes |
|---|---|---|
| `type` | `point` or `trip` | Use `trip` when there is a destination |
| `category` | See below | Controls icon color on map |
| `travel_mode` | `none` `flight` `drive` `walk` `hike` `camping` `boat` `road_trip` `work_trip` | Determines routing method |
| `date_start` | `YYYY-MM-DD` | Required |
| `date_end` | `YYYY-MM-DD` | Optional, for multi-day events |
| `location_name` | Any place name | Geocoded automatically via Nominatim |
| `dest_name` | Any place name | Required for `trip` entries |
| `companions` | Comma-separated names | Optional |

**Categories:**

| Key | Label | Default travel mode |
|---|---|---|
| `vacation` | Vacation | flight |
| `dwelling` | Dwelling Place | none |
| `graduation` | Graduation | none |
| `citizenship` | Citizenship | none |
| `new_job` | New Job | none |
| `work_trip` | Work Trip | flight |
| `camping` | Camping Trip | drive |
| `hiking` | Hiking Trip | walk |
| `road_trip` | Road Trip | drive |
| `boat` | Boat / Cruise | boat |
| `life_event` | Life Event | none |
| `medical` | Medical | none |
| `family` | Family Event | none |
| `other` | Other | none |

**Notes:**
- After import, Nominatim geocodes each location (1+ second per location, free)
- Routes are generated immediately for trips — OSRM for driving/walking, geodesic arc for flights/boats
- The app also accepts JSON import (same fields, array of objects)

---

### Method 2 — AI Biography Parser

Go to **Admin → Import → AI Parse tab**. Paste any narrative text — a biography, journal entry, memoir — and Claude AI will extract events, dates, and locations automatically.

- Review the parsed entries before confirming import (you can edit or delete individual entries)
- Low-confidence entries are highlighted in red
- Requires `ANTHROPIC_API_KEY` in your `.env`

---

### Method 3 — Edit form (one entry at a time)

Go to **Admin → Entries**, click any row to open the full edit form. You can also edit coordinates directly if geocoding gave you the wrong location.

---

## Editing Route Shapes (QGIS Workflow)

Auto-generated routes are sometimes wrong — especially for hiking trails, coastal paths, or routes across borders where OSRM has no road data. You can fix these manually in QGIS.

### Step 1 — Export

Go to **Admin → Export** and click **Download GeoJSON**. This downloads `lifediary-routes.geojson` — a standard GeoJSON FeatureCollection where:
- Trip entries → `LineString` features (the route path)
- Point entries → `Point` features (the location)
- Every feature has an `id` property matching the database ID

### Step 2 — Open in QGIS

1. Open QGIS (free download at [qgis.org](https://qgis.org))
2. **Layer → Add Layer → Add Vector Layer** → browse to `lifediary-routes.geojson`
3. The routes appear as lines on a map

### Step 3 — Edit route geometry

1. Click the layer in the **Layers panel** to select it
2. Click the **pencil icon** (Toggle Editing) in the toolbar
3. Select the **Vertex Tool** (V key)
4. Click any route line to see its vertices
5. Drag vertices to reshape the path, or right-click to add/remove vertices
6. You can also delete a feature and draw a new one with the **Add Line Feature** tool

### Step 4 — Save and re-import

1. Click **Save Layer Edits** (Ctrl+S in QGIS)
2. **Right-click layer → Export → Save Features As** → choose GeoJSON format → save
3. Back in the app, go to **Admin → Export → Step 3: Re-import Edited Routes**
4. Upload your saved GeoJSON file and click **Import Routes**

Routes imported from QGIS are marked `manual` — they are **never overwritten** by the auto-generator, even if you change the travel mode later. To unlock a manual route, go to the entry edit form and click "Reset to Pending".

### Route generation status

| Status | Meaning |
|---|---|
| `generated` | Auto-generated by OSRM or geodesic arc |
| `pending` | Waiting to be generated (click Generate in Admin → Routes) |
| `manual` | Hand-edited in QGIS — protected from auto-generation |

---

## Route Generation

Go to **Admin → Routes** to see pending/generated/manual counts and run batch generation.

Routes are generated automatically on import. They go `pending` again if you change an entry's coordinates or travel mode (unless the route is `manual`).

- **Flights and boats**: smooth geodesic great-circle arc
- **Driving / road trips / work trips**: real road route via OSRM
- **Walking / hiking / camping**: walking path via OSRM
- **Fallback**: if OSRM fails or times out, a geodesic arc is used

The public OSRM demo server is rate-limited to ~1 request/second. For large imports, route generation runs in the background with a live progress bar. For production use, you can run your own OSRM instance (see `docker-compose.yml` for the commented-out service).

---

## Updating the App

```bash
# On your server:
docker compose pull
docker compose up -d --build
```

Your database is in the `./data/` volume and is preserved across updates.

---

## Map and Themes

Switch between **Terminal** (green-on-black, CartoDB Dark Matter tiles) and **Oregon Trail** (sepia, OpenStreetMap tiles) in **Admin → Settings**.

---

## File structure for data

```
lifediarymap/
├── data/
│   └── diary.db          # Your SQLite database (back this up!)
├── uploads/
│   └── images/           # Future: attached images
└── .env                  # Your secrets and config
```

Back up `data/diary.db` regularly — it contains everything.
