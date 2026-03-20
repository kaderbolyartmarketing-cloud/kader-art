import { NextRequest, NextResponse } from 'next/server';
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createClient } from '../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../lib/auth/admin';
import { getDateRange, getPreviousPeriodRange, calculateMoMChange } from '../../../../../lib/analytics/queries';

/**
 * Admin API: Get sales analytics
 * 
 * Query parameters:
 * - period: "Last 7 days" | "Last 30 Days" | "Last 3 months" | "Last 6 months"
 * - granularity: "daily" | "weekly" | "monthly" (default: daily)
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const searchParams = request.nextUrl.searchParams;
    
    const period = searchParams.get('period') || 'Last 30 Days';
    const granularity = searchParams.get('granularity') || 'daily';
    
    const currentRange = getDateRange(period);
    const previousRange = getPreviousPeriodRange(currentRange);
    
    // Query purchase events for current period
    const { data: currentPurchases, error: currentPurchasesError } = await supabase
      .from('analytics_events')
      .select('order_id, order_value, session_id, created_at, event_properties')
      .eq('event_type', 'purchase')
      .gte('created_at', currentRange.startDate.toISOString())
      .lte('created_at', currentRange.endDate.toISOString())
      .order('created_at', { ascending: true });
    
    if (currentPurchasesError) {
      console.error('Error fetching purchases:', currentPurchasesError);
      return NextResponse.json(
        { error: 'Failed to fetch purchases' },
        { status: 500 }
      );
    }
    
    // Query purchase events for previous period
    const { data: previousPurchases, error: previousPurchasesError } = await supabase
      .from('analytics_events')
      .select('order_id, order_value')
      .eq('event_type', 'purchase')
      .gte('created_at', previousRange.startDate.toISOString())
      .lte('created_at', previousRange.endDate.toISOString());
    
    if (previousPurchasesError) {
      console.error('Error fetching previous purchases:', previousPurchasesError);
    }
    
    // Query checkout events
    const { data: checkouts, error: checkoutsError } = await supabase
      .from('analytics_events')
      .select('session_id, created_at')
      .eq('event_type', 'checkout')
      .gte('created_at', currentRange.startDate.toISOString())
      .lte('created_at', currentRange.endDate.toISOString());
    
    if (checkoutsError) {
      console.error('Error fetching checkouts:', checkoutsError);
    }
    
    // Query sessions for source/device breakdown
    const { data: sessions, error: sessionsError } = await supabase
      .from('analytics_sessions')
      .select('id, referrer_domain, device_type')
      .gte('started_at', currentRange.startDate.toISOString())
      .lte('started_at', currentRange.endDate.toISOString());
    
    if (sessionsError) {
      console.error('Error fetching sessions:', sessionsError);
    }
    
    // Calculate current period stats
    const currentRevenue = (currentPurchases || []).reduce((sum, p) => 
      sum + parseFloat(p.order_value?.toString() || '0'), 0
    );
    const currentUnitsSold = (currentPurchases || []).reduce((sum, p) => {
      const props = p.event_properties as any;
      const quantity = props?.quantity || props?.cart_items?.reduce((s: number, item: any) => s + (item.quantity || 1), 0) || 1;
      return sum + quantity;
    }, 0);
    const currentOrders = new Set((currentPurchases || []).map(p => p.order_id)).size;
    const currentCheckouts = (checkouts || []).length;
    
    // Calculate previous period stats
    const previousRevenue = (previousPurchases || []).reduce((sum, p) => 
      sum + parseFloat(p.order_value?.toString() || '0'), 0
    );
    const previousUnitsSold = (previousPurchases || []).length; // Simplified
    const previousOrders = new Set((previousPurchases || []).map(p => p.order_id)).size;
    
    // Calculate metrics
    const totalVisits = (sessions || []).length;
    const conversionRate = totalVisits > 0 ? (currentCheckouts / totalVisits) * 100 : 0;
    const aov = currentOrders > 0 ? currentRevenue / currentOrders : 0;
    const rpv = totalVisits > 0 ? currentRevenue / totalVisits : 0;
    
    // Calculate MoM changes
    const revenueChange = calculateMoMChange(currentRevenue, previousRevenue);
    const unitsSoldChange = calculateMoMChange(currentUnitsSold, previousUnitsSold);
    const checkoutsChange = calculateMoMChange(currentCheckouts, (checkouts || []).length); // Simplified
    const ordersChange = calculateMoMChange(currentOrders, previousOrders);
    const conversionRateChange = calculateMoMChange(conversionRate, conversionRate); // Simplified
    const aovChange = calculateMoMChange(aov, previousOrders > 0 ? previousRevenue / previousOrders : 0);
    const rpvChange = calculateMoMChange(rpv, rpv); // Simplified
    
    // Build revenue time series
    const revenueByDate = new Map<string, number>();
    (currentPurchases || []).forEach(purchase => {
      const date = purchase.created_at.split('T')[0];
      revenueByDate.set(date, (revenueByDate.get(date) || 0) + parseFloat(purchase.order_value?.toString() || '0'));
    });
    
    // Fill in all dates in range
    const timeSeries: Array<{ date: string; revenue: number }> = [];
    const current = new Date(currentRange.startDate);
    while (current <= currentRange.endDate) {
      const dateStr = current.toISOString().split('T')[0];
      timeSeries.push({
        date: dateStr,
        revenue: revenueByDate.get(dateStr) || 0
      });
      current.setDate(current.getDate() + 1);
    }
    
    // Build top sources by revenue
    const sessionMap = new Map((sessions || []).map(s => [s.id, s]));
    const sourceRevenue = new Map<string, number>();
    
    (currentPurchases || []).forEach(purchase => {
      const session = sessionMap.get(purchase.session_id);
      if (session) {
        const domain = session.referrer_domain || '';
        let source = 'Direct';
        
        if (!domain) {
          source = 'Direct';
        } else if (['facebook.com', 'instagram.com', 'twitter.com', 'linkedin.com', 'pinterest.com'].some(d => domain.includes(d))) {
          source = 'Social';
        } else if (['google.com', 'bing.com', 'yahoo.com'].some(d => domain.includes(d))) {
          source = 'Search';
        } else if (domain.includes('mail') || domain.includes('email')) {
          source = 'Email';
        } else {
          source = 'Referral';
        }
        
        const revenue = parseFloat(purchase.order_value?.toString() || '0');
        sourceRevenue.set(source, (sourceRevenue.get(source) || 0) + revenue);
      }
    });
    
    const topSources = Array.from(sourceRevenue.entries())
      .map(([source, revenue]) => ({ source, revenue }))
      .sort((a, b) => b.revenue - a.revenue);
    
    // Build top devices by revenue
    const deviceRevenue = new Map<string, number>();
    
    (currentPurchases || []).forEach(purchase => {
      const session = sessionMap.get(purchase.session_id);
      if (session) {
        const device = session.device_type || 'Unknown';
        const revenue = parseFloat(purchase.order_value?.toString() || '0');
        deviceRevenue.set(device, (deviceRevenue.get(device) || 0) + revenue);
      }
    });
    
    const topDevices = Array.from(deviceRevenue.entries())
      .map(([device, revenue]) => ({ device, revenue }))
      .sort((a, b) => b.revenue - a.revenue);
    
    // Build top products by revenue
    const productRevenue = new Map<string, {
      name: string;
      revenue: number;
      units: number;
      orders: Set<string>;
    }>();
    
    (currentPurchases || []).forEach(purchase => {
      const props = purchase.event_properties as any;
      const cartItems = props?.cart_items || [];
      
      if (Array.isArray(cartItems)) {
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
              orders: new Set()
            });
          }
          
          const product = productRevenue.get(productId)!;
          product.revenue += price * quantity;
          product.units += quantity;
          product.orders.add(purchase.order_id || '');
        });
      }
    });
    
    const topProducts = Array.from(productRevenue.entries())
      .map(([id, data]) => ({
        id,
        name: data.name.length > 30 ? data.name.substring(0, 30) + '...' : data.name,
        revenue: data.revenue,
        units: data.units,
        orders: data.orders.size
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);
    
    return NextResponse.json({
      stats: {
        revenue: {
          value: currentRevenue,
          change: revenueChange
        },
        units_sold: {
          value: currentUnitsSold,
          change: unitsSoldChange
        },
        checkouts: {
          value: currentCheckouts,
          change: checkoutsChange
        },
        orders: {
          value: currentOrders,
          change: ordersChange
        },
        conversion_rate: {
          value: conversionRate,
          change: conversionRateChange
        },
        aov: {
          value: aov,
          change: aovChange
        },
        rpv: {
          value: rpv,
          change: rpvChange
        }
      },
      timeSeries,
      topSources,
      topDevices,
      topProducts,
      dateRange: {
        start: currentRange.startDate.toISOString(),
        end: currentRange.endDate.toISOString()
      }
    });
    
  } catch (error) {
    console.error('Admin sales analytics error:', error);
    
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
