'use client'

import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { playAlertChime, requestBrowserAlertPermission, showBrowserAlert } from '@/lib/alerts'
import { formatWaitTime, parseOrderMeta } from '@/lib/order-helpers'
import {
  Package,
  User,
  MapPin,
  Receipt,
  RefreshCw,
  BarChart3,
  TrendingUp,
  Clock,
  Map,
  LogOut,
  Search,
  Image as ImageIcon,
  X,
  ExternalLink,
  CheckCircle2,
  Ban,
  Check,
  Bell,
} from 'lucide-react'

type StatusFilter = 'all' | 'new' | 'assigned' | 'picked_up' | 'delivered' | 'cancelled'

const CANCEL_REASONS = [
  'No rider available right now',
  'Store closed or item out of stock',
  'Long wait / queue delay',
  'Customer requested cancellation',
  'Unable to reach customer',
]

export default function AdminDashboard() {
  const [orders, setOrders] = useState<any[]>([])
  const [riders, setRiders] = useState<any[]>([])
  const [feeDrafts, setFeeDrafts] = useState<Record<number, string>>({})
  const [savedFeeOrderId, setSavedFeeOrderId] = useState<number | null>(null)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [previewPhoto, setPreviewPhoto] = useState<{ title: string; url: string } | null>(null)
  const [cancelTarget, setCancelTarget] = useState<any | null>(null)
  const [selectedCancelReason, setSelectedCancelReason] = useState(CANCEL_REASONS[0])
  const [customCancelReason, setCustomCancelReason] = useState('')
  const [, setNowTick] = useState(0)
  const focusedFeeOrderId = useRef<number | null>(null)
  const hasLoadedOnceRef = useRef(false)
  const knownOrderIdsRef = useRef<Set<number>>(new Set())
  const router = useRouter()

  useEffect(() => {
    const timer = setInterval(() => setNowTick((t) => t + 1), 30000)
    return () => clearInterval(timer)
  }, [])

  const fetchOrders = async () => {
    const res = await fetch('/api/admin/orders')
    const data = await res.json()
    if (data.orders) {
      const incomingIds = new Set<number>(data.orders.map((o: any) => Number(o.id)))

      if (hasLoadedOnceRef.current) {
        const brandNewOrders = data.orders.filter(
          (o: any) => !knownOrderIdsRef.current.has(Number(o.id)) && o.status === 'new'
        )
        if (brandNewOrders.length > 0) {
          const newest = brandNewOrders[0]
          if (soundEnabled) playAlertChime()
          showBrowserAlert(
            'G-Moves: New Order Received',
            `${newest.code} from ${newest.customer_name || 'Customer'} → ${newest.dropoff_address}`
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

  const fetchRiders = async () => {
    const res = await fetch('/api/admin/orders', { method: 'PUT' })
    const data = await res.json()
    if (data.riders) setRiders(data.riders)
  }

  useEffect(() => {
    const link = document.createElement('link')
    link.rel = 'manifest'
    link.href = '/manifest-admin.json'
    document.head.appendChild(link)
    return () => {
      document.head.removeChild(link)
    }
  }, [])

  useEffect(() => {
    fetchOrders()
    fetchRiders()

    const channel = supabase
      .channel('admin-orders-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          fetchOrders()
        }
      )
      .subscribe()

    const interval = setInterval(() => {
      fetchOrders()
    }, 10000)

    return () => {
      supabase.removeChannel(channel)
      clearInterval(interval)
    }
  }, [soundEnabled])

  const handleToggleAlerts = async () => {
    const nextEnabled = !soundEnabled
    setSoundEnabled(nextEnabled)
    if (nextEnabled) {
      await requestBrowserAlertPermission()
      playAlertChime()
    }
  }

  const assignRider = async (orderId: number, riderId: string, currentStatus?: string) => {
    if (!riderId) return
    const nextStatus = currentStatus === 'new' || !currentStatus ? 'assigned' : currentStatus
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: orderId, status: nextStatus, rider_id: riderId }),
    })
    if (res.ok) fetchOrders()
  }

  const updateStatus = async (id: number, newStatus: string) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: newStatus }),
    })
    if (res.ok) fetchOrders()
  }

  const openCancelModal = (order: any) => {
    setCancelTarget(order)
    setSelectedCancelReason(CANCEL_REASONS[0])
    setCustomCancelReason('')
  }

  const confirmCancelOrder = async () => {
    if (!cancelTarget) return
    const reasonText =
      selectedCancelReason === 'Other'
        ? customCancelReason.trim() || 'Cancelled by dispatch'
        : customCancelReason.trim()
        ? `${selectedCancelReason} — ${customCancelReason.trim()}`
        : selectedCancelReason

    const existingNotes = typeof cancelTarget.notes === 'string' ? cancelTarget.notes.trim() : ''
    const updatedNotes = existingNotes
      ? `${existingNotes}\n[Cancelled Reason: ${reasonText}]`
      : `[Cancelled Reason: ${reasonText}]`

    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: cancelTarget.id,
        status: 'cancelled',
        notes: updatedNotes,
      }),
    })

    if (res.ok) {
      setCancelTarget(null)
      fetchOrders()
    }
  }

  const togglePaymentStatus = async (order: any) => {
    const nextPayment = order.payment_status === 'paid' ? 'unpaid' : 'paid'
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: order.id, payment_status: nextPayment }),
    })
    if (res.ok) fetchOrders()
  }

  const updateFee = async (id: number, fee?: string) => {
    const rawValue = fee !== undefined ? fee : (feeDrafts[id] ?? '')
    if (rawValue.trim() === '') return
    const numericFee = Number(rawValue)
    if (Number.isNaN(numericFee) || numericFee < 0) return

    setFeeDrafts((prev) => ({ ...prev, [id]: String(numericFee) }))

    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, fee: numericFee }),
    })
    if (res.ok) {
      setSavedFeeOrderId(id)
      setTimeout(() => {
        setSavedFeeOrderId((prev) => (prev === id ? null : prev))
      }, 2000)
      fetchOrders()
    }
  }

  const handleLogout = () => {
    document.cookie = 'admin_auth=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
    router.push('/admin-login')
  }

  const getStatusStyle = (status: string) => {
    if (status === 'new') return 'bg-orange-100 text-[#FF7A00]'
    if (status === 'assigned') return 'bg-blue-100 text-blue-600'
    if (status === 'picked_up') return 'bg-purple-100 text-purple-600'
    if (status === 'delivered') return 'bg-green-100 text-[#008F35]'
    if (status === 'cancelled') return 'bg-red-100 text-red-600'
    return 'bg-gray-100 text-gray-600'
  }

  const getRiderName = (riderId: any) => {
    const found = riders.find((r) => String(r.id) === String(riderId))
    return found?.name || 'Assigned'
  }

  const totalOrders = orders.length
  const newCount = orders.filter((o) => o.status === 'new').length
  const assignedCount = orders.filter((o) => o.status === 'assigned').length
  const pickedUpCount = orders.filter((o) => o.status === 'picked_up').length
  const activeOrders = orders.filter(
    (o) => o.status !== 'delivered' && o.status !== 'cancelled'
  ).length
  const deliveredOrders = orders.filter((o) => o.status === 'delivered').length
  const cancelledCount = orders.filter((o) => o.status === 'cancelled').length
  const totalEarnings = orders
    .filter((o) => o.status === 'delivered')
    .reduce((sum, o) => sum + (Number(o.fee) || 0), 0)

  const filterTabs: { key: StatusFilter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: totalOrders },
    { key: 'new', label: 'New', count: newCount },
    { key: 'assigned', label: 'Assigned', count: assignedCount },
    { key: 'picked_up', label: 'Picked Up', count: pickedUpCount },
    { key: 'delivered', label: 'Delivered', count: deliveredOrders },
    { key: 'cancelled', label: 'Cancelled', count: cancelledCount },
  ]

  const filteredOrders = orders.filter((order) => {
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter
    const q = searchTerm.toLowerCase().trim()
    const matchesSearch =
      !q ||
      order.code?.toLowerCase().includes(q) ||
      order.customer_name?.toLowerCase().includes(q) ||
      order.dropoff_address?.toLowerCase().includes(q)
    return matchesStatus && matchesSearch
  })

  return (
    <main className="min-h-screen bg-[#F4F7F2] p-4 sm:p-8 font-sans pb-16 relative">
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full p-4 sm:p-5 shadow-2xl space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-black text-gray-900 text-sm sm:text-base">{previewPhoto.title}</h3>
              <div className="flex items-center gap-2">
                <a
                  href={previewPhoto.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#008F35] bg-emerald-50 px-3 py-1.5 rounded-xl hover:bg-emerald-100"
                >
                  Open Full <ExternalLink size={13} />
                </a>
                <button
                  onClick={() => setPreviewPhoto(null)}
                  className="p-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <img
              src={previewPhoto.url}
              alt={previewPhoto.title}
              className="w-full max-h-[70vh] object-contain rounded-2xl bg-gray-50 border border-gray-100"
            />
          </div>
        </div>
      )}

      {cancelTarget && (
        <div
          onClick={() => setCancelTarget(null)}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-extrabold uppercase text-red-600">
                  Cancel Order • {cancelTarget.code}
                </p>
                <h3 className="font-black text-gray-900 text-base">Select Cancellation Reason</h3>
              </div>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="p-1.5 rounded-xl bg-gray-100 text-gray-600"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2">
              {[...CANCEL_REASONS, 'Other'].map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setSelectedCancelReason(reason)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-2xl text-xs font-extrabold border transition-colors ${
                    selectedCancelReason === reason
                      ? 'bg-red-50 text-red-700 border-red-300'
                      : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  {reason}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-[10px] font-extrabold uppercase text-gray-500 mb-1">
                Extra Note for Customer (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Store closed early due to rain"
                value={customCancelReason}
                onChange={(e) => setCustomCancelReason(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-red-400"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="flex-1 py-2.5 rounded-xl text-xs font-extrabold bg-gray-100 text-gray-700 hover:bg-gray-200"
              >
                Keep Order
              </button>
              <button
                type="button"
                onClick={confirmCancelOrder}
                className="flex-1 py-2.5 rounded-xl text-xs font-extrabold bg-red-600 text-white hover:bg-red-700"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-[1400px] mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 bg-white/95 backdrop-blur-md p-5 rounded-[28px] shadow-[0_8px_24px_rgba(0,0,0,0.05)] border border-white gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/logo.png"
              alt="GMOVES Logo"
              className="w-12 h-12 rounded-2xl bg-white p-0.5 shadow-sm object-contain"
            />
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-gray-900">Command Center</h1>
              <p className="text-xs sm:text-sm text-[#009938] font-bold">Live Dispatch Dashboard</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto flex-wrap">
            <button
              type="button"
              onClick={handleToggleAlerts}
              className={`flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all ${
                soundEnabled
                  ? 'bg-emerald-50 text-[#008F35] hover:bg-emerald-100'
                  : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
              }`}
            >
              <Bell size={16} /> {soundEnabled ? 'Alerts On' : 'Muted'}
            </button>

            <button
              onClick={fetchOrders}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-gray-100 text-gray-800 px-4 py-2.5 rounded-xl hover:bg-gray-200 font-bold text-xs sm:text-sm transition-all"
            >
              <RefreshCw size={16} /> Sync
            </button>

            <div className="relative flex-1 sm:w-64">
              <input
                type="text"
                placeholder="Search code, name, place..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] transition-all"
              />
              <Search size={16} className="absolute left-3 top-3 text-gray-400" />
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-1.5 bg-red-50 text-red-600 px-4 py-2.5 rounded-xl hover:bg-red-100 font-bold text-xs sm:text-sm transition-all"
            >
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-6">
          <div className="bg-white/95 p-4 sm:p-5 rounded-3xl shadow-sm border border-white flex items-center gap-3.5">
            <div className="bg-blue-50 p-3 rounded-2xl text-blue-600 shrink-0">
              <BarChart3 size={22} />
            </div>
            <div>
              <p className="text-[10px] font-extrabold text-gray-400 uppercase">Total Orders</p>
              <p className="text-xl sm:text-2xl font-black text-gray-900">{totalOrders}</p>
            </div>
          </div>
          <div className="bg-white/95 p-4 sm:p-5 rounded-3xl shadow-sm border border-white flex items-center gap-3.5">
            <div className="bg-orange-50 p-3 rounded-2xl text-[#FF7A00] shrink-0">
              <Clock size={22} />
            </div>
            <div>
              <p className="text-[10px] font-extrabold text-gray-400 uppercase">Active</p>
              <p className="text-xl sm:text-2xl font-black text-gray-900">{activeOrders}</p>
            </div>
          </div>
          <div className="bg-white/95 p-4 sm:p-5 rounded-3xl shadow-sm border border-white flex items-center gap-3.5">
            <div className="bg-green-50 p-3 rounded-2xl text-[#009938] shrink-0">
              <TrendingUp size={22} />
            </div>
            <div>
              <p className="text-[10px] font-extrabold text-gray-400 uppercase">Delivered</p>
              <p className="text-xl sm:text-2xl font-black text-gray-900">{deliveredOrders}</p>
            </div>
          </div>
          <div className="bg-white/95 p-4 sm:p-5 rounded-3xl shadow-sm border border-white flex items-center gap-3.5">
            <div className="bg-emerald-50 p-3 rounded-2xl text-[#008F35] shrink-0">
              <span className="font-black text-lg leading-none">₱</span>
            </div>
            <div>
              <p className="text-[10px] font-extrabold text-gray-400 uppercase">Earnings</p>
              <p className="text-xl sm:text-2xl font-black text-gray-900">₱{totalEarnings}</p>
            </div>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 mb-5 scrollbar-hide">
          {filterTabs.map((tab) => {
            const active = statusFilter === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`shrink-0 px-4 py-2 rounded-full text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#009938] text-white shadow-sm'
                    : 'bg-white/90 text-gray-700 border border-gray-200/80 hover:bg-white'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 flex justify-center">
            <p className="animate-pulse font-bold text-gray-400">Loading orders...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-10 text-center">
            <p className="font-extrabold text-gray-700 text-base">No matching orders</p>
            <p className="text-xs text-gray-400 mt-1">
              Try clearing your search or switching status filters.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-4 md:hidden">
              {filteredOrders.map((order) => {
                const { cleanNotes, photoUrl, cancelReason } = parseOrderMeta(order)
                const waitInfo = formatWaitTime(order.created_at, order.status)
                const isPaid = order.payment_status === 'paid'
                const serverFeeStr =
                  order.fee !== null && order.fee !== undefined && Number(order.fee) > 0
                    ? String(order.fee)
                    : ''
                const feeVal = feeDrafts[order.id] !== undefined ? feeDrafts[order.id] : serverFeeStr
                const isSaved = savedFeeOrderId === order.id

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-3xl p-4 shadow-sm border border-gray-100 space-y-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Package size={16} className="text-[#009938]" />
                        <span className="font-black text-[#009938] text-base">{order.code}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {waitInfo && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              waitInfo.isDelayed
                                ? 'bg-red-100 text-red-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {waitInfo.label}
                          </span>
                        )}
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase ${getStatusStyle(
                            order.status
                          )}`}
                        >
                          {order.status.replace('_', ' ')}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-gray-700 space-y-1">
                      <p className="font-extrabold text-gray-900 text-sm">{order.customer_name}</p>
                      <p className="text-gray-500">{order.customer_phone}</p>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="font-semibold text-gray-800 flex items-center gap-1">
                          <MapPin size={14} className="text-[#FF7A00] shrink-0" />
                          {order.dropoff_address}
                        </span>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                            order.dropoff_address + ', Masbate'
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 p-1.5 bg-blue-50 rounded-lg shrink-0"
                        >
                        </a>
                      </div>
                    </div>

                    {cleanNotes && (
                      <div className="text-xs text-gray-800 bg-amber-50 border border-amber-100 px-3 py-2 rounded-xl break-words">
                        📝 {cleanNotes}
                      </div>
                    )}

                    {cancelReason && (
                      <div className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-xl font-bold break-words">
                        Reason: {cancelReason}
                      </div>
                    )}

                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <button
                        type="button"
                        onClick={() => togglePaymentStatus(order)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-extrabold border ${
                          isPaid
                            ? 'bg-emerald-50 text-[#008F35] border-emerald-200'
                            : 'bg-gray-50 text-gray-600 border-gray-200'
                        }`}
                      >
                        <CheckCircle2 size={13} />
                        {order.payment_method === 'gcash' ? 'GCash' : 'COD'}: {isPaid ? 'Paid' : 'Unpaid'}
                      </button>

                      {photoUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewPhoto({
                              title: `${order.code} — Customer Reference Photo`,
                              url: photoUrl,
                            })
                          }
                          className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg font-bold"
                        >
                          <ImageIcon size={13} /> Rider Photo
                        </button>
                      )}
                      {order.proof_url && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewPhoto({
                              title: `${order.code} — GCash Receipt`,
                              url: order.proof_url,
                            })
                          }
                          className="inline-flex items-center gap-1 text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg font-bold"
                        >
                          <Receipt size={13} /> GCash Receipt
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <select
                        onChange={(e) => assignRider(order.id, e.target.value, order.status)}
                        className="border border-gray-200 rounded-xl p-2 text-xs bg-gray-50 font-bold text-gray-800"
                        value={order.rider_id || ''}
                      >
                        <option value="" disabled>
                          Assign Rider...
                        </option>
                        {riders.map((rider) => (
                          <option key={rider.id} value={rider.id}>
                            {rider.name}
                          </option>
                        ))}
                      </select>

                      <div className="relative flex items-center gap-1">
                        <div className="relative flex-1">
                          <span className="absolute left-2.5 top-2 text-gray-400 font-bold text-xs">
                            ₱
                          </span>
                          <input
                            type="number"
                            placeholder="Fee"
                            value={feeVal}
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
                              updateFee(order.id, e.target.value)
                            }}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-6 pr-2 py-1.5 text-xs text-gray-900 font-extrabold"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => updateFee(order.id)}
                          className={`px-2 py-1.5 rounded-xl text-[10px] font-extrabold shrink-0 ${
                            isSaved
                              ? 'bg-emerald-100 text-[#008F35]'
                              : 'bg-gray-200 text-gray-800'
                          }`}
                        >
                          {isSaved ? '✓' : 'Save'}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      {order.status === 'assigned' && (
                        <button
                          onClick={() => updateStatus(order.id, 'picked_up')}
                          className="flex-1 bg-purple-600 text-white py-2.5 rounded-xl text-xs font-bold"
                        >
                          Mark Picked Up
                        </button>
                      )}
                      {order.status === 'picked_up' && (
                        <button
                          onClick={() => updateStatus(order.id, 'delivered')}
                          className="flex-1 bg-[#009938] text-white py-2.5 rounded-xl text-xs font-bold"
                        >
                          Mark Delivered
                        </button>
                      )}
                      {order.status !== 'delivered' && order.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => openCancelModal(order)}
                          className="px-3 py-2.5 rounded-xl text-xs font-bold bg-red-50 text-red-600 hover:bg-red-100"
                        >
                          Cancel
                        </button>
                      )}
                      {order.status === 'delivered' && (
                        <span className="w-full text-center text-[#008F35] font-extrabold text-xs bg-green-50 py-2 rounded-xl border border-green-200">
                          Completed
                        </span>
                      )}
                      {order.status === 'cancelled' && (
                        <span className="w-full text-center text-red-600 font-extrabold text-xs bg-red-50 py-2 rounded-xl border border-red-200">
                          Cancelled
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="hidden md:block bg-white rounded-3xl shadow-lg shadow-green-900/5 border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm text-gray-800">
                  <thead className="bg-[#009938] text-white">
                    <tr>
                      <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Order</th>
                      <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Customer</th>
                      <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Route</th>
                      <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Status</th>
                      <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Rider</th>
                      <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Fee</th>
                      <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Payment & Photos</th>
                      <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredOrders.map((order) => {
                      const { cleanNotes, photoUrl, cancelReason } = parseOrderMeta(order)
                      const waitInfo = formatWaitTime(order.created_at, order.status)
                      const isPaid = order.payment_status === 'paid'
                      const serverFeeStr =
                        order.fee !== null && order.fee !== undefined && Number(order.fee) > 0
                          ? String(order.fee)
                          : ''
                      const feeVal =
                        feeDrafts[order.id] !== undefined ? feeDrafts[order.id] : serverFeeStr
                      const isSaved = savedFeeOrderId === order.id

                      return (
                        <tr key={order.id} className="hover:bg-[#F4FBF6] transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <Package size={16} className="text-[#009938]" />
                              <span className="font-extrabold text-[#009938] text-base">
                                {order.code}
                              </span>
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-gray-900">{order.customer_name}</span>
                              <span className="text-gray-500 text-xs">{order.customer_phone}</span>
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <div className="flex items-center gap-1">
                                <span className="font-medium text-gray-800 flex items-center gap-1 whitespace-nowrap">
                                  <MapPin size={14} className="text-[#FF7A00]" />{' '}
                                  {order.dropoff_address}
                                </span>
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                    order.dropoff_address + ', Masbate'
                                  )}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-blue-500 hover:text-blue-700 ml-1"
                                >
                                </a>
                              </div>
                              <span className="text-gray-500 text-[10px] uppercase font-bold ml-5">
                                {order.area}
                              </span>

                              {cleanNotes && (
                                <div
                                  className="mt-1 text-xs text-[#FF7A00] bg-orange-50 px-2 py-1 rounded-md max-w-[220px] break-words"
                                  title={cleanNotes}
                                >
                                  📝 {cleanNotes}
                                </div>
                              )}
                              {cancelReason && (
                                <div className="mt-1 text-[11px] text-red-700 bg-red-50 border border-red-200 px-2 py-1 rounded-md max-w-[220px] font-bold break-words">
                                  Reason: {cancelReason}
                                </div>
                              )}
                            </div>
                          </td>

                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex flex-col gap-1 items-start">
                              <span
                                className={`px-3 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${getStatusStyle(
                                  order.status
                                )}`}
                              >
                                {order.status.replace('_', ' ')}
                              </span>
                              {waitInfo && (
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                    waitInfo.isDelayed
                                      ? 'bg-red-100 text-red-700'
                                      : 'bg-gray-100 text-gray-600'
                                  }`}
                                >
                                  {waitInfo.label}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex flex-col gap-1">
                              <select
                                onChange={(e) => assignRider(order.id, e.target.value, order.status)}
                                className="border border-gray-200 rounded-xl p-2 text-xs bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#00A83E] font-bold text-gray-800"
                                value={order.rider_id || ''}
                              >
                                <option value="" disabled>
                                  Select Rider...
                                </option>
                                {riders.map((rider) => (
                                  <option key={rider.id} value={rider.id}>
                                    {rider.name}
                                  </option>
                                ))}
                              </select>
                              {order.rider_id && (
                                <span className="text-[10px] text-gray-500 font-bold flex items-center gap-1">
                                  <User size={11} /> {getRiderName(order.rider_id)}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5 w-32">
                              <div className="relative flex-1">
                                <span className="absolute left-2.5 top-2 text-gray-400 font-bold text-xs">
                                  ₱
                                </span>
                                <input
                                  type="number"
                                  placeholder="0"
                                  value={feeVal}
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
                                    updateFee(order.id, e.target.value)
                                  }}
                                  className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-6 pr-2 py-1.5 text-sm text-gray-900 font-extrabold focus:outline-none focus:ring-2 focus:ring-[#00A83E] transition-all"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => updateFee(order.id)}
                                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0 flex items-center gap-0.5 ${
                                  isSaved
                                    ? 'bg-emerald-100 text-[#008F35]'
                                    : 'bg-gray-100 hover:bg-gray-200 text-gray-800'
                                }`}
                              >
                                {isSaved ? (
                                  <>
                                    <Check size={12} /> Saved
                                  </>
                                ) : (
                                  'Save'
                                )}
                              </button>
                            </div>
                          </td>

                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex flex-col gap-1.5 items-start">
                              <button
                                type="button"
                                onClick={() => togglePaymentStatus(order)}
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border cursor-pointer ${
                                  isPaid
                                    ? 'bg-emerald-50 text-[#008F35] border-emerald-200'
                                    : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                                }`}
                              >
                                {order.payment_method === 'gcash' ? 'GCash' : 'COD'} •{' '}
                                {isPaid ? 'Paid ✓' : 'Unpaid'}
                              </button>

                              {photoUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewPhoto({
                                      title: `${order.code} — Customer Reference Photo`,
                                      url: photoUrl,
                                    })
                                  }
                                  className="flex items-center gap-1 text-[#008F35] underline text-xs font-bold hover:text-[#006B27]"
                                >
                                  <ImageIcon size={14} /> Rider Photo
                                </button>
                              )}
                              {order.proof_url && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewPhoto({
                                      title: `${order.code} — GCash Receipt`,
                                      url: order.proof_url,
                                    })
                                  }
                                  className="flex items-center gap-1 text-blue-600 underline text-xs font-bold hover:text-blue-800"
                                >
                                  <Receipt size={14} /> Receipt
                                </button>
                              )}
                            </div>
                          </td>

                          <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                            {order.status === 'assigned' && (
                              <button
                                onClick={() => updateStatus(order.id, 'picked_up')}
                                className="bg-purple-500 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-purple-600 transition-colors shadow-sm active:scale-95"
                              >
                                Picked Up
                              </button>
                            )}
                            {order.status === 'picked_up' && (
                              <button
                                onClick={() => updateStatus(order.id, 'delivered')}
                                className="bg-[#00A83E] text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-[#007A2C] transition-colors shadow-sm active:scale-95"
                              >
                                Deliver
                              </button>
                            )}
                            {order.status !== 'delivered' && order.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={() => openCancelModal(order)}
                                className="inline-flex items-center gap-1 bg-red-50 text-red-600 px-3 py-2 rounded-xl text-xs font-bold hover:bg-red-100 transition-colors"
                              >
                                <Ban size={13} /> Cancel
                              </button>
                            )}
                            {order.status === 'delivered' && (
                              <span className="text-[#008F35] font-extrabold text-xs bg-green-50 px-3 py-1.5 rounded-xl border border-green-200">
                                Completed
                              </span>
                            )}
                            {order.status === 'cancelled' && (
                              <span className="text-red-600 font-extrabold text-xs bg-red-50 px-3 py-1.5 rounded-xl border border-red-200">
                                Cancelled
                              </span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  )
}