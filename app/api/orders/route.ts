import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const orderCode = 'GM-' + Math.floor(1000 + Math.random() * 9000)

    const baseNotes = typeof body.notes === 'string' ? body.notes.trim() : ''
    const photoTag = body.order_proof_url ? `[Attached Photo: ${body.order_proof_url}]` : ''
    const combinedNotes = [baseNotes, photoTag].filter(Boolean).join('\n')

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
          proof_url: body.proof_url ?? null,
          notes: combinedNotes,
        },
      ])
      .select()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, order: data[0] })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 })
  }
}