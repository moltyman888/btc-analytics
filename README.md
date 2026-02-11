# BTC Analytics Dashboard

A production-ready BTCUSDT 15-minute candle analytics web application.

## Features

- **Real-time Analytics**: View up/down candle statistics with date range filtering
- **Visualizations**: Interactive charts showing:
  - Total Up vs Down counts and percentages
  - Up/Down distribution by day of week
  - Up/Down distribution by hour of day
  - Up/Down by day + month combination
  - Historical trend chart
- **Supabase Integration**: Powered by Supabase for data storage
- **Python Scripts**: Backfill and update scripts for Binance data

## Tech Stack

- **Frontend**: Next.js 14, React 18, Tailwind CSS
- **Charts**: Recharts
- **Database**: Supabase (PostgreSQL)
- **Data Source**: Binance API

## Getting Started

### 1. Install Dependencies

```bash
cd btc-analytics
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env.local` and fill in your Supabase credentials:

```bash
cp .env.example .env.local
```

Required environment variables:
- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase anon key (safe for client)
- `SUPABASE_SERVICE_ROLE_KEY`: Service role key (server-only)

### 3. Set Up Database

Run the schema SQL in your Supabase SQL editor:

```bash
# The SQL is located at db/schema.sql
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Python Scripts

### Backfill (7 years of data)

```bash
pip install supabase aiohttp python-dotenv

python scripts/backfill.py
```

### Live Updater (every 15 minutes)

```bash
pip install supabase aiohttp python-dotenv

python scripts/updater.py
```

## Project Structure

```
btc-analytics/
├── app/
│   ├── api/
│   │   ├── stats/route.ts     # GET/POST aggregated statistics
│   │   ├── candles/route.ts   # POST upsert candle data
│   │   └── health/route.ts     # GET health check
│   ├── page.tsx               # Main dashboard
│   ├── layout.tsx             # Root layout
│   └── globals.css           # Global styles
├── db/
│   └── schema.sql            # Supabase schema
├── scripts/
│   ├── backfill.py          # Historical data backfill
│   └── updater.py           # Live candle updater
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/stats` | GET | Fetch aggregated statistics |
| `/api/stats` | POST | Calculate stats for date range |
| `/api/candles` | POST | Upsert new candle data |
| `/api/health` | GET | Health check |

## License

MIT
