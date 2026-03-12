import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../lib/supabase/server';
import { requireAdmin } from '../../../../lib/auth/admin';

/**
 * Admin API: Get abandoned checkouts
 * 
 * Query parameters:
 * - days_old: Minimum days since abandonment (default: 1)
 * - min_cart_value: Minimum cart value filter (default: 0)
 * - recovered: Filter by recovery status (true/false, default: false for unrecovered)
 * - limit: Maximum results (default: 100)
 * - offset: Pagination offset (default: 0)
 */
export async function GET(request: NextRequest) {
  try {
    // Verify admin access
    await requireAdmin();

    const supabase = await createClient();
    const searchParams = request.nextUrl.searchParams;
    
    const daysOld = parseInt(searchParams.get('days_old') || '1', 10);
    const minCartValue = parseFloat(searchParams.get('min_cart_value') || '0');
    const recovered = searchParams.get('recovered') === 'true';
    const limit = parseInt(searchParams.get('limit') || '100', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    // Build query
    let query = supabase
      .from('abandoned_checkouts')
      .select('*')
      .order('abandoned_at', { ascending: false })
      .range(offset, offset + limit - 1);

    // Filter by recovery status
    if (recovered) {
      query = query.not('recovered_at', 'is', null);
    } else {
      query = query.is('recovered_at', null);
    }

    // Filter by days old
    if (daysOld > 0) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);
      query = query.lte('abandoned_at', cutoffDate.toISOString());
    }

    // Filter by minimum cart value
    if (minCartValue > 0) {
      query = query.gte('cart_value', minCartValue);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching abandoned checkouts:', error);
      return NextResponse.json(
        { error: 'Failed to fetch abandoned checkouts' },
        { status: 500 }
      );
    }

    // Get total count for pagination
    let countQuery = supabase
      .from('abandoned_checkouts')
      .select('*', { count: 'exact', head: true });

    if (recovered) {
      countQuery = countQuery.not('recovered_at', 'is', null);
    } else {
      countQuery = countQuery.is('recovered_at', null);
    }

    if (daysOld > 0) {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);
      countQuery = countQuery.lte('abandoned_at', cutoffDate.toISOString());
    }

    if (minCartValue > 0) {
      countQuery = countQuery.gte('cart_value', minCartValue);
    }

    const { count } = await countQuery;

    return NextResponse.json({
      data: data || [],
      pagination: {
        total: count || 0,
        limit,
        offset,
        hasMore: (count || 0) > offset + limit
      }
    });

  } catch (error) {
    console.error('Admin abandoned checkouts error:', error);
    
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
