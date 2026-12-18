import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const ALLOWED_STATUSES = [
  'pending_confirmation',
  'called',
  'confirmed',
  'preparing',
  'dispatched',
  'delivered',
  'cancelled',
] as const;

function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  const key = serviceKey || anonKey;

  if (!url || !key) {
    throw new Error('Supabase environment variables are not configured.');
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function GET() {
  try {
    const supabase = getServerSupabase();
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ orders: data || [] });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to load orders' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const orderId = String(body?.orderId || '').trim();
    const status = String(body?.status || '').trim();
    const adminNote = body?.adminNote !== undefined ? String(body.adminNote) : undefined;
    const courierName = body?.courierName !== undefined ? String(body.courierName).trim() : undefined;
    const trackingId = body?.trackingId !== undefined ? String(body.trackingId).trim() : undefined;
    const paymentStatus =
      body?.paymentStatus !== undefined ? String(body.paymentStatus).trim() : undefined;

    if (!orderId) {
      return NextResponse.json({ error: 'orderId is required' }, { status: 400 });
    }

    if (status && !ALLOWED_STATUSES.includes(status as any)) {
      return NextResponse.json({ error: 'Invalid order status' }, { status: 400 });
    }

    const supabase = getServerSupabase();

    // Fetch current order to check previous status for stock restoration if cancelled
    const { data: currentOrder, error: fetchErr } = await supabase
      .from('orders')
      .select('id, order_number, status')
      .eq('id', orderId)
      .single();

    if (fetchErr || !currentOrder) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const updatePayload: Record<string, any> = {};
    if (status) updatePayload.status = status;
    if (adminNote !== undefined) updatePayload.admin_note = adminNote;
    if (courierName !== undefined) updatePayload.courier_name = courierName || null;
    if (trackingId !== undefined) updatePayload.tracking_id = trackingId || null;
    if (paymentStatus !== undefined) updatePayload.payment_status = paymentStatus;

    const { data: updated, error: updateErr } = await supabase
      .from('orders')
      .update(updatePayload)
      .eq('id', orderId)
      .select('*')
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 400 });
    }

    // Restore stock once when transitioning into cancelled
    if (status === 'cancelled' && currentOrder.status !== 'cancelled') {
      const { data: orderItems } = await supabase
        .from('order_items')
        .select('product_id, quantity')
        .eq('order_id', orderId);

      for (const item of orderItems || []) {
        if (!item.product_id) continue;
        const { data: prod } = await supabase
          .from('products')
          .select('stock_quantity')
          .eq('id', item.product_id)
          .single();

        if (prod) {
          const restoredQty = Number(item.quantity || 0);
          const nextStock = Number(prod.stock_quantity || 0) + restoredQty;
          await supabase
            .from('products')
            .update({ stock_quantity: nextStock })
            .eq('id', item.product_id);

          await supabase.from('inventory_movements').insert([
            {
              product_id: item.product_id,
              movement_type: 'order_cancelled_restore',
              quantity_change: restoredQty,
              reference_note: `Cancelled ${currentOrder.order_number}`,
            },
          ]);
        }
      }
    }

    if (status) {
      await supabase.from('order_status_history').insert([
        {
          order_id: orderId,
          status,
          note:
            adminNote && adminNote.trim()
              ? adminNote.trim()
              : `Status updated to ${status}`,
        },
      ]);
    }

    return NextResponse.json({ order: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to update order' }, { status: 500 });
  }
}