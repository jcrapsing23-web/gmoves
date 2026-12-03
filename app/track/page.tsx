'use client'

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import OrderChat from '../components/OrderChat'
import {
  Search,
  ArrowLeft,
  MapPin,
  Clock,
  CheckCircle2,
  Package,
  Receipt,
  Image as ImageIcon,
} from 'lucide-react'

const STEPS = ['new', 'assigned', 'picked_up', 'delivered'] as const

function extractAttachedPhoto(order: any): { cleanNotes: string; photoUrl: string | null } {
  const rawNotes = typeof order?.notes === 'string' ? order.notes : ''
  const match = rawNotes.match(/\[Attached Photo:\s*(https?:\/\/[^\]]+)\]/i)
  const photoUrl = order?.order_proof_url || (match ? match[1].trim() : null)
  const cleanNotes = rawNotes
    .replace(/\[Attached Photo:\s*https?:\/\/[^\]]+\]/gi, '')
    .trim()

  return { cleanNotes, photoUrl }
}

export default function TrackOrder() {
  const [code, setCode] = useState('')
  const [order, setOrder] = useState<any>(null)
  const [searched, setSearched] = useState(false)
  const [loading, setLoading] = useState(false)

  const runSearch = useCallback(async (targetCode: string) => {
    const cleaned = targetCode.trim().toUpperCase()
    if (!cleaned) return

    setLoading(true)
    setSearched(true)

    try {
      // Try with status log first; fall back to orders table if relation isn't linked
      const { data, error } = await supabase
        .from('orders')
        .select('*, order_status_log(status, changed_at)')
        .eq('code', cleaned)
        .maybeSingle()

      if (!error && data) {
        setOrder(data)
        return
      }

      const { data: plainOrder } = await supabase
        .from('orders')
        .select('*')
        .eq('code', cleaned)
        .maybeSingle()

      setOrder(plainOrder || null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const urlCode = params.get('code')
    if (urlCode) {
      setCode(urlCode)
      runSearch(urlCode)
    }
  }, [runSearch])

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    await runSearch(code)
  }

  const currentStepIndex = order
    ? Math.max(0, STEPS.indexOf(order.status as (typeof STEPS)[number]))
    : 0

  const { cleanNotes, photoUrl } = order
    ? extractAttachedPhoto(order)
    : { cleanNotes: '', photoUrl: null }

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#F4F7F2] to-[#E6F4EA] p-4 sm:p-6 flex justify-center items-start pt-8 font-sans">
      <div className="bg-white/95 backdrop-blur-md p-6 sm:p-7 rounded-[32px] shadow-[0_12px_30px_rgba(0,0,0,0.08)] w-full max-w-md border border-white">
        <div className="flex items-center justify-between mb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-gray-600 hover:text-[#009938] bg-gray-100 hover:bg-emerald-50 px-3 py-2 rounded-xl transition-colors"
          >
            <ArrowLeft size={15} /> Home
          </Link>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#009938]">
            Live Order Status
          </span>
        </div>

        <h1 className="text-2xl font-black text-gray-900 mb-4">Track Your Order</h1>

        <form onSubmit={handleSearch} className="flex gap-2 mb-6">
          <div className="relative flex-1">
            <Search size={17} className="absolute left-3.5 top-3.5 text-gray-400" />
            <input
              type="text"
              placeholder="Enter Code (e.g., GM-1234)"
              className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-10 pr-3.5 py-3 text-gray-900 uppercase font-extrabold text-sm focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="relative overflow-hidden bg-gradient-to-b from-[#24C45E] via-[#009E3B] to-[#00772C] text-white px-5 py-3 rounded-2xl border-t border-emerald-200/80 border-b-3 border-b-[#004D1C] shadow-[0_6px_14px_rgba(0,158,59,0.35),inset_0_1px_2px_rgba(255,255,255,0.65)] hover:brightness-105 active:translate-y-[2px] active:border-b-0 font-extrabold text-sm transition-all disabled:opacity-60"
          >
            {loading ? '...' : 'Track'}
          </button>
        </form>

        {searched && !loading && !order && (
          <div className="bg-red-50 border border-red-100 text-red-600 text-center font-bold text-sm p-4 rounded-2xl">
            Order not found. Double-check your tracking code (like GM-5546).
          </div>
        )}

        {order && (
          <div className="border-t border-gray-100 pt-5 space-y-5">
            <div className="flex justify-between items-start gap-2">
              <div>
                <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-widest">
                  Tracking Code
                </span>
                <h2 className="text-2xl font-black text-gray-900 flex items-center gap-2">
                  <Package size={20} className="text-[#009938]" /> {order.code}
                </h2>
              </div>
              <span className="px-3 py-1.5 bg-emerald-100 text-[#008F35] rounded-full text-[10px] font-extrabold uppercase tracking-wider">
                {String(order.status || '').replace('_', ' ')}
              </span>
            </div>

            {/* 4-STEP PROGRESS BAR */}
            <div className="grid grid-cols-4 gap-1.5">
              {STEPS.map((step, idx) => {
                const done = idx <= currentStepIndex
                return (
                  <div key={step} className="space-y-1.5">
                    <div
                      className={`h-2 rounded-full transition-all ${
                        done ? 'bg-[#009938]' : 'bg-gray-200'
                      }`}
                    />
                    <p
                      className={`text-[10px] font-extrabold uppercase text-center ${
                        done ? 'text-[#008F35]' : 'text-gray-400'
                      }`}
                    >
                      {step.replace('_', ' ')}
                    </p>
                  </div>
                )
              })}
            </div>

            <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-2 text-xs">
              <div className="flex items-start gap-2 text-gray-700">
                <MapPin size={15} className="text-[#FF7A00] shrink-0 mt-0.5" />
                <div>
                  <span className="text-gray-400 font-bold uppercase text-[10px] block">
                    Drop-off ({order.area || 'city'})
                  </span>
                  <strong className="text-gray-900 text-sm">{order.dropoff_address}</strong>
                </div>
              </div>

              <div className="pt-2 border-t border-gray-200/70 flex items-center justify-between">
                <span className="text-gray-500 font-bold">Delivery Fee</span>
                <span className="font-black text-gray-900 text-sm">
                  {order.fee !== null && order.fee !== undefined && Number(order.fee) > 0
                    ? `₱${Number(order.fee)}`
                    : 'Pending quote'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-gray-500 font-bold">Payment</span>
                <span className="font-extrabold text-gray-800 uppercase text-[11px]">
                  {order.payment_method || 'cash'} • {order.payment_status || 'unpaid'}
                </span>
              </div>
            </div>

            {cleanNotes && (
              <div className="bg-amber-50/90 p-3.5 rounded-2xl border border-amber-200/70 text-xs text-gray-800 font-semibold whitespace-pre-wrap">
                📝 {cleanNotes}
              </div>
            )}

            {(photoUrl || order.proof_url) && (
              <div className="flex items-center gap-3 flex-wrap text-xs">
                {photoUrl && (
                  <a
                    href={photoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 bg-emerald-50 text-[#008F35] border border-emerald-200 px-3 py-2 rounded-xl font-bold"
                  >
                    <ImageIcon size={14} /> Attached Photo
                  </a>
                )}
                {order.proof_url && (
                  <a
                    href={order.proof_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200 px-3 py-2 rounded-xl font-bold"
                  >
                    <Receipt size={14} /> GCash Receipt
                  </a>
                )}
              </div>
            )}

            <OrderChat
              orderCode={order.code}
              role="customer"
              senderLabel={order.customer_name || 'Customer'}
              defaultOpen={true}
            />

            {Array.isArray(order.order_status_log) && order.order_status_log.length > 0 && (
              <div>
                <h3 className="font-extrabold text-gray-700 mb-2.5 text-[11px] uppercase tracking-wider flex items-center gap-1.5">
                  <Clock size={13} className="text-[#009938]" /> Delivery Timeline
                </h3>
                <div className="space-y-2">
                  {order.order_status_log.map((log: any, index: number) => (
                    <div
                      key={index}
                      className="flex justify-between items-center text-xs bg-gray-50/80 px-3 py-2 rounded-xl border border-gray-100"
                    >
                      <span className="uppercase font-extrabold text-[#008F35] flex items-center gap-1.5">
                        <CheckCircle2 size={13} /> {String(log.status || '').replace('_', ' ')}
                      </span>
                      <span className="text-gray-500 font-semibold">
                        {log.changed_at ? new Date(log.changed_at).toLocaleTimeString() : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  )
}