import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('btc_stats')
      .select('stat_type, stat_value, updated_at')
      .order('stat_type');

    if (error) {
      console.error('Error fetching stats:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const stats: Record<string, any> = {};
    for (const row of data || []) {
      stats[row.stat_type] = row.stat_value;
    }

    return NextResponse.json(stats);
  } catch (err) {
    console.error('Unexpected error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const { start_date, end_date } = body;

    if (!start_date || !end_date) {
      return NextResponse.json({ error: 'start_date and end_date are required' }, { status: 400 });
    }

    const { data: candles, error: candleError } = await supabase
      .from('btc_15m')
      .select('open_time, close, direction')
      .gte('open_time', start_date)
      .lte('open_time', end_date)
      .order('open_time');

    if (candleError) {
      console.error('Error fetching candles:', candleError);
      return NextResponse.json({ error: candleError.message }, { status: 500 });
    }

    const totalUp = candles?.filter((c: any) => c.direction === 'UP').length || 0;
    const totalDown = candles?.filter((c: any) => c.direction === 'DOWN').length || 0;

    const dayOfWeekStats: Record<string, { up: number; down: number }> = {};
    const hourStats: Record<number, { up: number; down: number }> = {};
    const dayMonthStats: Record<string, { up: number; down: number }> = {};
    const historicalTrend: { date: string; up: number; down: number }[] = [];

    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    for (let i = 0; i < 7; i++) {
      dayOfWeekStats[dayNames[i]] = { up: 0, down: 0 };
    }
    for (let i = 0; i < 24; i++) {
      hourStats[i] = { up: 0, down: 0 };
    }

    const dateMap = new Map<string, { up: number; down: number }>();

    for (const candle of candles || []) {
      const date = new Date(candle.open_time);
      const dayOfWeek = date.getDay();
      const hour = date.getHours();
      const dayMonthKey = `${date.getDate()}-${date.getMonth() + 1}`;
      const dateKey = date.toISOString().split('T')[0];

      dayOfWeekStats[dayNames[dayOfWeek]][candle.direction === 'UP' ? 'up' : 'down']++;
      hourStats[hour][candle.direction === 'UP' ? 'up' : 'down']++;
      dayMonthStats[dayMonthKey] = dayMonthStats[dayMonthKey] || { up: 0, down: 0 };
      dayMonthStats[dayMonthKey][candle.direction === 'UP' ? 'up' : 'down']++;

      const existing = dateMap.get(dateKey) || { up: 0, down: 0 };
      existing[candle.direction === 'UP' ? 'up' : 'down']++;
      dateMap.set(dateKey, existing);
    }

    for (const [date, counts] of dateMap) {
      historicalTrend.push({ date, up: counts.up, down: counts.down });
    }
    historicalTrend.sort((a, b) => a.date.localeCompare(b.date));

    const stats = {
      summary: {
        total_up: totalUp,
        total_down: totalDown,
        total_candles: (totalUp + totalDown),
        up_percentage: ((totalUp / (totalUp + totalDown)) * 100).toFixed(2),
        down_percentage: ((totalDown / (totalUp + totalDown)) * 100).toFixed(2),
      },
      day_of_week: dayOfWeekStats,
      hour_of_day: hourStats,
      day_month: dayMonthStats,
      historical_trend: historicalTrend,
    };

    const { error: upsertError } = await supabase
      .from('btc_stats')
      .upsert(
        [
          { stat_type: 'summary', stat_value: stats.summary },
          { stat_type: 'day_of_week', stat_value: stats.day_of_week },
          { stat_type: 'hour_of_day', stat_value: stats.hour_of_day },
          { stat_type: 'day_month', stat_value: stats.day_month },
          { stat_type: 'historical_trend', stat_value: stats.historical_trend },
        ],
        { onConflict: 'stat_type' }
      );

    if (upsertError) {
      console.error('Error upserting stats:', upsertError);
      return NextResponse.json({ error: upsertError.message }, { status: 500 });
    }

    return NextResponse.json(stats);
  } catch (err) {
    console.error('Unexpected error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
