'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import {
  User, Phone, MapPin, Store, CreditCard, FileText,
  CheckCircle2, History, Search, ChevronRight,
  MessageCircle, Home as HomeIcon, ShoppingBag, Plus, Sparkles, X, Camera, Image as ImageIcon, Trash2
} from 'lucide-react'
import Link from 'next/link'

type DeliveryType = {
  id: string
  img: string
  fallbackImg?: string
  label: string
  sub: string
  cardStyle: string
  textColor: string
  subColor: string
}

export default function Home() {
  const [formData, setFormData] = useState({
    customer_name: '', customer_phone: '', type: 'food',
    pickup_address: '', dropoff_address: '', area: 'city',
    payment_method: 'cash', notes: '',
  })
  const [file, setFile] = useState<File | null>(null)
  const [riderPhoto, setRiderPhoto] = useState<File | null>(null)
  const [riderPhotoPreview, setRiderPhotoPreview] = useState<string | null>(null)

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

  useEffect(() => {
    if (!riderPhoto) {
      setRiderPhotoPreview(null)
      return
    }
    const objectUrl = URL.createObjectURL(riderPhoto)
    setRiderPhotoPreview(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [riderPhoto])

  const uploadToProofsBucket = async (selectedFile: File, prefix: string) => {
    const fileExt = selectedFile.name.split('.').pop() || 'jpg'
    const fileName = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${fileExt}`
    const { error } = await supabase.storage.from('proofs').upload(fileName, selectedFile)
    if (error) throw error
    const { data: { publicUrl } } = supabase.storage.from('proofs').getPublicUrl(fileName)
    return publicUrl
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      let proofUrl = null
      if (file) {
        proofUrl = await uploadToProofsBucket(file, 'gcash')
      }

      let orderPhotoUrl = null
      if (riderPhoto) {
        orderPhotoUrl = await uploadToProofsBucket(riderPhoto, 'order_ref')
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          proof_url: proofUrl,
          order_proof_url: orderPhotoUrl,
        }),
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
        setRiderPhoto(null)
        setRiderPhotoPreview(null)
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

  const deliveryTypes: DeliveryType[] = [
    {
      id: 'food',
      img: 'https://img.icons8.com/3d-fluency/94/hamburger.png',
      label: 'Fast Food',
      sub: 'Hot meals fast',
      cardStyle: 'from-[#E8A338] via-[#DC8B24] to-[#C87518] border-amber-300/40 shadow-amber-900/15',
      textColor: 'text-white',
      subColor: 'text-amber-50/90',
    },
    {
      id: 'grocery',
      img: 'https://img.icons8.com/3d-fluency/94/shopping-basket.png',
      label: 'Groceries',
      sub: 'Market & supermarket',
      cardStyle: 'from-[#18A653] via-[#0F8E43] to-[#0B7335] border-emerald-300/40 shadow-emerald-950/15',
      textColor: 'text-white',
      subColor: 'text-emerald-50/90',
    },
    {
      id: 'medicine',
      img: 'https://img.icons8.com/3d-fluency/94/pill.png',
      label: 'Pharmacy',
      sub: 'Meds & essentials',
      cardStyle: 'from-[#DC767E] via-[#C95C66] to-[#B44650] border-rose-300/40 shadow-rose-950/15',
      textColor: 'text-white',
      subColor: 'text-rose-50/90',
    },
    {
      id: 'cake',
      img: 'https://img.icons8.com/3d-fluency/94/birthday-cake.png',
      label: 'Cakes & Flowers',
      sub: 'Special surprises',
      cardStyle: 'from-[#F199BD] via-[#E579A6] to-[#D45D8E] border-pink-200/50 shadow-pink-950/15',
      textColor: 'text-white',
      subColor: 'text-pink-50/90',
    },
    {
      id: 'cargo',
      img: 'https://img.icons8.com/3d-fluency/94/package.png',
      fallbackImg: 'https://cdn-icons-png.flaticon.com/512/679/679720.png',
      label: 'Cargo',
      sub: 'Boxes & parcels',
      cardStyle: 'from-[#F3F4F6] via-[#E5E7EB] to-[#D6D9DF] border-white shadow-slate-900/10',
      textColor: 'text-gray-900',
      subColor: 'text-gray-600',
    },
    {
      id: 'pasuyo',
      img: 'https://img.icons8.com/3d-fluency/94/rocket.png',
      label: 'Pasuyo',
      sub: 'Custom errands',
      cardStyle: 'from-[#5CAEE8] via-[#4196D6] to-[#2C7EC0] border-sky-200/40 shadow-sky-950/15',
      textColor: 'text-white',
      subColor: 'text-sky-50/90',
    },
  ]

  const photoHelperText =
    formData.type === 'medicine'
      ? 'Attach reseta (prescription) or medicine photo for the rider'
      : formData.type === 'pasuyo'
      ? 'Attach list, screenshot, or item photo for your pasuyo'
      : formData.type === 'cargo'
      ? 'Attach photo of the box/parcel or item details'
      : 'Attach screenshot, menu/item photo, or details for rider'

  return (
    <main className="min-h-screen bg-[#F5F7F2] pb-32 font-sans relative selection:bg-[#00A83E] selection:text-white">

      {/* Toast Notification */}
      {showToast && (
        <div className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-sm px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 font-bold text-sm text-white backdrop-blur-md transition-all ${showToast.type === 'success' ? 'bg-[#009636]/95' : 'bg-red-600/95'}`}>
          {showToast.type === 'success' ? <CheckCircle2 size={20} className="shrink-0" /> : '⚠️'}
          <span>{showToast.msg}</span>
        </div>
      )}

      {/* PREMIUM LAYERED HERO HEADER */}
      <div className="relative bg-gradient-to-br from-[#00B844] via-[#009938] to-[#00752B] rounded-b-[36px] pt-7 pb-7 px-5 shadow-[0_12px_30px_-10px_rgba(0,168,62,0.45)] overflow-hidden">
        <div className="absolute -top-12 -right-12 w-44 h-44 bg-white/15 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute bottom-0 left-6 w-32 h-32 bg-emerald-300/15 rounded-full blur-xl pointer-events-none" />

        <div className="max-w-md sm:max-w-2xl mx-auto relative z-10">
          <div className="flex justify-between items-center mb-4 text-white">
            <div className="flex flex-col items-start">
              <span className="text-[10px] text-emerald-100/90 uppercase font-bold tracking-widest mb-1">
                Deliver to
              </span>
              <button
                onClick={() => setShowCoverageBanner(!showCoverageBanner)}
                className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 px-3 py-1.5 rounded-full font-bold text-xs text-white transition-all active:scale-95"
              >
                <MapPin size={13} className="text-amber-300" />
                <span>Masbate City & Nearby</span>
                <ChevronRight size={13} className={`transition-transform duration-200 ${showCoverageBanner ? '-rotate-90' : 'rotate-90'}`} />
              </button>
            </div>

            {/* LARGER, CLEARER MOBILE LOGO BADGE */}
            <div className="relative shrink-0">
              <div className="w-14 h-14 bg-white rounded-2xl p-0.5 shadow-xl ring-2 ring-white/40 overflow-hidden flex items-center justify-center">
                <img
                  src="/logo.png"
                  alt="GMOVES"
                  className="w-full h-full object-contain scale-110"
                />
              </div>
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-amber-400 border-2 border-[#008C33] rounded-full shadow-sm" />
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
            <button
              type="submit"
              onClick={() => {
                if (!searchQuery.trim()) {
                  setFormData({ ...formData, type: 'pasuyo' })
                  setShowForm(true)
                }
              }}
              className="bg-[#008F35] text-white text-xs font-extrabold px-4 py-2 rounded-xl hover:bg-[#00782C] shadow-sm transition-colors shrink-0"
            >
              Book
            </button>
          </form>
        </div>
      </div>

      {/* MAIN CONTENT CONTAINER */}
      <div className="max-w-md sm:max-w-2xl mx-auto px-5 mt-5">
        <div className="mb-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#00A83E] flex items-center gap-1">
            <Sparkles size={12} /> On-Demand Delivery
          </p>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">
            Ipa-GMOVES mo na!
          </h1>
        </div>

        {/* GLOSSY 3D SERVICE GRID */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 mb-6">
          {deliveryTypes.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setFormData({ ...formData, type: t.id })
                setShowForm(true)
              }}
              className={`group relative overflow-hidden bg-gradient-to-b ${t.cardStyle} border p-4 rounded-[24px] shadow-lg hover:shadow-xl flex flex-col items-center text-center transition-all duration-200 hover:-translate-y-1 active:scale-[0.97]`}
            >
              <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent pointer-events-none" />

              <div className="relative z-10 w-16 h-16 mb-2 flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
                <img
                  src={t.img}
                  alt={t.label}
                  onError={(e) => {
                    const target = e.currentTarget
                    if (t.fallbackImg && target.src !== t.fallbackImg) {
                      target.src = t.fallbackImg
                    }
                  }}
                  className="w-14 h-14 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.22)]"
                />
              </div>
              <span className={`relative z-10 font-extrabold ${t.textColor} text-sm leading-tight drop-shadow-xs`}>
                {t.label}
              </span>
              <span className={`relative z-10 text-[10px] font-semibold ${t.subColor} mt-0.5`}>
                {t.sub}
              </span>
            </button>
          ))}
        </div>

        {/* RECENT ORDERS CARD */}
        {recentOrders.length > 0 && (
          <div className="mb-6 bg-white/95 backdrop-blur-md rounded-3xl p-4 shadow-[0_6px_22px_rgba(0,0,0,0.05)] border border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5 text-gray-800 text-xs font-extrabold tracking-tight">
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
                  className="shrink-0 flex items-center gap-1.5 bg-[#009938] text-white font-extrabold text-xs px-3.5 py-1.5 rounded-full shadow-sm hover:bg-[#007D2E] transition-all"
                >
                  {code}
                  <ChevronRight size={13} className="text-emerald-200" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* FLOATING GLASSMORPHIC DOCK + CENTER ACTION BUTTON */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-md">
        <div className="relative bg-white/90 backdrop-blur-xl border border-white shadow-[0_12px_35px_rgba(0,0,0,0.14)] rounded-[30px] px-3 py-2 flex items-center justify-between">
          
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex-1 flex flex-col items-center justify-center py-1 text-[#009938]"
          >
            <HomeIcon size={21} strokeWidth={2.4} />
            <span className="text-[10px] font-extrabold mt-1">Home</span>
          </button>

          <Link
            href="/track"
            className="flex-1 flex flex-col items-center justify-center py-1 text-gray-500 hover:text-gray-800 transition-colors"
          >
            <ShoppingBag size={21} strokeWidth={2} />
            <span className="text-[10px] font-bold mt-1">Track</span>
          </Link>

          {/* CENTER FLOATING BOOKING TRIGGER */}
          <div className="flex-1 flex justify-center">
            <button
              onClick={() => setShowForm(true)}
              aria-label="Quick Book"
              className="-mt-9 w-15 h-15 rounded-full bg-gradient-to-b from-[#1AC95B] via-[#009E3B] to-[#00752B] text-white shadow-[0_10px_24px_rgba(0,168,62,0.5)] ring-4 ring-[#F5F7F2] flex items-center justify-center hover:scale-105 active:scale-95 transition-all"
            >
              <Plus size={28} strokeWidth={3} />
            </button>
          </div>

          <button
            onClick={() => {
              setFormData({ ...formData, type: 'pasuyo' })
              setShowForm(true)
            }}
            className="flex-1 flex flex-col items-center justify-center py-1 text-gray-500 hover:text-gray-800 transition-colors"
          >
            <Sparkles size={21} strokeWidth={2} />
            <span className="text-[10px] font-bold mt-1">Pasuyo</span>
          </button>

          <a
            href="https://m.me/102305574880806"
            target="_blank"
            rel="noreferrer"
            className="flex-1 flex flex-col items-center justify-center py-1 text-gray-500 hover:text-gray-800 transition-colors"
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
                  placeholder="Order items, questions, or errand details for the rider (e.g. 2pc Chickenjoy, check if large size is available)"
                  className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-11 pr-4 py-3.5 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all resize-none text-sm leading-relaxed"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                />
              </div>

              {/* PHOTO / SCREENSHOT / RESETTA ATTACHMENT FOR RIDER */}
              <div className="bg-emerald-50/60 border border-emerald-200/70 rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-950">
                    <Camera size={15} className="text-[#009938]" />
                    <span>Photo / Screenshot for Rider</span>
                  </div>
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                    Optional
                  </span>
                </div>

                <p className="text-[11px] text-gray-600 leading-snug">
                  {photoHelperText}
                </p>

                {!riderPhotoPreview ? (
                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <label className="flex items-center justify-center gap-1.5 bg-white hover:bg-emerald-50 text-gray-800 border border-emerald-200 rounded-xl py-2.5 px-3 text-xs font-bold cursor-pointer transition-colors shadow-2xs">
                      <Camera size={15} className="text-[#009938]" />
                      <span>Take Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={(e) => setRiderPhoto(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>

                    <label className="flex items-center justify-center gap-1.5 bg-white hover:bg-emerald-50 text-gray-800 border border-emerald-200 rounded-xl py-2.5 px-3 text-xs font-bold cursor-pointer transition-colors shadow-2xs">
                      <ImageIcon size={15} className="text-sky-600" />
                      <span>Gallery / Screenshot</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setRiderPhoto(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 bg-white p-2.5 rounded-xl border border-emerald-200">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={riderPhotoPreview}
                        alt="Attached reference"
                        className="w-12 h-12 rounded-lg object-cover border border-gray-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900 truncate">
                          {riderPhoto?.name || 'Attached photo'}
                        </p>
                        <p className="text-[10px] text-emerald-700 font-semibold">
                          Ready to send to rider
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRiderPhoto(null)}
                      aria-label="Remove photo"
                      className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors shrink-0"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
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