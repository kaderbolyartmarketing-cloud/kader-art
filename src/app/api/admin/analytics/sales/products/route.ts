import { NextRequest, NextResponse } from 'next/server';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createClient } from '../../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../../lib/auth/admin';
import { getDateRange, calculateConversionRate } from '../../../../../../lib/analytics/queries';

/**
 * Admin API: Get sales by product analytics
 * 
 * Query parameters:
 * - period: "Last 7 days" | "Last 30 Days" | "Last 3 months" | "Last 6 months"
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const searchParams = request.nextUrl.searchParams;
    
    const period = searchParams.get('period') || 'Last 30 Days';
    const dateRange = getDateRange(period);
    
    // Query purchase events
    const { data: purchases, error: purchasesError } = await supabase
      .from('analytics_events')
      .select('order_id, order_value, event_properties, created_at')
      .eq('event_type', 'purchase')
      .gte('created_at', dateRange.startDate.toISOString())
      .lte('created_at', dateRange.endDate.toISOString());
    
    if (purchasesError) {
      console.error('Error fetching purchases:', purchasesError);
      return NextResponse.json(
        { error: 'Failed to fetch purchases' },
        { status: 500 }
      );
    }
    
    // Query product view events
    const { data: productViews, error: productViewsError } = await supabase
      .from('analytics_events')
      .select('product_id, product_name, created_at')
      .eq('event_type', 'product_view')
      .gte('created_at', dateRange.startDate.toISOString())
      .lte('created_at', dateRange.endDate.toISOString());
    
    if (productViewsError) {
      console.error('Error fetching product views:', productViewsError);
    }
    
    // Aggregate product sales
    const productStats = new Map<string, {
      name: string;
      revenue: number;
      units: number;
      orders: Set<string>;
      views: number;
    }>();
    
    // Process purchases
    (purchases || []).forEach(purchase => {
      const props = purchase.event_properties as any;
      const cartItems = props?.cart_items || [];
      
      if (Array.isArray(cartItems)) {
        cartItems.forEach((item: any) => {
          const productId = item.product_id || item.id || 'unknown';
          const productName = item.name || item.product_name || 'Unknown Product';
          const price = parseFloat(item.price?.toString() || '0');
          const quantity = parseInt(item.quantity?.toString() || '1', 10);
          
          if (!productStats.has(productId)) {
            productStats.set(productId, {
              name: productName,
              revenue: 0,
              units: 0,
              orders: new Set(),
              views: 0
            });
          }
          
          const product = productStats.get(productId)!;
          product.revenue += price * quantity;
          product.units += quantity;
          product.orders.add(purchase.order_id || '');
        });
      }
    });
    
    // Process product views
    (productViews || []).forEach(view => {
      const productId = view.product_id || 'unknown';
      if (productStats.has(productId)) {
        productStats.get(productId)!.views++;
      } else {
        // Product viewed but not purchased
        productStats.set(productId, {
          name: view.product_name || 'Unknown Product',
          revenue: 0,
          units: 0,
          orders: new Set(),
          views: 1
        });
      }
    });
    
    // Build products table
    const productsTable = Array.from(productStats.entries())
      .map(([id, data]) => ({
        id,
        name: data.name.length > 40 ? data.name.substring(0, 40) + '...' : data.name,
        channel: 'Website', // Default channel
        revenue: data.revenue,
        units_sold: data.units,
        orders: data.orders.size,
        views: data.views,
        conversion_rate: calculateConversionRate(data.orders.size, data.views || 1)
      }))
      .filter(p => p.revenue > 0) // Only show products with sales
      .sort((a, b) => b.revenue - a.revenue);
    
    // Build top products chart (top 6)
    const topProductsChart = productsTable.slice(0, 6).map(product => ({
      label: product.name.length > 20 ? product.name.substring(0, 20) + '...' : product.name,
      value: product.revenue,
      height: 0 // Will be calculated on frontend
    }));
    
    // Calculate max for height calculation
    const maxRevenue = topProductsChart.length > 0
      ? Math.max(...topProductsChart.map(p => p.value))
      : 0;
    
    topProductsChart.forEach(product => {
      product.height = maxRevenue > 0 ? (product.value / maxRevenue) * 100 : 0;
    });
    
    return NextResponse.json({
      topProductsChart,
      productsTable,
      dateRange: {
        start: dateRange.startDate.toISOString(),
        end: dateRange.endDate.toISOString()
      }
    });
    
  } catch (error) {
    console.error('Admin sales products analytics error:', error);
    
    if (error instanceof Error && error.message === 'Admin access required') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
