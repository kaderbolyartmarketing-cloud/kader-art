import { NextRequest, NextResponse } from 'next/server';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createClient } from '../../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../../lib/auth/admin';
import { resolveAnalyticsDateRange, calculateConversionRate } from '../../../../../../lib/analytics/queries';
import type { PaidOrderRow } from '../../../../../../lib/analytics/order-metrics';

/**
 * Admin API: Sales by product — aggregates from canonical paid `orders`.
 * Product views still come from `analytics_events` (product_view).
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const searchParams = request.nextUrl.searchParams;

    const period = searchParams.get('period') || 'Last 30 Days';
    const dateRange = resolveAnalyticsDateRange(
      period,
      searchParams.get('start'),
      searchParams.get('end')
    );

    const { data: paidOrdersRaw, error: ordersError } = await supabase
      .from('orders')
      .select('id, square_order_id, total_amount, cart_items, paid_at')
      .eq('status', 'paid')
      .not('paid_at', 'is', null)
      .gte('paid_at', dateRange.startDate.toISOString())
      .lte('paid_at', dateRange.endDate.toISOString());

    if (ordersError) {
      console.error('Error fetching paid orders:', ordersError);
      return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
    }

    const paidOrders = (paidOrdersRaw || []) as PaidOrderRow[];

    const { data: productViews, error: productViewsError } = await supabase
      .from('analytics_events')
      .select('product_id, product_name, created_at')
      .eq('event_type', 'product_view')
      .gte('created_at', dateRange.startDate.toISOString())
      .lte('created_at', dateRange.endDate.toISOString());

    if (productViewsError) {
      console.error('Error fetching product views:', productViewsError);
    }

    const productStats = new Map<
      string,
      {
        name: string;
        revenue: number;
        units: number;
        orders: Set<string>;
        views: number;
      }
    >();

    paidOrders.forEach((order) => {
      const cartItems = order.cart_items as any;
      if (!Array.isArray(cartItems)) return;
      const orderKey = order.square_order_id || order.id;
      cartItems.forEach((item: any) => {
        const productId = item.product_id || item.id || 'unknown';
        const productName = item.name || item.product_name || 'Unknown Product';
        const price = parseFloat(item.price?.toString() || '0');
        const quantity = parseInt(item.quantity?.toString() || '1', 10);
        const q = Number.isFinite(quantity) && quantity > 0 ? quantity : 1;

        if (!productStats.has(productId)) {
          productStats.set(productId, {
            name: productName,
            revenue: 0,
            units: 0,
            orders: new Set(),
            views: 0,
          });
        }

        const product = productStats.get(productId)!;
        product.revenue += price * q;
        product.units += q;
        product.orders.add(orderKey);
      });
    });

    (productViews || []).forEach((view) => {
      const productId = view.product_id || 'unknown';
      if (productStats.has(productId)) {
        productStats.get(productId)!.views++;
      } else {
        productStats.set(productId, {
          name: view.product_name || 'Unknown Product',
          revenue: 0,
          units: 0,
          orders: new Set(),
          views: 1,
        });
      }
    });

    const productsTable = Array.from(productStats.entries())
      .map(([id, data]) => ({
        id,
        name: data.name.length > 40 ? data.name.substring(0, 40) + '...' : data.name,
        channel: 'Website',
        revenue: data.revenue,
        units_sold: data.units,
        orders: data.orders.size,
        views: data.views,
        conversion_rate: calculateConversionRate(data.orders.size, data.views || 1),
      }))
      .filter((p) => p.revenue > 0)
      .sort((a, b) => b.revenue - a.revenue);

    const topProductsChart = productsTable.slice(0, 6).map((product) => ({
      label: product.name.length > 20 ? product.name.substring(0, 20) + '...' : product.name,
      value: product.revenue,
      height: 0 as number,
    }));

    const maxRevenue = topProductsChart.length > 0 ? Math.max(...topProductsChart.map((p) => p.value)) : 0;

    topProductsChart.forEach((product) => {
      product.height = maxRevenue > 0 ? (product.value / maxRevenue) * 100 : 0;
    });

    return NextResponse.json({
      topProductsChart,
      productsTable,
      dateRange: {
        start: dateRange.startDate.toISOString(),
        end: dateRange.endDate.toISOString(),
      },
    });
  } catch (error) {
    console.error('Admin sales products analytics error:', error);

    if (error instanceof Error && error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
