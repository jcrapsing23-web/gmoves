import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const riderId = body.riderId

    if (!riderId) {
      return NextResponse.json({ error: 'Missing riderId' }, { status: 400 })
    }

    // Fetch orders assigned to this rider (excluding delivered ones)
    const { data, error } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('rider_id', riderId)
      .neq('status', 'delivered')
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ orders: data })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json()
    const orderId = body.orderId ?? body.id

    if (!orderId) {
      return NextResponse.json({ error: 'Missing orderId' }, { status: 400 })
    }

    const updates: Record<string, any> = {}
    if (body.status !== undefined) updates.status = body.status
    if (body.fee !== undefined) updates.fee = Number(body.fee)

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
    }

    const { error } = await supabaseAdmin
      .from('orders')
      .update(updates)
      .eq('id', orderId)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 })
  }
}