#!/usr/bin/env python3
"""
Backfill script for BTCUSDT 15m candles from Binance.
Backfills approximately 7 years of historical data.
"""

import asyncio
import aiohttp
import json
from datetime import datetime, timezone, timedelta
from supabase import create_client, Client
import os
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv('NEXT_PUBLIC_SUPABASE_URL')
SUPABASE_KEY = os.getenv('SUPABASE_SERVICE_ROLE_KEY')

BATCH_SIZE = 1000
MAX_CONCURRENT_REQUESTS = 5
DELAY_BETWEEN_BATCHES = 0.5

def get_binance_interval():
    return '15m'

def milliseconds_to_datetime(ms):
    return datetime.fromtimestamp(ms / 1000, tz=timezone.utc)

def datetime_to_milliseconds(dt):
    return int(dt.timestamp() * 1000)

async def fetch_candles_batch(session: aiohttp.ClientSession, symbol: str, interval: str, start_time: int, end_time: int, limit: int = 1000):
    url = f"https://api.binance.com/api/v3/klines"
    params = {
        'symbol': symbol,
        'interval': interval,
        'startTime': start_time,
        'endTime': end_time,
        'limit': limit
    }
    
    async with session.get(url, params=params) as response:
        if response.status == 200:
            return await response.json()
        else:
            print(f"Error: {response.status} - {await response.text()}")
            return []

def transform_binance_candle(binance_candle):
    return {
        'openTime': binance_candle[0],
        'closeTime': binance_candle[6],
        'open': binance_candle[1],
        'high': binance_candle[2],
        'low': binance_candle[3],
        'close': binance_candle[4],
        'volume': binance_candle[5],
        'quoteVolume': binance_candle[7],
        'tradeCount': binance_candle[8],
        'takerBuyBase': binance_candle[9],
        'takerBuyQuote': binance_candle[10],
        'direction': 'UP' if float(binance_candle[4]) >= float(binance_candle[1]) else 'DOWN'
    }

async def backfill_btc_data():
    if not SUPABASE_URL or not SUPABASE_KEY:
        print("Error: Missing Supabase credentials in .env file")
        return
    
    supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
    
    symbol = 'BTCUSDT'
    interval = get_binance_interval()
    
    end_time = datetime_to_milliseconds(datetime.now(timezone.utc))
    start_time = datetime_to_milliseconds(datetime(2018, 1, 1, tzinfo=timezone.utc))
    
    print(f"Starting backfill for {symbol} {interval}")
    print(f"Date range: {milliseconds_to_datetime(start_time)} to {milliseconds_to_datetime(end_time)}")
    
    semaphore = asyncio.Semaphore(MAX_CONCURRENT_REQUESTS)
    connector = aiohttp.TCPConnector(limit=MAX_CONCURRENT_REQUESTS)
    timeout = aiohttp.ClientTimeout(total=30)
    
    async with aiohttp.ClientSession(connector=connector, timeout=timeout) as session:
        total_inserted = 0
        current_start = start_time
        
        while current_start < end_time:
            async with semaphore:
                candles = await fetch_candles_batch(
                    session, symbol, interval, current_start, end_time
                )
                
                if not candles:
                    print("No more candles to fetch or error occurred")
                    break
                
                transformed = [transform_binance_candle(c) for c in candles]
                
                try:
                    data, count = supabase.table('btc_15m').upsert(
                        transformed,
                        on_conflict='open_time',
                        ignore_duplicates=False
                    ).execute()
                    
                    inserted = len(transformed)
                    total_inserted += inserted
                    print(f"Inserted batch of {inserted} candles (total: {total_inserted})")
                    
                except Exception as e:
                    print(f"Error inserting batch: {e}")
                
                current_start = candles[-1][6] + 1
                await asyncio.sleep(DELAY_BETWEEN_BATCHES)
    
    print(f"\nBackfill complete! Total candles inserted: {total_inserted}")

if __name__ == '__main__':
    asyncio.run(backfill_btc_data())
