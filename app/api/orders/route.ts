import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// This uses the SECRET key, so it bypasses RLS and can insert orders
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: Request) {
  try {
    const body = await request.json()

    // 1. Generate a random tracking code (e.g., GM-1234)
    const orderCode = 'GM-' + Math.floor(1000 + Math.random() * 9000)

    // 2. Insert into the database
    const { data, error } = await supabaseAdmin
      .from('orders')
      .insert([
        {
          code: orderCode,
          customer_name: body.customer_name,
          customer_phone: body.customer_phone,
          type: body.type,
          pickup_address: body.pickup_address,
          dropoff_address: body.dropoff_address,
          area: body.area,
          payment_method: body.payment_method,
          status: 'new',
          payment_status: 'unpaid',
          proof_url: body.proof_url
        }
      ])
      .select()

    if (error) {
      console.error('Database error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, order: data[0] })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 })
  }
}