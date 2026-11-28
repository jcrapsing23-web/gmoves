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
    
    // Update the order status using the secret admin key
    const { error } = await supabaseAdmin
      .from('orders')
            .update({ 
        status: body.status,
        fee: body.fee !== undefined ? body.fee : undefined
      })
      .eq('id', body.orderId)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 })
  }
}