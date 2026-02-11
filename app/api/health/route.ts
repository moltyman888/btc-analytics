import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('btc_15m')
      .select('open_time')
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error checking database:', error);
      return NextResponse.json({ status: 'error', message: error.message }, { status: 500 });
    }

    const hasData = !!data;
    const lastCandleTime = data?.open_time || null;

    return NextResponse.json({
      status: 'healthy',
      database: hasData ? 'connected' : 'empty',
      last_candle_time: lastCandleTime,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Health check error:', err);
    return NextResponse.json({ status: 'error', message: 'Health check failed' }, { status: 500 });
  }
}
