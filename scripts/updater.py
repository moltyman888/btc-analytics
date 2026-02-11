#!/usr/bin/env python3
"""
Updater script for BTCUSDT 15m candles.
Updates the latest candle every 15 minutes.
"""

import asyncio
import aiohttp
from datetime import datetime, timezone
from supabase import create_client, Client
import os
from dotenv import load_dotenv
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

load_dotenv()

SUPABASE_URL = os.getenv('NEXT_PUBLIC_SUPABASE_URL')
SUPABASE_KEY = os.getenv('SUPABASE_SERVICE_ROLE_KEY')

UPDATE_INTERVAL = 15 * 60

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

async def fetch_latest_candle(session: aiohttp.ClientSession):
    url = "https://api.binance.com/api/v3/klines"
    params = {
        'symbol': 'BTCUSDT',
        'interval': '15m',
        'limit': 1
    }
    
    try:
        async with session.get(url, params=params) as response:
            if response.status == 200:
                data = await response.json()
                return data[0] if data else None
            else:
                logger.error(f"Binance API error: {response.status}")
                return None
    except Exception as e:
        logger.error(f"Error fetching candle: {e}")
        return None

async def update_latest_candle(supabase: Client):
    connector = aiohttp.TCPConnector(limit=10)
    timeout = aiohttp.ClientTimeout(total=30)
    
    async with aiohttp.ClientSession(connector=connector, timeout=timeout) as session:
        candle = await fetch_latest_candle(session)
        
        if not candle:
            logger.warning("No candle data received")
            return False
        
        transformed = transform_binance_candle(candle)
        
        try:
            data, count = supabase.table('btc_15m').upsert(
                transformed,
                on_conflict='open_time',
                ignore_duplicates=False
            ).execute()
            
            open_time = datetime.fromtimestamp(candle[0] / 1000, tz=timezone.utc)
            logger.info(f"Updated candle: {open_time} | Close: {candle[4]} | Direction: {transformed['direction']}")
            return True
            
        except Exception as e:
            logger.error(f"Error updating candle: {e}")
            return False

async def run_updater():
    if not SUPABASE_URL or not SUPABASE_KEY:
        logger.error("Missing Supabase credentials in .env file")
        return
    
    logger.info("Starting BTCUSDT 15m updater...")
    
    while True:
        try:
            supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
            success = await update_latest_candle(supabase)
            
            if success:
                logger.info("Update completed successfully")
            else:
                logger.warning("Update failed, will retry...")
                
        except Exception as e:
            logger.error(f"Unexpected error: {e}")
        
        logger.info(f"Sleeping for {UPDATE_INTERVAL} seconds until next update...")
        await asyncio.sleep(UPDATE_INTERVAL)

if __name__ == '__main__':
    asyncio.run(run_updater())
