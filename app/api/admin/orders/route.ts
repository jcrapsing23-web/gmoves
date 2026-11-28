import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ orders: data })
}

export async function PUT() {
  const { data, error } = await supabaseAdmin
    .from('riders')
    .select('id, name, status')
    .eq('active', true)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ riders: data })
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json()
    
    // Only update the fields that are actually provided in the request
    const updates: any = {}
    if (body.status) updates.status = body.status
    if (body.fee !== undefined) updates.fee = body.fee
    if (body.rider_id !== undefined) updates.rider_id = body.rider_id

    const { error } = await supabaseAdmin
      .from('orders')
      .update(updates)
      .eq('id', body.id)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 })
  }
}