import { NextRequest, NextResponse } from 'next/server';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createClient } from '../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../lib/auth/admin';
import {
  resolveAnalyticsDateRange,
  getPreviousPeriodRange,
  calculateMoMChange,
  buildVisitsSeriesForChart,
  localDateKey,
} from '../../../../../lib/analytics/queries';
import {
  parseOrderTotal,
  unitsFromCartItemsJson,
  type PaidOrderRow,
} from '../../../../../lib/analytics/order-metrics';

function classifySource(domain: string): string {
  if (!domain) return 'Direct';
  const d = domain.toLowerCase();
  if (['facebook.com', 'instagram.com', 'twitter.com', 'linkedin.com', 'pinterest.com'].some((x) => d.includes(x))) {
    return 'Social';
  }
  if (['google.com', 'bing.com', 'yahoo.com'].some((x) => d.includes(x))) {
    return 'Search';
  }
  if (d.includes('mail') || d.includes('email')) {
    return 'Email';
  }
  return 'Referral';
}

/**
 * Admin API: Get sales analytics
 *
 * Revenue, orders, and units are sourced from canonical `orders` (status = paid).
 * Attribution (top sources / devices) uses `analytics_events` purchase rows when
 * `order_id` matches `square_order_id`; otherwise revenue is counted as Direct.
 *
 * Query parameters:
 * - period: preset or "Custom"
 * - start, end: optional YYYY-MM-DD; when both valid, overrides period
 * - granularity: "daily" | "weekly" | "monthly" (default: daily)
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const searchParams = request.nextUrl.searchParams;

    const period = searchParams.get('period') || 'Last 30 Days';
    const granularityParam = searchParams.get('granularity') || 'daily';
    const granularity: 'daily' | 'weekly' | 'monthly' =
      granularityParam === 'weekly' || granularityParam === 'monthly'
        ? granularityParam
        : 'daily';

    const currentRange = resolveAnalyticsDateRange(
      period,
      searchParams.get('start'),
      searchParams.get('end')
    );
    const previousRange = getPreviousPeriodRange(currentRange);

    const { data: ordersCurrentRaw, error: ordersCurrentError } = await supabase
      .from('orders')
      .select('id, square_order_id, total_amount, cart_items, paid_at')
      .eq('status', 'paid')
      .not('paid_at', 'is', null)
      .gte('paid_at', currentRange.startDate.toISOString())
      .lte('paid_at', currentRange.endDate.toISOString())
      .order('paid_at', { ascending: true });

    if (ordersCurrentError) {
      console.error('Error fetching paid orders (current):', ordersCurrentError);
      return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
    }

    const { data: ordersPreviousRaw, error: ordersPreviousError } = await supabase
      .from('orders')
      .select('id, square_order_id, total_amount, cart_items, paid_at')
      .eq('status', 'paid')
      .not('paid_at', 'is', null)
      .gte('paid_at', previousRange.startDate.toISOString())
      .lte('paid_at', previousRange.endDate.toISOString());

    if (ordersPreviousError) {
      console.error('Error fetching paid orders (previous):', ordersPreviousError);
    }

    const ordersCurrent = (ordersCurrentRaw || []) as PaidOrderRow[];
    const ordersPrevious = (ordersPreviousRaw || []) as PaidOrderRow[];

    const orderIds = ordersCurrent
      .map((o) => o.square_order_id)
      .filter((id): id is string => typeof id === 'string' && id.length > 0);

    let purchaseLinks: { order_id: string | null; session_id: string | null }[] = [];
    if (orderIds.length > 0) {
      const { data: linkRows, error: linkError } = await supabase
        .from('analytics_events')
        .select('order_id, session_id')
        .eq('event_type', 'purchase')
        .in('order_id', orderIds);

      if (linkError) {
        console.error('Error fetching purchase session links:', linkError);
      } else {
        purchaseLinks = (linkRows || []) as typeof purchaseLinks;
      }
    }

    const linkedSessionIds = [
      ...new Set(purchaseLinks.map((l) => l.session_id).filter((id): id is string => !!id)),
    ];

    const { data: sessions, error: sessionsError } = await supabase
      .from('analytics_sessions')
      .select('id, referrer_domain, device_type')
      .gte('started_at', currentRange.startDate.toISOString())
      .lte('started_at', currentRange.endDate.toISOString());

    if (sessionsError) {
      console.error('Error fetching sessions:', sessionsError);
    }

    const sessionMap = new Map((sessions || []).map((s) => [s.id, s]));

    if (linkedSessionIds.length > 0) {
      const { data: linkedSessions, error: linkedErr } = await supabase
        .from('analytics_sessions')
        .select('id, referrer_domain, device_type')
        .in('id', linkedSessionIds);
      if (linkedErr) {
        console.error('Error fetching sessions for order attribution:', linkedErr);
      } else {
        for (const s of linkedSessions || []) {
          sessionMap.set(s.id, s);
        }
      }
    }

    /** Prefer first purchase event per order for session attribution */
    const orderIdToSessionId = new Map<string, string>();
    for (const row of purchaseLinks) {
      if (row.order_id && row.session_id && !orderIdToSessionId.has(row.order_id)) {
        orderIdToSessionId.set(row.order_id, row.session_id);
      }
    }

    const { data: checkouts, error: checkoutsError } = await supabase
      .from('analytics_events')
      .select('session_id, created_at')
      .eq('event_type', 'checkout')
      .gte('created_at', currentRange.startDate.toISOString())
      .lte('created_at', currentRange.endDate.toISOString());

    if (checkoutsError) {
      console.error('Error fetching checkouts:', checkoutsError);
    }

    const { data: previousCheckouts } = await supabase
      .from('analytics_events')
      .select('session_id')
      .eq('event_type', 'checkout')
      .gte('created_at', previousRange.startDate.toISOString())
      .lte('created_at', previousRange.endDate.toISOString());

    const { data: sessionsPrevious } = await supabase
      .from('analytics_sessions')
      .select('id')
      .gte('started_at', previousRange.startDate.toISOString())
      .lte('started_at', previousRange.endDate.toISOString());

    const previousVisits = (sessionsPrevious || []).length;

    const currentRevenue = ordersCurrent.reduce((sum, o) => sum + parseOrderTotal(o), 0);
    const currentUnitsSold = ordersCurrent.reduce((sum, o) => sum + unitsFromCartItemsJson(o.cart_items), 0);
    const currentOrders = ordersCurrent.length;
    const currentCheckouts = (checkouts || []).length;

    const previousRevenue = ordersPrevious.reduce((sum, o) => sum + parseOrderTotal(o), 0);
    const previousUnitsSold = ordersPrevious.reduce((sum, o) => sum + unitsFromCartItemsJson(o.cart_items), 0);
    const previousOrders = ordersPrevious.length;
    const previousCheckoutCount = (previousCheckouts || []).length;

    const totalVisits = (sessions || []).length;
    const conversionRate = totalVisits > 0 ? (currentCheckouts / totalVisits) * 100 : 0;
    const previousConversionRate =
      previousVisits > 0 ? (previousCheckoutCount / previousVisits) * 100 : 0;
    const aov = currentOrders > 0 ? currentRevenue / currentOrders : 0;
    const previousAov = previousOrders > 0 ? previousRevenue / previousOrders : 0;
    const rpv = totalVisits > 0 ? currentRevenue / totalVisits : 0;
    const previousRpv = previousVisits > 0 ? previousRevenue / previousVisits : 0;

    const revenueChange = calculateMoMChange(currentRevenue, previousRevenue);
    const unitsSoldChange = calculateMoMChange(currentUnitsSold, previousUnitsSold);
    const checkoutsChange = calculateMoMChange(currentCheckouts, previousCheckoutCount);
    const ordersChange = calculateMoMChange(currentOrders, previousOrders);
    const conversionRateChange = calculateMoMChange(conversionRate, previousConversionRate);
    const aovChange = calculateMoMChange(aov, previousAov);
    const rpvChange = calculateMoMChange(rpv, previousRpv);

    const revenueByDate = new Map<string, number>();
    ordersCurrent.forEach((o) => {
      if (!o.paid_at) return;
      const date = localDateKey(new Date(o.paid_at));
      revenueByDate.set(date, (revenueByDate.get(date) || 0) + parseOrderTotal(o));
    });

    const timeSeries = buildVisitsSeriesForChart(
      revenueByDate,
      currentRange.startDate,
      currentRange.endDate,
      granularity
    ).map((row) => ({
      date: row.date,
      revenue: row.visits,
    }));

    const sourceRevenue = new Map<string, number>();
    const deviceRevenue = new Map<string, number>();

    ordersCurrent.forEach((order) => {
      const revenue = parseOrderTotal(order);
      const sid = order.square_order_id ? orderIdToSessionId.get(order.square_order_id) : undefined;
      const session = sid ? sessionMap.get(sid) : undefined;
      if (session) {
        const domain = session.referrer_domain || '';
        const source = classifySource(domain);
        const device = session.device_type || 'Unknown';
        sourceRevenue.set(source, (sourceRevenue.get(source) || 0) + revenue);
        deviceRevenue.set(device, (deviceRevenue.get(device) || 0) + revenue);
      } else {
        sourceRevenue.set('Direct', (sourceRevenue.get('Direct') || 0) + revenue);
        deviceRevenue.set('Unknown', (deviceRevenue.get('Unknown') || 0) + revenue);
      }
    });

    const topSources = Array.from(sourceRevenue.entries())
      .map(([source, revenue]) => ({ source, revenue }))
      .sort((a, b) => b.revenue - a.revenue);

    const topDevices = Array.from(deviceRevenue.entries())
      .map(([device, revenue]) => ({ device, revenue }))
      .sort((a, b) => b.revenue - a.revenue);

    const productRevenue = new Map<
      string,
      {
        name: string;
        revenue: number;
        units: number;
        orders: Set<string>;
      }
    >();

    ordersCurrent.forEach((order) => {
      const cartItems = order.cart_items as any;
      if (!Array.isArray(cartItems)) return;
      const orderKey = order.square_order_id || order.id;
      cartItems.forEach((item: any) => {
        const productId = item.product_id || item.id || 'unknown';
        const productName = item.name || item.product_name || 'Unknown Product';
        const price = parseFloat(item.price?.toString() || '0');
        const quantity = parseInt(item.quantity?.toString() || '1', 10);

        if (!productRevenue.has(productId)) {
          productRevenue.set(productId, {
            name: productName,
            revenue: 0,
            units: 0,
            orders: new Set(),
          });
        }

        const product = productRevenue.get(productId)!;
        product.revenue += price * quantity;
        product.units += Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
        product.orders.add(orderKey);
      });
    });

    const topProducts = Array.from(productRevenue.entries())
      .map(([id, data]) => ({
        id,
        name: data.name.length > 30 ? data.name.substring(0, 30) + '...' : data.name,
        revenue: data.revenue,
        units: data.units,
        orders: data.orders.size,
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    return NextResponse.json({
      stats: {
        revenue: {
          value: currentRevenue,
          change: revenueChange,
        },
        units_sold: {
          value: currentUnitsSold,
          change: unitsSoldChange,
        },
        checkouts: {
          value: currentCheckouts,
          change: checkoutsChange,
        },
        orders: {
          value: currentOrders,
          change: ordersChange,
        },
        conversion_rate: {
          value: conversionRate,
          change: conversionRateChange,
        },
        aov: {
          value: aov,
          change: aovChange,
        },
        rpv: {
          value: rpv,
          change: rpvChange,
        },
      },
      timeSeries,
      topSources,
      topDevices,
      topProducts,
      dateRange: {
        start: currentRange.startDate.toISOString(),
        end: currentRange.endDate.toISOString(),
      },
    });
  } catch (error) {
    console.error('Admin sales analytics error:', error);

    if (error instanceof Error && error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
