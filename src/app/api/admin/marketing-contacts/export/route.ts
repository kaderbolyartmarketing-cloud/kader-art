import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../lib/supabase/server';
import { requireAdmin } from '../../../../../lib/auth/admin';

/**
 * Admin API: Export marketing contacts as CSV
 * 
 * Query parameters:
 * - include_unsubscribed: Include unsubscribed contacts (default: false)
 * - min_orders: Minimum number of orders (default: 0)
 * - min_spent: Minimum total spent (default: 0)
 */
export async function GET(request: NextRequest) {
  try {
    // Verify admin access
    await requireAdmin();

    const supabase = await createClient();
    const searchParams = request.nextUrl.searchParams;
    
    const includeUnsubscribed = searchParams.get('include_unsubscribed') === 'true';
    const minOrders = parseInt(searchParams.get('min_orders') || '0', 10);
    const minSpent = parseFloat(searchParams.get('min_spent') || '0');

    // Build query
    let query = supabase
      .from('marketing_contacts')
      .select('email, first_order_date, total_orders, total_spent, last_order_date, source')
      .eq('consent_marketing', true)
      .order('last_order_date', { ascending: false });

    // Filter by unsubscribed status
    if (!includeUnsubscribed) {
      query = query.is('unsubscribed_at', null);
    }

    // Filter by minimum orders
    if (minOrders > 0) {
      query = query.gte('total_orders', minOrders);
    }

    // Filter by minimum spent
    if (minSpent > 0) {
      query = query.gte('total_spent', minSpent);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching marketing contacts:', error);
      return NextResponse.json(
        { error: 'Failed to fetch marketing contacts' },
        { status: 500 }
      );
    }

    // Generate CSV
    const csvRows = [
      // Header
      ['Email', 'First Order Date', 'Total Orders', 'Total Spent', 'Last Order Date', 'Source'].join(',')
    ];

    // Data rows
    (data || []).forEach((contact) => {
      const row = [
        contact.email || '',
        contact.first_order_date ? new Date(contact.first_order_date).toISOString().split('T')[0] : '',
        (contact.total_orders || 0).toString(),
        (contact.total_spent || 0).toFixed(2),
        contact.last_order_date ? new Date(contact.last_order_date).toISOString().split('T')[0] : '',
        contact.source || 'purchase'
      ];
      // Escape commas and quotes in CSV
      csvRows.push(row.map(cell => {
        const str = String(cell);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      }).join(','));
    });

    const csvContent = csvRows.join('\n');

    // Return CSV file
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="marketing-contacts-${new Date().toISOString().split('T')[0]}.csv"`,
      },
    });

  } catch (error) {
    console.error('Admin marketing contacts export error:', error);
    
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
