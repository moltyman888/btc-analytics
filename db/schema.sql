CREATE TABLE btc_15m (
  open_time TIMESTAMPTZ PRIMARY KEY,
  close_time TIMESTAMPTZ NOT NULL,
  open NUMERIC NOT NULL,
  high NUMERIC NOT NULL,
  low NUMERIC NOT NULL,
  close NUMERIC NOT NULL,
  volume NUMERIC NOT NULL,
  quote_volume NUMERIC NOT NULL,
  trade_count INTEGER NOT NULL,
  taker_buy_base NUMERIC NOT NULL,
  taker_buy_quote NUMERIC NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('UP', 'DOWN')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_btc_15m_close_time ON btc_15m(close_time);
CREATE INDEX idx_btc_15m_direction ON btc_15m(direction);
CREATE INDEX idx_btc_15m_open_time ON btc_15m(open_time);

-- Stats aggregations table for dashboard
CREATE TABLE btc_stats (
  id SERIAL PRIMARY KEY,
  stat_type TEXT UNIQUE NOT NULL,
  stat_value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
