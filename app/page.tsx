'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { User, Phone, MapPin, Package, Utensils, ShoppingBag, CreditCard, FileText, CheckCircle2, History, Search, ChevronRight } from 'lucide-react'
import Link from 'next/link'

export default function Home() {
  const [formData, setFormData] = useState({
    customer_name: '', customer_phone: '', type: 'food',
    pickup_address: '', dropoff_address: '', area: 'city',
    payment_method: 'cash', notes: '',
  })
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [showToast, setShowToast] = useState<{type: 'success' | 'error', msg: string} | null>(null)
  const [recentOrders, setRecentOrders] = useState<string[]>([])

  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'manifest';
    link.href = '/manifest-customer.json';
    document.head.appendChild(link);

    const saved = localStorage.getItem('gmoves_recent_orders')
    if (saved) {
      setRecentOrders(JSON.parse(saved))
    }

    return () => { document.head.removeChild(link); };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    
    try {
      let proofUrl = null
      if (file) {
        const fileExt = file.name.split('.').pop()
        const fileName = `${Date.now()}.${fileExt}`
        const { data, error } = await supabase.storage.from('proofs').upload(fileName, file)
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
        setShowToast({ type: 'success', msg: `Success! Tracking Code: ${data.order.code}` })
        
        const newCode = data.order.code
        const updatedRecent = [newCode, ...recentOrders.filter(c => c !== newCode)].slice(0, 5)
        setRecentOrders(updatedRecent)
        localStorage.setItem('gmoves_recent_orders', JSON.stringify(updatedRecent))

        setFormData({
          customer_name: '', customer_phone: '', type: 'food',
          pickup_address: '', dropoff_address: '', area: 'city', payment_method: 'cash', notes: '',
        })
        setFile(null)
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

  const deliveryTypes = [
    { id: 'food', icon: Utensils, label: 'Food', color: 'bg-orange-100 text-orange-600' },
    { id: 'parcel', icon: Package, label: 'Parcel', color: 'bg-blue-100 text-blue-600' },
    { id: 'grocery', icon: ShoppingBag, label: 'Groceries', color: 'bg-green-100 text-green-600' },
  ]

  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-24 font-sans relative">
      
      {/* Toast Notification */}
      {showToast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 font-bold text-white transition-all animate-bounce ${showToast.type === 'success' ? 'bg-[#00A83E]' : 'bg-red-500'}`}>
          {showToast.type === 'success' ? <CheckCircle2 size={24} /> : '⚠️'}
          {showToast.msg}
        </div>
      )}

      {/* Modern Header */}
      <div className="bg-gradient-to-br from-[#00A83E] to-[#007A2C] rounded-b-[40px] pt-12 pb-24 px-6 relative overflow-hidden shadow-2xl shadow-green-900/20">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-yellow-400 opacity-20 rounded-full blur-2xl -ml-10 -mb-10 pointer-events-none"></div>
        
        <div className="relative z-10 flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="bg-white p-2 rounded-2xl shadow-sm">
              <img src="/logo.png" alt="Gmoves" className="w-10 h-10 object-contain" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-white tracking-tight">Gmoves</h1>
              <p className="text-green-100 text-sm font-medium">Deliver anything, anywhere.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-md mx-auto px-5 -mt-16 relative z-20">
        
        {/* Recent Orders Pill */}
        {recentOrders.length > 0 && (
          <div className="mb-6 bg-white/80 backdrop-blur-md rounded-2xl p-4 shadow-lg shadow-gray-200/50 border border-white flex flex-col gap-3">
            <div className="flex items-center gap-2 text-gray-500 text-xs font-bold uppercase tracking-wider">
              <History size={14} /> Recent Orders
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {recentOrders.map(code => (
                <Link href={`/track?code=${code}`} key={code} className="shrink-0 flex items-center gap-1 bg-gray-50 border border-gray-100 text-gray-700 font-bold text-sm px-4 py-2 rounded-xl hover:bg-green-50 hover:text-[#00A83E] hover:border-green-200 transition-all">
                  {code} <ChevronRight size={14} />
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white rounded-[32px] shadow-xl shadow-gray-200/50 p-6 sm:p-8 border border-white">
          <h2 className="text-xl font-extrabold text-gray-900 mb-6">New Delivery</h2>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Step 1: Type Selector */}
            <div>
              <p className="text-xs font-extrabold text-gray-400 uppercase tracking-widest mb-3">What are we moving?</p>
              <div className="grid grid-cols-3 gap-3">
                {deliveryTypes.map(t => (
                  <button type="button" key={t.id} onClick={() => setFormData({...formData, type: t.id})}
                    className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all duration-300 ${formData.type === t.id ? 'border-[#00A83E] bg-green-50/50 shadow-md shadow-green-900/5 scale-105' : 'border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-50'}`}>
                    <div className={`p-3 rounded-full mb-2 ${formData.type === t.id ? t.color : 'bg-gray-100 text-gray-400'}`}>
                      <t.icon size={22} />
                    </div>
                    <span className={`text-xs font-bold ${formData.type === t.id ? 'text-[#00A83E]' : 'text-gray-500'}`}>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Route Inputs */}
            <div className="space-y-4">
              <p className="text-xs font-extrabold text-gray-400 uppercase tracking-widest mb-3">Route Details</p>
              
              <div className="relative group">
                <MapPin size={20} className="absolute left-4 top-4 text-gray-400 group-focus-within:text-[#00A83E] transition-colors" />
                <input type="text" placeholder="Pickup Address" required className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 p-4 text-black font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all"
                  value={formData.pickup_address} onChange={(e) => setFormData({...formData, pickup_address: e.target.value})} />
              </div>

              <div className="relative group">
                <MapPin size={20} className="absolute left-4 top-4 text-[#FF7A00] group-focus-within:text-[#FF7A00] transition-colors" />
                <input type="text" placeholder="Drop-off Address" required className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 p-4 text-black font-medium focus:outline-none focus:ring-2 focus:ring-[#FF7A00] focus:bg-white transition-all"
                  value={formData.dropoff_address} onChange={(e) => setFormData({...formData, dropoff_address: e.target.value})} />
              </div>

              <div className="relative">
                <select className="w-full bg-gray-50 border border-gray-200 rounded-2xl p-4 text-gray-700 font-bold focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all appearance-none"
                  value={formData.area} onChange={(e) => setFormData({...formData, area: e.target.value})}>
                  <option value="city">📍 Within Masbate City</option>
                  <option value="outside">🚗 Outside Municipality</option>
                </select>
                <div className="absolute right-4 top-4 pointer-events-none text-gray-400">
                  <ChevronRight size={20} className="rotate-90" />
                </div>
              </div>
            </div>

            {/* Step 3: Contact & Payment */}
            <div className="space-y-4">
              <p className="text-xs font-extrabold text-gray-400 uppercase tracking-widest mb-3">Contact & Payment</p>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="relative group">
                  <User size={18} className="absolute left-4 top-4 text-gray-400" />
                  <input type="text" placeholder="Name" required className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-11 p-4 text-black font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all"
                    value={formData.customer_name} onChange={(e) => setFormData({...formData, customer_name: e.target.value})} />
                </div>
                <div className="relative group">
                  <Phone size={18} className="absolute left-4 top-4 text-gray-400" />
                  <input type="text" placeholder="Phone" required className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-11 p-4 text-black font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all"
                    value={formData.customer_phone} onChange={(e) => setFormData({...formData, customer_phone: e.target.value})} />
                </div>
              </div>

              <div className="relative">
                <CreditCard size={20} className="absolute left-4 top-4 text-gray-400" />
                <select className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 p-4 text-gray-700 font-bold focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all appearance-none"
                  value={formData.payment_method} onChange={(e) => setFormData({...formData, payment_method: e.target.value})}>
                  <option value="cash">💵 Cash on Delivery</option>
                  <option value="gcash">📱 GCash</option>
                </select>
                <div className="absolute right-4 top-4 pointer-events-none text-gray-400">
                  <ChevronRight size={20} className="rotate-90" />
                </div>
              </div>

              {formData.payment_method === 'gcash' && (
                <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-100 animate-fade-in-up">
                  <label className="block text-xs font-extrabold text-blue-800 mb-2 uppercase tracking-wider">Upload Receipt</label>
                  <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-bold file:bg-blue-600 file:text-white hover:file:bg-blue-700 transition-all cursor-pointer" />
                </div>
              )}

              <div className="relative group">
                <FileText size={20} className="absolute left-4 top-4 text-gray-400" />
                <textarea rows={2} placeholder="Special instructions..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 p-4 text-black font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all resize-none"
                  value={formData.notes} onChange={(e) => setFormData({...formData, notes: e.target.value})} />
              </div>
            </div>

            {/* Sticky Submit Button area */}
            <div className="pt-2">
              <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-[#00A83E] to-[#007A2C] text-white p-4 rounded-2xl shadow-xl shadow-green-900/20 hover:-translate-y-1 hover:shadow-green-900/30 active:scale-[0.98] font-extrabold text-lg transition-all disabled:opacity-70 flex justify-center items-center gap-2">
                {loading ? 'Processing...' : 'Request Delivery'} <ChevronRight size={20} />
              </button>
              
              <div className="mt-4 text-center">
                <Link href="/track" className="inline-flex items-center gap-2 text-sm font-bold text-gray-400 hover:text-[#00A83E] transition-colors">
                  <Search size={16} /> Track an existing order
                </Link>
              </div>
            </div>

          </form>
        </div>
      </div>
    </main>
  )
}