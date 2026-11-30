'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import {
  User, Phone, MapPin, Store, CreditCard, FileText,
  CheckCircle2, History, Search, ChevronRight,
  MessageCircle, Home as HomeIcon, ShoppingBag, Plus, Sparkles, X
} from 'lucide-react'
import Link from 'next/link'

export default function Home() {
  const [formData, setFormData] = useState({
    customer_name: '', customer_phone: '', type: 'food',
    pickup_address: '', dropoff_address: '', area: 'city',
    payment_method: 'cash', notes: '',
  })
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [showToast, setShowToast] = useState<{ type: 'success' | 'error', msg: string } | null>(null)
  const [recentOrders, setRecentOrders] = useState<string[]>([])

  const [showForm, setShowForm] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showCoverageBanner, setShowCoverageBanner] = useState(false)

  useEffect(() => {
    const link = document.createElement('link')
    link.rel = 'manifest'
    link.href = '/manifest-customer.json'
    document.head.appendChild(link)

    const saved = localStorage.getItem('gmoves_recent_orders')
    if (saved) {
      setRecentOrders(JSON.parse(saved))
    }

    return () => { document.head.removeChild(link) }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      let proofUrl = null
      if (file) {
        const fileExt = file.name.split('.').pop()
        const fileName = `${Date.now()}.${fileExt}`
        const { error } = await supabase.storage.from('proofs').upload(fileName, file)
        if (error) throw error
        const { data: { publicUrl } } = supabase.storage.from('proofs').getPublicUrl(fileName)
        proofUrl = publicUrl
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, proof_url: proofUrl }),
      })

      const data = await res.json()
      if (res.ok) {
        setShowToast({ type: 'success', msg: `Booked! Tracking Code: ${data.order.code}` })

        const newCode = data.order.code
        const updatedRecent = [newCode, ...recentOrders.filter(c => c !== newCode)].slice(0, 5)
        setRecentOrders(updatedRecent)
        localStorage.setItem('gmoves_recent_orders', JSON.stringify(updatedRecent))

        setFormData({
          customer_name: '', customer_phone: '', type: 'food',
          pickup_address: '', dropoff_address: '', area: 'city', payment_method: 'cash', notes: '',
        })
        setFile(null)
        setShowForm(false)
      } else {
        setShowToast({ type: 'error', msg: data.error })
      }
    } catch (err: any) {
      setShowToast({ type: 'error', msg: err.message })
    } finally {
      setLoading(false)
      setTimeout(() => setShowToast(null), 5000)
    }
  }

  // UNIFIED 3D ICON SET FOR ALL 6 SERVICES
  const deliveryTypes = [
    {
      id: 'food',
      img: 'https://img.icons8.com/3d-fluency/94/hamburger.png',
      label: 'Fast Food',
      sub: 'Hot meals fast',
      cardStyle: 'from-amber-50/90 to-orange-50/60 border-orange-100/80',
    },
    {
      id: 'grocery',
      img: 'https://img.icons8.com/3d-fluency/94/shopping-basket-2.png',
      label: 'Groceries',
      sub: 'Market & supermarket',
      cardStyle: 'from-emerald-50/90 to-green-50/60 border-emerald-100/80',
    },
    {
      id: 'medicine',
      img: 'https://img.icons8.com/3d-fluency/94/pill.png',
      label: 'Pharmacy',
      sub: 'Meds & essentials',
      cardStyle: 'from-rose-50/90 to-red-50/60 border-rose-100/80',
    },
    {
      id: 'cake',
      img: 'https://img.icons8.com/3d-fluency/94/birthday-cake.png',
      label: 'Cakes & Flowers',
      sub: 'Special surprises',
      cardStyle: 'from-pink-50/90 to-fuchsia-50/60 border-pink-100/80',
    },
    {
      id: 'cargo',
      img: 'https://img.icons8.com/3d-fluency/94/cardboard-box.png',
      label: 'Cargo',
      sub: 'Boxes & parcels',
      cardStyle: 'from-slate-100/90 to-gray-50/60 border-slate-200/80',
    },
    {
      id: 'pasuyo',
      img: 'https://img.icons8.com/3d-fluency/94/rocket.png',
      label: 'Pasuyo',
      sub: 'Custom errands',
      cardStyle: 'from-sky-50/90 to-blue-50/60 border-sky-100/80',
    },
  ]

  return (
    <main className="min-h-screen bg-[#F4F7F5] pb-32 font-sans relative selection:bg-[#00A83E] selection:text-white">

      {/* Toast Notification */}
      {showToast && (
        <div className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-sm px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 font-bold text-sm text-white backdrop-blur-md transition-all ${showToast.type === 'success' ? 'bg-[#009636]/95' : 'bg-red-600/95'}`}>
          {showToast.type === 'success' ? <CheckCircle2 size={20} className="shrink-0" /> : '⚠️'}
          <span>{showToast.msg}</span>
        </div>
      )}

      {/* PREMIUM LAYERED HERO HEADER */}
      <div className="relative bg-gradient-to-br from-[#00B844] via-[#009938] to-[#00752B] rounded-b-[36px] pt-8 pb-8 px-5 shadow-[0_12px_30px_-10px_rgba(0,168,62,0.45)] overflow-hidden">
        {/* Subtle decorative light orbs */}
        <div className="absolute -top-12 -right-12 w-44 h-44 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute bottom-0 left-6 w-32 h-32 bg-emerald-300/10 rounded-full blur-xl pointer-events-none" />

        <div className="max-w-md sm:max-w-2xl mx-auto relative z-10">
          <div className="flex justify-between items-center mb-5 text-white">
            <div className="flex flex-col items-start">
              <span className="text-[10px] text-emerald-100/90 uppercase font-bold tracking-widest mb-1">
                Deliver to
              </span>
              <button
                onClick={() => setShowCoverageBanner(!showCoverageBanner)}
                className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 px-3 py-1.5 rounded-full font-bold text-xs text-white transition-all active:scale-95"
              >
                <MapPin size={13} className="text-amber-300" />
                <span>Masbate City & Nearby</span>
                <ChevronRight size={13} className={`transition-transform duration-200 ${showCoverageBanner ? '-rotate-90' : 'rotate-90'}`} />
              </button>
            </div>

            <div className="relative">
              <img
                src="/logo.png"
                alt="Gmoves"
                className="w-11 h-11 bg-white rounded-2xl p-1 shadow-lg ring-2 ring-white/30 object-contain"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-amber-400 border-2 border-[#008C33] rounded-full" />
            </div>
          </div>

          {/* Expandable Coverage Pill Info */}
          {showCoverageBanner && (
            <div className="mb-4 bg-black/20 backdrop-blur-md border border-white/15 text-emerald-50 text-xs px-4 py-2.5 rounded-2xl flex items-center justify-between">
              <span>Fast local rider dispatch across Masbate City & nearby municipalities.</span>
              <button onClick={() => setShowCoverageBanner(false)} className="ml-2 text-white/70 hover:text-white">
                <X size={14} />
              </button>
            </div>
          )}

          {/* ELEVATED SEARCH BAR */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (searchQuery.trim() !== '') {
                setFormData({ ...formData, pickup_address: searchQuery, type: 'pasuyo' })
                setShowForm(true)
              }
            }}
            className="bg-white/95 backdrop-blur-md rounded-2xl p-1.5 pl-4 flex items-center gap-2.5 shadow-[0_8px_20px_rgba(0,0,0,0.12)] border border-white"
          >
            <Search size={18} className="text-[#00A83E] shrink-0" />
            <input
              type="text"
              placeholder="Search store (e.g., Jollibee, LCC)..."
              className="flex-1 bg-transparent outline-none text-gray-800 placeholder:text-gray-400 text-sm font-medium py-2"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery.trim() && (
              <button
                type="submit"
                className="bg-[#00A83E] text-white text-xs font-bold px-3.5 py-2 rounded-xl hover:bg-[#008f34] transition-colors"
              >
                Book
              </button>
            )}
          </form>
        </div>
      </div>

      {/* MAIN CONTENT CONTAINER */}
      <div className="max-w-md sm:max-w-2xl mx-auto px-5 mt-6">
        <div className="flex items-end justify-between mb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#00A83E] flex items-center gap-1">
              <Sparkles size={12} /> On-Demand Delivery
            </p>
            <h1 className="text-2xl font-black text-gray-900 tracking-tight">
              Ipa-GMOVES Mo Na!
            </h1>
          </div>
        </div>

        {/* 2x3 SERVICE GRID WITH UNIFIED 3D ART */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 mb-7">
          {deliveryTypes.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setFormData({ ...formData, type: t.id })
                setShowForm(true)
              }}
              className={`group relative bg-gradient-to-b ${t.cardStyle} border p-4 rounded-[26px] shadow-[0_4px_14px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_24px_rgba(0,168,62,0.12)] flex flex-col items-center text-center transition-all duration-200 hover:-translate-y-1 active:scale-[0.97]`}
            >
              <div className="w-16 h-16 mb-2.5 flex items-center justify-center rounded-2xl bg-white/70 shadow-inner group-hover:scale-105 transition-transform duration-200">
                <img src={t.img} alt={t.label} className="w-12 h-12 object-contain drop-shadow-md" />
              </div>
              <span className="font-extrabold text-gray-900 text-sm leading-tight">
                {t.label}
              </span>
              <span className="text-[11px] font-medium text-gray-500 mt-0.5">
                {t.sub}
              </span>
            </button>
          ))}
        </div>

        {/* RECENT ORDERS CARD */}
        {recentOrders.length > 0 && (
          <div className="mb-6 bg-white/90 backdrop-blur-md rounded-3xl p-4 shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5 text-gray-500 text-[11px] font-extrabold uppercase tracking-wider">
                <History size={14} className="text-[#00A83E]" /> Recent Bookings
              </div>
              <Link href="/track" className="text-[11px] font-bold text-[#00A83E] hover:underline">
                View all
              </Link>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {recentOrders.map((code) => (
                <Link
                  href={`/track?code=${code}`}
                  key={code}
                  className="shrink-0 flex items-center gap-1.5 bg-[#F4F7F5] border border-gray-200/70 text-gray-800 font-extrabold text-xs px-3.5 py-2 rounded-xl hover:bg-emerald-50 hover:border-emerald-200 hover:text-[#00A83E] transition-all"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00A83E]" />
                  {code}
                  <ChevronRight size={13} className="text-gray-400" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* FLOATING GLASSMORPHIC DOCK + CENTER ACTION BUTTON */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-md">
        <div className="relative bg-white/85 backdrop-blur-xl border border-white/80 shadow-[0_12px_35px_rgba(0,0,0,0.12)] rounded-[28px] px-4 py-2.5 flex items-center justify-between">
          
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex-1 flex flex-col items-center justify-center py-1 text-[#00A83E]"
          >
            <HomeIcon size={21} strokeWidth={2.4} />
            <span className="text-[10px] font-extrabold mt-1">Home</span>
          </button>

          <Link
            href="/track"
            className="flex-1 flex flex-col items-center justify-center py-1 text-gray-400 hover:text-gray-700 transition-colors"
          >
            <ShoppingBag size={21} strokeWidth={2} />
            <span className="text-[10px] font-bold mt-1">Track</span>
          </Link>

          {/* CENTER FLOATING BOOKING TRIGGER */}
          <div className="flex-1 flex justify-center">
            <button
              onClick={() => setShowForm(true)}
              aria-label="Quick Book"
              className="-mt-9 w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#009636] to-[#00C84B] text-white shadow-[0_10px_22px_rgba(0,168,62,0.45)] ring-4 ring-[#F4F7F5] flex items-center justify-center hover:scale-105 active:scale-95 transition-all"
            >
              <Plus size={28} strokeWidth={2.8} />
            </button>
          </div>

          <button
            onClick={() => {
              setFormData({ ...formData, type: 'pasuyo' })
              setShowForm(true)
            }}
            className="flex-1 flex flex-col items-center justify-center py-1 text-gray-400 hover:text-gray-700 transition-colors"
          >
            <Sparkles size={21} strokeWidth={2} />
            <span className="text-[10px] font-bold mt-1">Pasuyo</span>
          </button>

          <a
            href="https://m.me/102305574880806"
            target="_blank"
            rel="noreferrer"
            className="flex-1 flex flex-col items-center justify-center py-1 text-gray-400 hover:text-gray-700 transition-colors"
          >
            <MessageCircle size={21} strokeWidth={2} />
            <span className="text-[10px] font-bold mt-1">Help</span>
          </a>
        </div>
      </div>

      {/* PREMIUM BOTTOM-SHEET BOOKING MODAL */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex justify-center items-end bg-black/50 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-t-[36px] p-6 sm:p-7 max-h-[92vh] overflow-y-auto relative shadow-2xl">
            {/* Drag Handle Pill */}
            <div className="w-10 h-1.5 bg-gray-200 rounded-full mx-auto mb-5" />

            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#00A83E]">
                  New Delivery Request
                </span>
                <h2 className="text-xl font-black text-gray-900">
                  {deliveryTypes.find((t) => t.id === formData.type)?.label}
                </h2>
              </div>
              <button
                onClick={() => setShowForm(false)}
                className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Quick Category Switcher Pills inside Modal */}
            <div className="flex gap-2 overflow-x-auto pb-3 mb-4 scrollbar-hide">
              {deliveryTypes.map((t) => {
                const active = formData.type === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFormData({ ...formData, type: t.id })}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all ${
                      active
                        ? 'bg-[#00A83E] text-white shadow-sm'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {t.label}
                  </button>
                )
              })}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 pb-6">
              <div className="relative">
                <Store size={19} className="absolute left-4 top-3.5 text-[#00A83E]" />
                <input
                  type="text"
                  placeholder="Store / Pickup Location (e.g. Jollibee)"
                  required
                  className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-11 pr-4 py-3.5 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all text-sm"
                  value={formData.pickup_address}
                  onChange={(e) => setFormData({ ...formData, pickup_address: e.target.value })}
                />
              </div>

              <div className="relative">
                <FileText size={19} className="absolute left-4 top-3.5 text-gray-400" />
                <textarea
                  rows={3}
                  required
                  placeholder="Order items or errand instructions (e.g. 2pc Chickenjoy + Jolly Spaghetti)"
                  className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-11 pr-4 py-3.5 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all resize-none text-sm leading-relaxed"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                />
              </div>

              <div className="relative">
                <MapPin size={19} className="absolute left-4 top-3.5 text-[#FF7A00]" />
                <input
                  type="text"
                  placeholder="Drop-off Address (Saan ihahatid?)"
                  required
                  className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-11 pr-4 py-3.5 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#FF7A00] focus:bg-white transition-all text-sm"
                  value={formData.dropoff_address}
                  onChange={(e) => setFormData({ ...formData, dropoff_address: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="relative">
                  <User size={18} className="absolute left-3.5 top-3.5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Your Name"
                    required
                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-10 pr-3 py-3.5 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white text-sm"
                    value={formData.customer_name}
                    onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                  />
                </div>
                <div className="relative">
                  <Phone size={18} className="absolute left-3.5 top-3.5 text-gray-400" />
                  <input
                    type="tel"
                    placeholder="09XX XXX XXXX"
                    required
                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-10 pr-3 py-3.5 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white text-sm"
                    value={formData.customer_phone}
                    onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="relative">
                <CreditCard size={19} className="absolute left-4 top-3.5 text-gray-400" />
                <select
                  className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-11 pr-10 py-3.5 text-gray-800 font-bold focus:outline-none focus:ring-2 focus:ring-[#00A83E] appearance-none text-sm"
                  value={formData.payment_method}
                  onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                >
                  <option value="cash">💵 Cash on Delivery</option>
                  <option value="gcash">📱 GCash</option>
                </select>
                <div className="absolute right-4 top-3.5 pointer-events-none text-gray-400">
                  <ChevronRight size={19} className="rotate-90" />
                </div>
              </div>

              {formData.payment_method === 'gcash' && (
                <div className="bg-blue-50/70 p-4 rounded-2xl border border-blue-100">
                  <label className="block text-xs font-extrabold text-blue-800 mb-2 uppercase tracking-wider">
                    Upload GCash Receipt
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="block w-full text-xs text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-[#00B844] to-[#008530] text-white py-4 rounded-2xl shadow-[0_10px_25px_-5px_rgba(0,168,62,0.5)] hover:-translate-y-0.5 active:scale-[0.98] font-extrabold text-base transition-all mt-2 disabled:opacity-60"
              >
                {loading ? 'Submitting Order...' : 'Confirm & Book Rider'}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}