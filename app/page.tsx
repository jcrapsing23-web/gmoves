'use client'

import { useState, useEffect, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { STORE_MENUS, detectStoreMenu, type StoreMenu, type MenuItem } from '@/lib/menus'
import {
  User, Phone, MapPin, Store, CreditCard, FileText,
  CheckCircle2, History, Search, ChevronRight,
  MessageCircle, Home as HomeIcon, ShoppingBag, Plus, Sparkles, X, Camera, Image as ImageIcon, Trash2,
  UtensilsCrossed, ExternalLink, Building2, Compass, Tag, ChevronDown, ChevronUp, Copy, Check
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

const QUICK_PICKUPS = ['LCC', 'Mercury / Pharmacy', 'Public Market']
const FOODHUB_MENU_URL = 'https://www.facebook.com/share/1E7sAnAtMh/?mibextid=wwXIfr'
const GMOVES_PHONE = '09061436748'
const GMOVES_PHONE_DISPLAY = '0906 143 6748'

export default function Home() {
  const [formData, setFormData] = useState({
    customer_name: '', customer_phone: '', type: 'food',
    pickup_address: '', dropoff_address: '', area: 'city',
    payment_method: 'cash', notes: '',
  })
  const [foodItems, setFoodItems] = useState('')
  const [needMenuCheck, setNeedMenuCheck] = useState(false)
  const [selectedStoreKey, setSelectedStoreKey] = useState<StoreMenu['key']>('jollibee')
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [showMenuPicker, setShowMenuPicker] = useState(true)
  const [file, setFile] = useState<File | null>(null)
  const [riderPhoto, setRiderPhoto] = useState<File | null>(null)
  const [riderPhotoPreview, setRiderPhotoPreview] = useState<string | null>(null)

  const [loading, setLoading] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [showToast, setShowToast] = useState<{ type: 'success' | 'error', msg: string } | null>(null)
  const [recentOrders, setRecentOrders] = useState<string[]>([])
  const [copiedPhone, setCopiedPhone] = useState(false)

  const [showForm, setShowForm] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showCoverageBanner, setShowCoverageBanner] = useState(false)

  const handleCopyGmovesNumber = async () => {
    try {
      await navigator.clipboard.writeText(GMOVES_PHONE)
      setCopiedPhone(true)
      setShowToast({ type: 'success', msg: `Copied GMOVES number: ${GMOVES_PHONE}` })
      setTimeout(() => setCopiedPhone(false), 2500)
      setTimeout(() => setShowToast(null), 3000)
    } catch {
      setShowToast({ type: 'error', msg: `Number: ${GMOVES_PHONE}` })
      setTimeout(() => setShowToast(null), 3000)
    }
  }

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

  useEffect(() => {
    const matched = detectStoreMenu(formData.pickup_address)
    if (matched) {
      setSelectedStoreKey(matched.key)
      setSelectedCategory('All')
      setShowMenuPicker(true)
    }
  }, [formData.pickup_address])

  const activeStoreMenu = useMemo(
    () => STORE_MENUS.find((m) => m.key === selectedStoreKey) || STORE_MENUS[0],
    [selectedStoreKey]
  )

  const categories = useMemo(() => {
    const unique = Array.from(new Set(activeStoreMenu.items.map((i) => i.category)))
    return ['All', ...unique]
  }, [activeStoreMenu])

  const visibleMenuItems = useMemo(() => {
    if (selectedCategory === 'All') return activeStoreMenu.items
    return activeStoreMenu.items.filter((i) => i.category === selectedCategory)
  }, [activeStoreMenu, selectedCategory])

  const handleAddMenuItem = (item: MenuItem) => {
    const lineLabel = `${item.name} (${item.priceLabel})`
    setFoodItems((prev) => {
      const trimmed = prev.trim()
      if (!trimmed) return `1x ${lineLabel}`

      const lines = trimmed.split('\n')
      const matchIndex = lines.findIndex((line) => line.includes(lineLabel))
      if (matchIndex !== -1) {
        const qtyMatch = lines[matchIndex].match(/^(\d+)x\s+/)
        const nextQty = qtyMatch ? Number(qtyMatch[1]) + 1 : 2
        lines[matchIndex] = `${nextQty}x ${lineLabel}`
        return lines.join('\n')
      }

      return `${trimmed}\n1x ${lineLabel}`
    })
  }

  const uploadToProofsBucket = async (selectedFile: File, prefix: string) => {
    const rawExt = selectedFile.name.split('.').pop() || 'jpg'
    const cleanExt = rawExt.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'jpg'
    const fileName = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${cleanExt}`

    const { error } = await supabase.storage
      .from('proofs')
      .upload(fileName, selectedFile, {
        contentType: selectedFile.type || 'image/jpeg',
        upsert: false,
      })

    if (error) {
      throw new Error(`Upload failed (${prefix}): ${error.message}`)
    }

    const { data: { publicUrl } } = supabase.storage.from('proofs').getPublicUrl(fileName)
    return publicUrl
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    setFormError(null)

    try {
      let proofUrl = null
      if (file) {
        proofUrl = await uploadToProofsBucket(file, 'gcash')
      }

      let orderPhotoUrl = null
      if (riderPhoto) {
        orderPhotoUrl = await uploadToProofsBucket(riderPhoto, 'order_ref')
      }

      const noteSegments: string[] = []
      if (formData.type === 'food') {
        if (needMenuCheck) {
          noteSegments.push('[Need Menu / Price Check First]')
        }
        if (foodItems.trim()) {
          noteSegments.push(`Food Order:\n${foodItems.trim()}`)
        }
      }
      if (formData.notes.trim()) {
        noteSegments.push(
          formData.type === 'food' && (foodItems.trim() || needMenuCheck)
            ? `Instructions: ${formData.notes.trim()}`
            : formData.notes.trim()
        )
      }

      const combinedNotes = noteSegments.join('\n\n')

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          notes: combinedNotes,
          proof_url: proofUrl,
          order_proof_url: orderPhotoUrl,
        }),
      })

      const data = await res.json()
      if (res.ok && data.order) {
        setShowToast({ type: 'success', msg: `Booked! Tracking Code: ${data.order.code}` })

        const newCode = data.order.code
        const updatedRecent = [newCode, ...recentOrders.filter(c => c !== newCode)].slice(0, 5)
        setRecentOrders(updatedRecent)
        localStorage.setItem('gmoves_recent_orders', JSON.stringify(updatedRecent))

        setFormData({
          customer_name: '', customer_phone: '', type: 'food',
          pickup_address: '', dropoff_address: '', area: 'city', payment_method: 'cash', notes: '',
        })
        setFoodItems('')
        setNeedMenuCheck(false)
        setFile(null)
        setRiderPhoto(null)
        setRiderPhotoPreview(null)
        setShowForm(false)
      } else {
        const errMsg = data?.error || 'Failed to submit order. Please try again.'
        setFormError(errMsg)
        setShowToast({ type: 'error', msg: errMsg })
      }
    } catch (err: any) {
      const errMsg = err?.message || 'Something went wrong while booking.'
      setFormError(errMsg)
      setShowToast({ type: 'error', msg: errMsg })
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
      cardStyle:
        'from-[#F5B444] via-[#E49224] to-[#C97312] border-t-white/60 border-x-amber-200/40 border-b-4 border-b-[#9B5407] shadow-[0_12px_22px_-6px_rgba(180,95,10,0.45),inset_0_2px_3px_rgba(255,255,255,0.65)]',
      textColor: 'text-white',
      subColor: 'text-amber-50/95',
    },
    {
      id: 'grocery',
      img: 'https://img.icons8.com/3d-fluency/94/shopping-basket.png',
      label: 'Groceries',
      sub: 'Market & supermarket',
      cardStyle:
        'from-[#28C766] via-[#139E4B] to-[#0A7735] border-t-white/60 border-x-emerald-200/40 border-b-4 border-b-[#065324] shadow-[0_12px_22px_-6px_rgba(11,115,53,0.45),inset_0_2px_3px_rgba(255,255,255,0.6)]',
      textColor: 'text-white',
      subColor: 'text-emerald-50/95',
    },
    {
      id: 'medicine',
      img: 'https://img.icons8.com/3d-fluency/94/pill.png',
      label: 'Pharmacy',
      sub: 'Meds & essentials',
      cardStyle:
        'from-[#EE8890] via-[#D4626C] to-[#B4434D] border-t-white/60 border-x-rose-200/40 border-b-4 border-b-[#872B33] shadow-[0_12px_22px_-6px_rgba(180,67,77,0.42),inset_0_2px_3px_rgba(255,255,255,0.6)]',
      textColor: 'text-white',
      subColor: 'text-rose-50/95',
    },
    {
      id: 'cake',
      img: 'https://img.icons8.com/3d-fluency/94/birthday-cake.png',
      label: 'Cakes & Flowers',
      sub: 'Special surprises',
      cardStyle:
        'from-[#FFAAD0] via-[#EC7CA9] to-[#CE5486] border-t-white/70 border-x-pink-200/50 border-b-4 border-b-[#9E3560] shadow-[0_12px_22px_-6px_rgba(206,84,134,0.42),inset_0_2px_3px_rgba(255,255,255,0.7)]',
      textColor: 'text-white',
      subColor: 'text-pink-50/95',
    },
    {
      id: 'cargo',
      img: 'https://img.icons8.com/3d-fluency/94/package.png',
      fallbackImg: 'https://cdn-icons-png.flaticon.com/512/679/679720.png',
      label: 'Cargo',
      sub: 'Boxes & parcels',
      cardStyle:
        'from-[#FFFFFF] via-[#ECEFF3] to-[#D4D9E2] border-t-white border-x-white/80 border-b-4 border-b-[#B0B7C3] shadow-[0_12px_22px_-6px_rgba(100,116,139,0.32),inset_0_2px_3px_rgba(255,255,255,0.95)]',
      textColor: 'text-gray-900',
      subColor: 'text-gray-600',
    },
    {
      id: 'pasuyo',
      img: 'https://img.icons8.com/3d-fluency/94/rocket.png',
      label: 'Pasuyo',
      sub: 'Custom errands',
      cardStyle:
        'from-[#6CC0FA] via-[#439CE0] to-[#277BC0] border-t-white/65 border-x-sky-200/40 border-b-4 border-b-[#19568A] shadow-[0_12px_22px_-6px_rgba(39,123,192,0.45),inset_0_2px_3px_rgba(255,255,255,0.65)]',
      textColor: 'text-white',
      subColor: 'text-sky-50/95',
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

      {/* Toast Notification (z-[100] so it always appears above modals) */}
      {showToast && (
        <div className={`fixed top-5 left-1/2 -translate-x-1/2 z-[100] w-[90%] max-w-sm px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 font-bold text-sm text-white backdrop-blur-md transition-all ${showToast.type === 'success' ? 'bg-[#009636]/95' : 'bg-red-600/95'}`}>
          {showToast.type === 'success' ? <CheckCircle2 size={20} className="shrink-0" /> : '⚠️'}
          <span>{showToast.msg}</span>
        </div>
      )}

      {/* PREMIUM LAYERED HERO HEADER */}
      <div className="relative bg-gradient-to-br from-[#00B844] via-[#009938] to-[#00752B] rounded-b-[36px] pt-7 pb-7 px-5 shadow-[0_12px_28px_-12px_rgba(0,168,62,0.35)] overflow-hidden">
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
                className="flex items-center gap-1.5 bg-white/25 hover:bg-white/30 backdrop-blur-md border-t border-white/75 border-b-2 border-b-white/35 px-3.5 py-1.5 rounded-full font-bold text-xs text-white shadow-[0_4px_12px_rgba(255,255,255,0.18),inset_0_1px_2px_rgba(255,255,255,0.75)] transition-all active:translate-y-[1px]"
              >
                <MapPin size={13} className="text-amber-200" />
                <span>Masbate City & Nearby</span>
                <ChevronRight size={13} className={`transition-transform duration-200 ${showCoverageBanner ? '-rotate-90' : 'rotate-90'}`} />
              </button>
            </div>

            <div className="relative shrink-0">
              <div className="w-14 h-14 bg-gradient-to-b from-white via-[#F9FBF9] to-[#EAF3EC] rounded-2xl p-0.5 border-t-2 border-white border-b-3 border-b-white/70 shadow-[0_8px_18px_rgba(255,255,255,0.28),inset_0_2px_4px_rgba(255,255,255,0.95)] overflow-hidden flex items-center justify-center">
                <img
                  src="/logo.png"
                  alt="GMOVES"
                  className="w-full h-full object-contain scale-110"
                />
              </div>
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-gradient-to-b from-white via-amber-200 to-amber-400 border-2 border-white rounded-full shadow-xs" />
            </div>
          </div>

          {showCoverageBanner && (
            <div className="mb-4 bg-white/15 backdrop-blur-md border border-white/30 text-white text-xs px-4 py-2.5 rounded-2xl flex items-center justify-between">
              <span>Fast local rider dispatch across Masbate City & nearby municipalities.</span>
              <button onClick={() => setShowCoverageBanner(false)} className="ml-2 text-white/80 hover:text-white">
                <X size={14} />
              </button>
            </div>
          )}

          {/* ELEVATED SEARCH BAR + LIGHT GLOSSY BOOK BUTTON */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (searchQuery.trim() !== '') {
                setFormData({ ...formData, pickup_address: searchQuery, type: 'pasuyo' })
                setFormError(null)
                setShowForm(true)
              }
            }}
            className="bg-white/98 backdrop-blur-md rounded-2xl p-1.5 pl-4 flex items-center gap-2.5 shadow-[0_8px_22px_rgba(255,255,255,0.22),inset_0_1px_2px_rgba(255,255,255,1)] border border-white"
          >
            <Search size={18} className="text-[#00A83E] shrink-0" />
            <input
              type="text"
              placeholder="Search store (e.g., Jollibee, Mang Inasal, McDo)..."
              className="flex-1 bg-transparent outline-none text-gray-800 placeholder:text-gray-400 text-sm font-medium py-2"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button
              type="submit"
              onClick={() => {
                if (!searchQuery.trim()) {
                  setFormData({ ...formData, type: 'pasuyo' })
                  setFormError(null)
                  setShowForm(true)
                }
              }}
              className="relative overflow-hidden bg-gradient-to-b from-[#45DF7D] via-[#13B04B] to-[#088E38] text-white text-xs font-extrabold px-4 py-2.5 rounded-xl border-t-2 border-white/90 border-b-2 border-b-[#6EE79A] shadow-[0_6px_14px_rgba(36,196,94,0.38),inset_0_2px_3px_rgba(255,255,255,0.85)] hover:brightness-105 active:translate-y-[1px] transition-all shrink-0"
            >
              <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/55 to-transparent pointer-events-none" />
              <span className="relative z-10 drop-shadow-[0_1px_1px_rgba(0,0,0,0.16)]">Book</span>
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

        {/* 3D GLOSSY SERVICE GRID */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 mb-5">
          {deliveryTypes.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setFormData({ ...formData, type: t.id })
                setFormError(null)
                setShowForm(true)
              }}
              className={`group relative overflow-hidden bg-gradient-to-b ${t.cardStyle} border p-4 rounded-[26px] flex flex-col items-center text-center transition-all duration-150 hover:-translate-y-0.5 active:translate-y-[3px] active:border-b-0 cursor-pointer`}
            >
              <div className="absolute -inset-x-4 -top-6 h-16 rounded-b-[100%] bg-gradient-to-b from-white/45 via-white/15 to-transparent pointer-events-none" />

              <div className="relative z-10 w-16 h-16 mb-2 flex items-center justify-center group-hover:scale-105 transition-transform duration-150">
                <img
                  src={t.img}
                  alt={t.label}
                  onError={(e) => {
                    const target = e.currentTarget
                    if (t.fallbackImg && target.src !== t.fallbackImg) {
                      target.src = t.fallbackImg
                    }
                  }}
                  className="w-14 h-14 object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,0.28)]"
                />
              </div>
              <span className={`relative z-10 font-extrabold ${t.textColor} text-sm leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.25)]`}>
                {t.label}
              </span>
              <span className={`relative z-10 text-[10px] font-semibold ${t.subColor} mt-0.5`}>
                {t.sub}
              </span>
            </button>
          ))}
        </div>

        {/* GMOVES OFFICIAL NUMBER & GCASH BAR */}
        <div className="mb-5 bg-white/95 backdrop-blur-md rounded-3xl p-3.5 shadow-[0_8px_24px_rgba(0,0,0,0.05),inset_0_1px_2px_rgba(255,255,255,0.9)] border border-emerald-100 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#009938] shrink-0">
              <Phone size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                GMOVES Hotline / GCash
              </p>
              <p className="text-sm font-black text-gray-900 tracking-tight select-all">
                {GMOVES_PHONE_DISPLAY}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleCopyGmovesNumber}
              className="inline-flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 text-[#008F35] border border-emerald-200 text-xs font-extrabold px-3 py-2 rounded-xl transition-colors cursor-pointer"
            >
              {copiedPhone ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedPhone ? 'Copied' : 'Copy'}</span>
            </button>
            <a
              href={`tel:${GMOVES_PHONE}`}
              className="inline-flex items-center gap-1 bg-[#009938] hover:bg-[#008230] text-white text-xs font-extrabold px-3 py-2 rounded-xl shadow-xs transition-colors"
            >
              <Phone size={13} />
              <span>Call</span>
            </a>
          </div>
        </div>

        {/* RECENT ORDERS CARD */}
        {recentOrders.length > 0 && (
          <div className="mb-6 bg-white/95 backdrop-blur-md rounded-3xl p-4 shadow-[0_8px_24px_rgba(0,0,0,0.06),inset_0_1px_2px_rgba(255,255,255,0.9)] border border-white">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5 text-gray-800 text-xs font-extrabold tracking-tight">
                <History size={14} className="text-[#00A83E]" /> Recent Bookings
              </div>
              <Link href="/track" className="text-[11px] font-bold text-[#00A83E] hover:underline">
                View all
              </Link>
            </div>
            <div className="flex gap-2.5 overflow-x-auto pb-1.5 scrollbar-hide">
              {recentOrders.map((code) => (
                <Link
                  href={`/track?code=${code}`}
                  key={code}
                  className="relative overflow-hidden shrink-0 flex items-center gap-1.5 bg-gradient-to-b from-[#3AD872] via-[#10A846] to-[#078534] text-white font-extrabold text-xs px-4 py-2 rounded-full border-t-2 border-white/85 border-b-2 border-b-[#86EFAC] shadow-[0_6px_14px_rgba(16,168,70,0.28),inset_0_2px_3px_rgba(255,255,255,0.8)] hover:brightness-105 active:translate-y-[1px] transition-all"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-white shadow-2xs" />
                  {code}
                  <ChevronRight size={13} className="text-white/90" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3D GLOSSY FLOATING DOCK + LIGHT GLOSSY CENTER CIRCLE */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-md">
        <div className="relative bg-gradient-to-b from-white via-[#FAFDFB] to-[#EEF6F0] backdrop-blur-xl border-t-2 border-white border-b-2 border-b-white/90 shadow-[0_12px_28px_rgba(16,168,70,0.16),inset_0_2px_4px_rgba(255,255,255,1)] rounded-[32px] px-2.5 py-2 flex items-center justify-between">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex-1 flex flex-col items-center justify-center py-1 text-[#009938] active:translate-y-[1px] transition-transform"
          >
            <HomeIcon size={20} strokeWidth={2.5} />
            <span className="text-[10px] font-extrabold mt-1">Home</span>
          </button>

          <Link
            href="/track"
            className="flex-1 flex flex-col items-center justify-center py-1 text-gray-500 hover:text-gray-800 active:translate-y-[1px] transition-all"
          >
            <ShoppingBag size={20} strokeWidth={2.1} />
            <span className="text-[10px] font-bold mt-1">Track</span>
          </Link>

          {/* LIGHT GLOSSY CENTER FLOATING BOOKING CIRCLE */}
          <div className="flex-1 flex justify-center">
            <button
              onClick={() => {
                setFormError(null)
                setShowForm(true)
              }}
              aria-label="Quick Book"
              className="relative overflow-hidden -mt-10 w-15 h-15 rounded-full bg-gradient-to-b from-[#5CE68E] via-[#1EC258] to-[#0D9A40] text-white border-t-2 border-white border-b-2 border-b-[#A7F3D0] ring-4 ring-white shadow-[0_10px_22px_rgba(30,194,88,0.36),0_0_0_1px_rgba(255,255,255,0.85),inset_0_3px_6px_rgba(255,255,255,0.92)] flex items-center justify-center hover:brightness-105 active:translate-y-[1px] transition-all cursor-pointer"
            >
              <div className="absolute inset-x-1 top-0.5 h-1/2 rounded-t-full bg-gradient-to-b from-white/75 via-white/25 to-transparent pointer-events-none" />
              <Plus size={28} strokeWidth={3} className="relative z-10 drop-shadow-[0_1px_2px_rgba(0,0,0,0.18)]" />
            </button>
          </div>

          <a
            href={`tel:${GMOVES_PHONE}`}
            aria-label={`Call GMOVES ${GMOVES_PHONE}`}
            className="flex-1 flex flex-col items-center justify-center py-1 text-gray-500 hover:text-[#009938] active:translate-y-[1px] transition-all"
          >
            <Phone size={20} strokeWidth={2.1} />
            <span className="text-[10px] font-bold mt-1">Call</span>
          </a>

          <a
            href="https://m.me/102305574880806"
            target="_blank"
            rel="noreferrer"
            className="flex-1 flex flex-col items-center justify-center py-1 text-gray-500 hover:text-gray-800 active:translate-y-[1px] transition-all"
          >
            <MessageCircle size={20} strokeWidth={2.1} />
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
                type="button"
                onClick={() => setShowForm(false)}
                className="w-9 h-9 rounded-full bg-gradient-to-b from-white to-gray-100 border border-gray-200 border-b-2 border-b-gray-300 shadow-xs hover:bg-gray-100 flex items-center justify-center text-gray-600 active:translate-y-[1px] transition-all"
              >
                <X size={18} />
              </button>
            </div>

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
                        ? 'bg-gradient-to-b from-[#3AD872] to-[#0E9A40] text-white border-t border-white/85 border-b-2 border-b-[#86EFAC] shadow-[0_4px_10px_rgba(16,168,70,0.28),inset_0_1px_2px_rgba(255,255,255,0.75)]'
                        : 'bg-gradient-to-b from-white to-gray-100 text-gray-600 border border-gray-200 border-b-2 border-b-gray-300 hover:brightness-98'
                    }`}
                  >
                    {t.label}
                  </button>
                )
              })}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 pb-6">
              <div>
                <div className="relative">
                  <Store size={19} className="absolute left-4 top-3.5 text-[#00A83E]" />
                  <input
                    type="text"
                    placeholder="Store / Pickup Location (e.g. Jollibee, Mang Inasal, McDo)"
                    required
                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-11 pr-4 py-3.5 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all text-sm"
                    value={formData.pickup_address}
                    onChange={(e) => setFormData({ ...formData, pickup_address: e.target.value })}
                  />
                </div>
                {formData.type !== 'food' && (
                  <div className="flex gap-1.5 overflow-x-auto pt-2 scrollbar-hide">
                    {QUICK_PICKUPS.map((spot) => (
                      <button
                        key={spot}
                        type="button"
                        onClick={() => setFormData({ ...formData, pickup_address: spot })}
                        className="shrink-0 text-[11px] font-bold bg-gray-100 hover:bg-emerald-50 text-gray-700 hover:text-[#008F35] border border-gray-200/80 px-2.5 py-1 rounded-full transition-colors"
                      >
                        {spot}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* IN-APP MENU PICKER + FOOD ITEMS FIELD */}
              {formData.type === 'food' && (
                <div className="bg-amber-50/75 border border-amber-200/80 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-950">
                      <UtensilsCrossed size={15} className="text-[#D96500]" />
                      <span>Food Order & In-App Menu</span>
                    </div>
                    <a
                      href={FOODHUB_MENU_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#D96500] bg-white hover:bg-amber-100/70 border border-amber-200 px-2.5 py-1 rounded-full shadow-2xs transition-colors"
                    >
                      <span>FB Menu</span>
                      <ExternalLink size={11} />
                    </a>
                  </div>

                  {/* STORE TABS */}
                  <div className="bg-white/90 border border-amber-200/80 rounded-xl p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex gap-1.5 overflow-x-auto scrollbar-hide">
                        {STORE_MENUS.map((store) => {
                          const isSelected = store.key === selectedStoreKey
                          return (
                            <button
                              key={store.key}
                              type="button"
                              onClick={() => {
                                setSelectedStoreKey(store.key)
                                setSelectedCategory('All')
                                setShowMenuPicker(true)
                                setFormData((prev) => ({ ...prev, pickup_address: store.name }))
                              }}
                              className={`shrink-0 text-[11px] font-extrabold px-2.5 py-1 rounded-lg transition-colors ${
                                isSelected
                                  ? 'bg-[#D96500] text-white'
                                  : 'bg-amber-50 text-amber-950 hover:bg-amber-100'
                              }`}
                            >
                              {store.name}
                            </button>
                          )
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowMenuPicker((v) => !v)}
                        className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-amber-900 shrink-0 px-1.5 py-1"
                      >
                        <span>{showMenuPicker ? 'Hide' : 'Menu'}</span>
                        {showMenuPicker ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    </div>

                    {showMenuPicker && (
                      <>
                        <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-hide">
                          {categories.map((cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setSelectedCategory(cat)}
                              className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border transition-colors ${
                                selectedCategory === cat
                                  ? 'bg-amber-900 text-white border-amber-900'
                                  : 'bg-white text-gray-600 border-gray-200 hover:bg-amber-50'
                              }`}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>

                        <div className="max-h-40 overflow-y-auto space-y-1 pr-0.5">
                          {visibleMenuItems.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleAddMenuItem(item)}
                              className="w-full flex items-center justify-between gap-2 text-left bg-gray-50/90 hover:bg-emerald-50 border border-gray-200/70 hover:border-emerald-300 px-2.5 py-1.5 rounded-lg transition-colors"
                            >
                              <span className="text-[11px] font-bold text-gray-800 leading-snug">
                                {item.name}
                              </span>
                              <span className="text-[11px] font-black text-[#008F35] shrink-0">
                                + {item.priceLabel}
                              </span>
                            </button>
                          ))}
                        </div>

                        <p className="text-[10px] text-gray-500 font-medium">
                          Tap an item to add it to your list (tap again to add +1). Prices are reference estimates.
                        </p>
                      </>
                    )}
                  </div>

                  <textarea
                    rows={3}
                    required={!needMenuCheck}
                    placeholder="List your food order & quantities (e.g. 2x Chickenjoy w/ rice, 1x Halo-Halo)"
                    className="w-full bg-white border border-amber-200 rounded-xl px-3.5 py-2.5 text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-[#D96500] transition-all resize-none text-sm leading-relaxed"
                    value={foodItems}
                    onChange={(e) => setFoodItems(e.target.value)}
                  />

                  <button
                    type="button"
                    onClick={() => setNeedMenuCheck(!needMenuCheck)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-extrabold border transition-all ${
                      needMenuCheck
                        ? 'bg-[#D96500] text-white border-[#B85400]'
                        : 'bg-white text-gray-700 border-amber-200 hover:bg-amber-100/50'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Tag size={14} className={needMenuCheck ? 'text-white' : 'text-[#D96500]'} />
                      <span>Need menu / price check before buying</span>
                    </span>
                    <span className="text-[10px] uppercase tracking-wider">
                      {needMenuCheck ? 'Selected' : 'Tap'}
                    </span>
                  </button>
                </div>
              )}

              <div className="relative">
                <FileText size={19} className="absolute left-4 top-3.5 text-gray-400" />
                <textarea
                  rows={formData.type === 'food' ? 2 : 3}
                  required={formData.type !== 'food'}
                  placeholder={
                    formData.type === 'food'
                      ? 'Optional rider instructions (e.g. No ice on drinks, spicy if available, landmark)'
                      : 'Order items, questions, or errand details for the rider (e.g. 2pc Chickenjoy, check if large size is available)'
                  }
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
                    <label className="flex items-center justify-center gap-1.5 bg-gradient-to-b from-white to-gray-50 hover:to-emerald-50 text-gray-800 border border-emerald-200 border-b-2 border-b-emerald-300/80 rounded-xl py-2.5 px-3 text-xs font-bold cursor-pointer shadow-[0_3px_8px_rgba(0,0,0,0.05),inset_0_1px_1px_rgba(255,255,255,0.9)] active:translate-y-[1px] transition-all">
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

                    <label className="flex items-center justify-center gap-1.5 bg-gradient-to-b from-white to-gray-50 hover:to-sky-50 text-gray-800 border border-emerald-200 border-b-2 border-b-emerald-300/80 rounded-xl py-2.5 px-3 text-xs font-bold cursor-pointer shadow-[0_3px_8px_rgba(0,0,0,0.05),inset_0_1px_1px_rgba(255,255,255,0.9)] active:translate-y-[1px] transition-all">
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

              <div className="space-y-2">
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

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, area: 'city' })}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold border transition-all inline-flex items-center justify-center gap-1.5 ${
                      formData.area === 'city'
                        ? 'bg-emerald-50 text-[#008F35] border-emerald-300 shadow-2xs'
                        : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    <Building2 size={14} />
                    <span>Masbate City</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, area: 'nearby' })}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold border transition-all inline-flex items-center justify-center gap-1.5 ${
                      formData.area === 'nearby'
                        ? 'bg-orange-50 text-[#D96500] border-orange-300 shadow-2xs'
                        : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    <Compass size={14} />
                    <span>Nearby Area</span>
                  </button>
                </div>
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
                  <option value="cash">Cash on Delivery</option>
                  <option value="gcash">GCash</option>
                </select>
                <div className="absolute right-4 top-3.5 pointer-events-none text-gray-400">
                  <ChevronRight size={19} className="rotate-90" />
                </div>
              </div>

              {formData.payment_method === 'gcash' && (
                <div className="bg-blue-50/80 p-4 rounded-2xl border border-blue-200/80 space-y-3">
                  <div className="flex items-center justify-between gap-2 bg-white p-3 rounded-xl border border-blue-200">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
                        Send GCash Payment To
                      </p>
                      <p className="text-base font-black text-gray-900 tracking-wide select-all">
                        {GMOVES_PHONE}
                      </p>
                      <p className="text-[10px] text-gray-500 font-medium">
                        GMOVES Official GCash Number
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyGmovesNumber}
                      className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold px-3 py-2 rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
                    >
                      {copiedPhone ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copiedPhone ? 'Copied!' : 'Copy Number'}</span>
                    </button>
                  </div>

                  <div>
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
                </div>
              )}

              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-bold px-3.5 py-2.5 rounded-xl">
                  ⚠️ {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="relative overflow-hidden w-full bg-gradient-to-b from-[#3AD872] via-[#10A846] to-[#078534] text-white py-4 rounded-2xl border-t-2 border-white/90 border-b-2 border-b-[#86EFAC] shadow-[0_10px_22px_rgba(16,168,70,0.35),inset_0_2px_4px_rgba(255,255,255,0.85)] hover:brightness-105 active:translate-y-[1px] font-extrabold text-base transition-all mt-2 disabled:opacity-60 cursor-pointer"
              >
                <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/45 to-transparent pointer-events-none" />
                <span className="relative z-10 drop-shadow-[0_1px_1px_rgba(0,0,0,0.16)]">
                  {loading ? 'Submitting Order...' : 'Confirm & Book Rider'}
                </span>
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}