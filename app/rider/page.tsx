'use client'

import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { playAlertChime, requestBrowserAlertPermission, showBrowserAlert } from '@/lib/alerts'
import { formatWaitTime, parseOrderMeta } from '@/lib/order-helpers'
import OrderChat from './../components/OrderChat'
import {
  Phone,
  LogOut,
  PackageCheck,
  CheckCircle2,
  Navigation,
  MapPin,
  Image as ImageIcon,
  Receipt,
  ExternalLink,
  Check,
  X,
  Bell,
} from 'lucide-react'

const QUICK_FEES = [40, 50, 60, 80]

export default function RiderDashboard() {
  const [user, setUser] = useState<any>(null)
  const [orders, setOrders] = useState<any[]>([])
  const [feeDrafts, setFeeDrafts] = useState<Record<number, string>>({})
  const [savedFeeOrderId, setSavedFeeOrderId] = useState<number | null>(null)
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [loading, setLoading] = useState(true)
  const [, setNowTick] = useState(0)
  const focusedFeeOrderId = useRef<number | null>(null)
  const hasLoadedOnceRef = useRef(false)
  const knownOrderIdsRef = useRef<Set<number>>(new Set())
  const router = useRouter()

  useEffect(() => {
    const timer = setInterval(() => setNowTick((t) => t + 1), 30000)
    return () => clearInterval(timer)
  }, [])

  const showNotice = (msg: string) => {
    setToastMsg(msg)
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev))
    }, 3000)
  }

  const fetchMyOrders = async (riderId: string) => {
    const res = await fetch('/api/rider/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ riderId }),
    })
    const data = await res.json()
    if (data.orders) {
      const incomingIds = new Set<number>(data.orders.map((o: any) => Number(o.id)))

      if (hasLoadedOnceRef.current) {
        const newlyAssigned = data.orders.filter(
          (o: any) => !knownOrderIdsRef.current.has(Number(o.id))
        )
        if (newlyAssigned.length > 0) {
          const first = newlyAssigned[0]
          if (soundEnabled) playAlertChime()
          showNotice(`New delivery assigned: ${first.code}`)
          showBrowserAlert(
            'G-Moves: New Delivery Assigned',
            `${first.code} — Pickup at ${first.pickup_address}`
          )
        }
      } else {
        hasLoadedOnceRef.current = true
      }

      knownOrderIdsRef.current = incomingIds
      setOrders(data.orders)
      setFeeDrafts((prev) => {
        const next: Record<number, string> = {}
        for (const o of data.orders) {
          const serverFeeStr =
            o.fee !== null && o.fee !== undefined && Number(o.fee) > 0 ? String(o.fee) : ''
          if (focusedFeeOrderId.current === o.id && prev[o.id] !== undefined) {
            next[o.id] = prev[o.id]
          } else {
            next[o.id] = serverFeeStr
          }
        }
        return next
      })
    }
    setLoading(false)
  }

  useEffect(() => {
    const link = document.createElement('link')
    link.rel = 'manifest'
    link.href = '/manifest-rider.json'
    document.head.appendChild(link)
    return () => {
      document.head.removeChild(link)
    }
  }, [])

  useEffect(() => {
    const checkUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) {
        router.push('/rider/login')
        return
      }
      setUser(user)
      fetchMyOrders(user.id)
    }
    checkUser()
  }, [router])

  useEffect(() => {
    if (!user) return

    const channel = supabase
      .channel('rider-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          fetchMyOrders(user.id)
        }
      )
      .subscribe()

    const interval = setInterval(() => {
      fetchMyOrders(user.id)
    }, 10000)

    return () => {
      supabase.removeChannel(channel)
      clearInterval(interval)
    }
  }, [user, soundEnabled])

  const handleToggleAlerts = async () => {
    const nextEnabled = !soundEnabled
    setSoundEnabled(nextEnabled)
    if (nextEnabled) {
      await requestBrowserAlertPermission()
      playAlertChime()
      showNotice('Alerts enabled')
    } else {
      showNotice('Alerts muted')
    }
  }

  const updateStatus = async (orderId: number, orderCode: string, newStatus: string) => {
    const res = await fetch('/api/rider/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, status: newStatus }),
    })
    if (res.ok && user) {
      await fetchMyOrders(user.id)
      if (newStatus === 'picked_up') {
        showNotice(`${orderCode} marked as Picked Up`)
      } else if (newStatus === 'delivered') {
        showNotice(`${orderCode} marked as Delivered ✓`)
      }
    }
  }

  const saveFee = async (orderId: number, orderCode: string, rawFee?: string) => {
    const valueToSave = rawFee !== undefined ? rawFee : (feeDrafts[orderId] ?? '')
    if (valueToSave.trim() === '') return

    const numericFee = Number(valueToSave)
    if (Number.isNaN(numericFee) || numericFee < 0) return

    setFeeDrafts((prev) => ({ ...prev, [orderId]: String(numericFee) }))

    const res = await fetch('/api/rider/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, fee: numericFee }),
    })
    if (res.ok && user) {
      setSavedFeeOrderId(orderId)
      showNotice(`Fee ₱${numericFee} saved for ${orderCode}`)
      setTimeout(() => {
        setSavedFeeOrderId((prev) => (prev === orderId ? null : prev))
      }, 2000)
      fetchMyOrders(user.id)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/rider/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F7F2] flex justify-center items-center font-bold text-[#009938]">
        Loading Rider Dashboard...
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#F4F7F2] to-[#E6F4EA] p-4 font-sans pb-24 relative">
      {toastMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-sm bg-[#008F35] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-extrabold">
          <CheckCircle2 size={18} className="shrink-0 text-emerald-200" />
          <span>{toastMsg}</span>
        </div>
      )}

      {receiptPreviewUrl && (
        <div
          onClick={() => setReceiptPreviewUrl(null)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-4 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-black text-gray-900 text-sm">GCash Receipt</h3>
              <div className="flex items-center gap-2">
                <a
                  href={receiptPreviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-xl"
                >
                  Full Size <ExternalLink size={12} />
                </a>
                <button
                  type="button"
                  onClick={() => setReceiptPreviewUrl(null)}
                  className="p-1.5 rounded-xl bg-gray-100 text-gray-600"
                >
                  <X size={15} />
                </button>
              </div>
            </div>
            <img
              src={receiptPreviewUrl}
              alt="GCash payment receipt"
              className="w-full max-h-[65vh] object-contain rounded-2xl bg-gray-50 border border-gray-100"
            />
          </div>
        </div>
      )}

      <div className="max-w-md mx-auto">
        <div className="flex justify-between items-center mb-6 bg-white/90 backdrop-blur-xl p-4 rounded-[28px] shadow-[0_8px_24px_rgba(0,0,0,0.06)] border border-white gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo.png"
              alt="GMOVES"
              className="w-11 h-11 rounded-2xl bg-white p-0.5 shadow-sm object-contain shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-lg font-black text-gray-900 leading-tight">Hello, Rider!</h1>
              <p className="text-xs text-gray-500 font-medium truncate">{user?.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleAlerts}
              aria-label="Toggle sound alerts"
              className={`p-2.5 rounded-xl text-xs font-extrabold transition-colors ${
                soundEnabled
                  ? 'bg-emerald-50 text-[#008F35] hover:bg-emerald-100'
                  : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
              }`}
            >
              <Bell size={16} />
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-xs text-red-600 font-extrabold bg-red-50/80 hover:bg-red-100 px-3 py-2 rounded-xl transition-colors"
            >
              <LogOut size={15} /> Logout
            </button>
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white/90 backdrop-blur-md p-8 rounded-[30px] shadow-sm text-center border border-white flex flex-col items-center justify-center h-64">
            <PackageCheck size={52} className="text-gray-300 mb-3" />
            <p className="text-gray-700 font-extrabold text-lg">No active orders</p>
            <p className="text-xs text-gray-400 mt-1.5 max-w-[220px]">
              New deliveries assigned by dispatch will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => {
              const { cleanNotes, photoUrl } = parseOrderMeta(order)
              const waitInfo = formatWaitTime(order.created_at, order.status)
              const receiptUrl = order?.proof_url || null
              const serverFeeStr =
                order.fee !== null && order.fee !== undefined && Number(order.fee) > 0
                  ? String(order.fee)
                  : ''
              const currentFeeValue =
                feeDrafts[order.id] !== undefined ? feeDrafts[order.id] : serverFeeStr
              const isSaved = savedFeeOrderId === order.id

              return (
                <div
                  key={order.id}
                  className="bg-white/95 backdrop-blur-md rounded-[30px] shadow-[0_10px_28px_rgba(0,0,0,0.06)] overflow-hidden border border-white relative"
                >
                  <div
                    className={`h-2 w-full ${
                      order.status === 'assigned'
                        ? 'bg-gradient-to-r from-amber-400 to-[#FF7A00]'
                        : 'bg-gradient-to-r from-[#00B844] to-[#00752B]'
                    }`}
                  />

                  <div className="p-5 sm:p-6">
                    <div className="flex justify-between items-start gap-2 mb-4">
                      <div>
                        <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-widest">
                          Tracking Code
                        </span>
                        <h2 className="font-black text-2xl text-gray-900">{order.code}</h2>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span
                          className={`text-[10px] font-extrabold px-3 py-1.5 rounded-full uppercase tracking-wider ${
                            order.status === 'assigned'
                              ? 'bg-orange-100 text-[#FF7A00]'
                              : 'bg-emerald-100 text-[#008F35]'
                          }`}
                        >
                          {order.status.replace('_', ' ')}
                        </span>
                        {waitInfo && (
                          <span
                            className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                              waitInfo.isDelayed
                                ? 'bg-red-100 text-red-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {waitInfo.label}
                          </span>
                        )}
                      </div>
                    </div>

                    {(order.payment_method === 'gcash' || receiptUrl) && (
                      <div className="flex items-center gap-2 flex-wrap mb-4">
                        {order.payment_method === 'gcash' && (
                          <span className="text-[11px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200/80 px-2.5 py-1 rounded-xl">
                            📱 GCash {order.payment_status === 'paid' ? '• Paid' : '• Check Receipt'}
                          </span>
                        )}
                        {receiptUrl && (
                          <button
                            type="button"
                            onClick={() => setReceiptPreviewUrl(receiptUrl)}
                            className="inline-flex items-center gap-1 text-[11px] font-extrabold text-blue-700 underline bg-blue-50/70 hover:bg-blue-100/80 border border-blue-200/80 px-2.5 py-1 rounded-xl transition-colors"
                          >
                            <Receipt size={13} className="shrink-0" />
                            <span>Receipt</span>
                          </button>
                        )}
                      </div>
                    )}

                    <div className="relative pl-6 mb-5">
                      <div className="absolute left-[9px] top-2 bottom-2 w-0.5 bg-gray-200" />
                      <div className="relative mb-5">
                        <div className="absolute -left-6 top-1 w-3 h-3 bg-[#00A83E] rounded-full border-2 border-white shadow-sm" />
                        <p className="text-[10px] font-extrabold text-gray-400 uppercase mb-0.5">
                          Pickup
                        </p>
                        <p className="text-sm text-gray-900 font-bold">{order.pickup_address}</p>
                      </div>
                      <div className="relative">
                        <div className="absolute -left-6 top-1 w-3 h-3 bg-[#FF7A00] rounded-full border-2 border-white shadow-sm" />
                        <div className="flex justify-between items-center gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] font-extrabold text-gray-400 uppercase mb-0.5">
                              Drop-off ({order.area || 'city'})
                            </p>
                            <p className="text-sm text-gray-900 font-bold break-words">
                              {order.dropoff_address}
                            </p>
                          </div>
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                              order.dropoff_address + ', Masbate'
                            )}`}
                            target="_blank"
                            rel="noreferrer"
                            className="w-9 h-9 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-colors shrink-0 flex items-center justify-center border border-blue-200/70"
                            aria-label="Open drop-off in Google Maps"
                          >
                            <MapPin size={17} strokeWidth={2.3} />
                          </a>
                        </div>
                      </div>
                    </div>

                    {cleanNotes && (
                      <div className="bg-amber-50/90 p-3.5 rounded-2xl border border-amber-200/70 mb-4 flex gap-2.5 items-start">
                        <span className="text-[#FF7A00] mt-0.5 shrink-0">📝</span>
                        <p className="text-xs text-gray-800 font-semibold break-words whitespace-pre-wrap leading-relaxed">
                          {cleanNotes}
                        </p>
                      </div>
                    )}

                    {photoUrl && (
                      <div className="bg-emerald-50/70 p-3 rounded-2xl border border-emerald-200/80 mb-5">
                        <div className="flex items-center justify-between mb-2">
                          <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-950 uppercase tracking-wider">
                            <ImageIcon size={14} className="text-[#009938]" /> Customer Reference Photo
                          </span>
                          <a
                            href={photoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#008F35] hover:underline"
                          >
                            Full View <ExternalLink size={12} />
                          </a>
                        </div>
                        <a href={photoUrl} target="_blank" rel="noreferrer" className="block">
                          <img
                            src={photoUrl}
                            alt="Customer order reference"
                            className="w-full max-h-52 object-cover rounded-xl border border-emerald-200/70 bg-white"
                          />
                        </a>
                      </div>
                    )}

                    <div className="mb-5 space-y-2">
                      <div className="flex gap-3">
                        <div className="flex-1 bg-gray-50 border border-gray-200/80 p-3 rounded-2xl focus-within:ring-2 focus-within:ring-[#00A83E] focus-within:bg-white transition-all flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <label className="block text-[10px] font-extrabold text-gray-500 mb-0.5 uppercase tracking-wider">
                              Quote Fee (₱)
                            </label>
                            <input
                              type="number"
                              placeholder="Enter ₱"
                              value={currentFeeValue}
                              onFocus={() => {
                                focusedFeeOrderId.current = order.id
                              }}
                              onChange={(e) =>
                                setFeeDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                              }
                              onBlur={(e) => {
                                if (focusedFeeOrderId.current === order.id) {
                                  focusedFeeOrderId.current = null
                                }
                                saveFee(order.id, order.code, e.target.value)
                              }}
                              className="w-full bg-transparent text-xl text-gray-900 font-black focus:outline-none placeholder-gray-300"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => saveFee(order.id, order.code)}
                            className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 flex items-center gap-1 transition-all ${
                              isSaved
                                ? 'bg-emerald-100 text-[#008F35]'
                                : 'bg-gray-200/80 hover:bg-gray-300/80 text-gray-800'
                            }`}
                          >
                            {isSaved ? (
                              <>
                                <Check size={14} /> Saved
                              </>
                            ) : (
                              'Save'
                            )}
                          </button>
                        </div>
                        <a
                          href={`tel:${order.customer_phone}`}
                          className="flex flex-col items-center justify-center bg-gradient-to-b from-[#00B844] to-[#008530] text-white w-16 rounded-2xl shadow-md hover:opacity-95 transition-all active:scale-95"
                        >
                          <Phone size={19} />
                          <span className="text-[10px] font-extrabold mt-1">Call</span>
                        </a>
                      </div>

                      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
                        {QUICK_FEES.map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => saveFee(order.id, order.code, String(amt))}
                            className="shrink-0 text-[11px] font-extrabold bg-white hover:bg-emerald-50 text-gray-700 hover:text-[#008F35] border border-gray-200 px-2.5 py-1 rounded-full transition-colors"
                          >
                            ₱{amt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mb-4">
                      <OrderChat
                        orderCode={order.code}
                        role="rider"
                        senderLabel={user?.email?.split('@')[0] || 'Rider'}
                      />
                    </div>

                    {order.status === 'assigned' && (
                      <button
                        onClick={() => updateStatus(order.id, order.code, 'picked_up')}
                        className="w-full bg-gradient-to-r from-[#FFC400] to-[#FF9500] text-gray-950 p-4 rounded-2xl font-black text-base shadow-lg shadow-amber-500/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                      >
                        <Navigation size={19} /> Mark as Picked Up
                      </button>
                    )}

                    {order.status === 'picked_up' && (
                      <button
                        onClick={() => updateStatus(order.id, order.code, 'delivered')}
                        className="w-full bg-gradient-to-r from-[#00B844] to-[#00752B] text-white p-4 rounded-2xl font-black text-base shadow-lg shadow-green-600/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                      >
                        <CheckCircle2 size={19} /> Mark as Delivered
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}