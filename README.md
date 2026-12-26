# IB Intermodal Prototype 1 – Booking & Settlement Data Demo (Vertt × SBB)

A clickable booking demo for the Innovation Booster project "Seamless Data Exchange and Payment Settlement Layer among Transport Providers". For any two Swiss addresses it builds a door-to-door trip live – a **Vertt** ride to a station, an **SBB** train, a Vertt ride to the destination – shows price and CO₂ per carrier, and produces the **B2B settlement data** (who owes whom) for the partners' transaction layer.

> Status: specification done (PRD v0.5). Built so far: Vertt API (`src/vertt.py`), OJP client (`src/ojp.py`), trip engine (`src/engine.py`, web entrance `api/trips.py`), settlement (`src/settlement.py`) and a usable local app (`app/`, `dev_server.py`). Build tasks: GitHub issues. A mockup with made-up data is in `mockup/`.

## Where to find what

| Path | Content |
|---|---|
| [docs/PRD.md](docs/PRD.md) | **Start here.** Why, for whom, how it works, customer flow, story list, settlement rules, data output, scope |
| [specs/PROJ-1-intermodal-booking-demo/2_PRDs/](specs/PROJ-1-intermodal-booking-demo/2_PRDs/) | Feature specs with user stories and acceptance criteria: PRD-1 inputs · PRD-2 connections · PRD-3 login and checkout · PRD-4 settlement and cancellation · PRD-5 data link and export · PRD-6 SBB data · PRD-7 Vertt API · PRD-8 trip engine and AI |
| [docs/design-brief.md](docs/design-brief.md) | Brief for the UX/UI design (no technical details) |
| [docs/schema.md](docs/schema.md) | Data schema of the data link and the export, for the partners |
| [docs/open-topics.md](docs/open-topics.md) | What is still open (partners, to find out) |
| [docs/api/](docs/api/) | Reference for the external APIs, from real test calls |
| [src/](src/), [api/](api/), [tests/](tests/) | Code: logic in `src/`, Vercel functions (web entrances) in `api/`, automatic tests in `tests/` |
| [config/](config/) | `hubs.yaml` – 70 main stations with tier, stop ID and position · `car_pool.yaml` – cars for the Vertt legs |
| [app/](app/), `dev_server.py` | The usable app with real data – runs locally, see "Run" |
| [mockup/](mockup/) | Lite clickable mockup with made-up data (online at `/mockup/`) |
| `vercel.json`, `middleware.js` | Online hosting: the app is the main page, the mockup is at `/mockup/`; password gate in front of everything (`DEMO_PASSWORD`) |

## Which API does what

| Function | API | Key | Reference |
|---|---|---|---|
| Address → coordinates (suggestions while typing) | swisstopo GeoAdmin search | none | [geocoding.md](docs/api/geocoding.md) |
| Stations, train connections, walk legs, train CO₂ | OJP 2.0 (opentransportdata.swiss) | `OJP_API_KEY` | [ojp20.md](docs/api/ojp20.md) |
| Train price (half-fare) | OJP Fare (beta) | `OJP_FARE_API_KEY` | [ojpfare.md](docs/api/ojpfare.md) |
| Vertt leg: distance, ride time, street route | Valhalla (public server) | none | [routing.md](docs/api/routing.md) |
| Vertt leg: price, car, CO₂ | Vertt API (ours) – Vertt tariff + car pool, `POST /api/vertt/offer` | `VERTT_API_SECRET` | [vertt.md](docs/api/vertt.md) |
| Trips for the booking app | Trip engine (ours) – combines all of the above, `POST /api/trips` | – (password gate) | [trip-offers.md](docs/api/trip-offers.md) |
| Candidate stations | Fixed list of 70 main stations with tiers (`config/hubs.yaml`) | none | PRD-8 |
| Map | Leaflet + OpenStreetMap tiles | none | – |
| Hosting | Vercel (password gate `DEMO_PASSWORD`) | Vercel account | PRD-8 |
| Data behind the links | Upstash Redis, connected in Vercel (local: `data/local/bookings/`) | `KV_REST_API_URL`, `KV_REST_API_TOKEN` (set by Vercel) | PRD-5 |

Keys live in `.env` locally and in the Vercel project settings online – never in the repo.

## Setup

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements-dev.txt   # requirements.txt alone = what the server on Vercel needs
copy .env.example .env          # then put your keys into .env
```

The recorded Vertt rides (`station_rides_mock_trips.xlsx`) are only used locally to validate the price calculator. Put the file into `data/raw/` – it is gitignored and must never be committed (personal data).

## Run

The app with real data, locally (keys from `.env`, bookings in `data/local/bookings/`):

```bash
.venv\Scripts\python.exe dev_server.py
```

Then open http://localhost:8000 in the browser – not `app/index.html` by double-click, the app needs the running server. Keep the terminal window open while you use the app; stop with Ctrl+C.


Run the automatic tests (no internet needed):

```bash
.venv\Scripts\python.exe -m pytest
```

After each production deployment, `.github/workflows/booking-check.yml` books and cancels a demo journey on ib.vertt.ch in a real browser (`qa-playwright/`). `booking-check-schedule.yml` runs the same check on the 1st, 15th and 29th of each month, so that the free Upstash database stays in use. It needs the GitHub repository secret `DEMO_PASSWORD`, the same value as in Vercel. Each run leaves one cancelled booking in the store. If it fails, it opens a GitHub issue.

Try the Vertt API, the OJP client and the trip engine with real data:

```bash
.venv\Scripts\python.exe -m src.vertt
.venv\Scripts\python.exe -m src.ojp
.venv\Scripts\python.exe -m src.engine
```

The booking app and the trip engine follow.
