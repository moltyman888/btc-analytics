import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);
const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (!body || !Array.isArray(body)) {
      return NextResponse.json({ error: 'Expected array of candles' }, { status: 400 });
    }

    const candles = body.map((c: any) => ({
      open_time: c.openTime,
      close_time: c.closeTime,
      open: parseFloat(c.open),
      high: parseFloat(c.high),
      low: parseFloat(c.low),
      close: parseFloat(c.close),
      volume: parseFloat(c.volume),
      quote_volume: parseFloat(c.quoteVolume),
      trade_count: c.tradeCount,
      taker_buy_base: parseFloat(c.takerBuyBase),
      taker_buy_quote: parseFloat(c.takerBuyQuote),
      direction: c.close >= c.open ? 'UP' : 'DOWN',
    }));

    const { data, error } = await supabaseAdmin
      .from('btc_15m')
      .upsert(candles, {
        onConflict: 'open_time',
        ignoreDuplicates: false,
      })
      .select();

    if (error) {
      console.error('Error upserting candles:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      inserted: data?.length || candles.length,
    });
  } catch (err) {
    console.error('Unexpected error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
