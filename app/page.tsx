'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { User, Phone, MapPin, Package, Utensils, ShoppingBag, CreditCard, FileText, CheckCircle2, History, Search } from 'lucide-react'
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
    { id: 'food', icon: Utensils, label: 'Food' },
    { id: 'parcel', icon: Package, label: 'Parcel' },
    { id: 'grocery', icon: ShoppingBag, label: 'Groceries' },
  ]

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#F0FDF4] to-[#DCFCE7] pb-24 font-sans relative">
      
      {showToast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 font-bold text-white transition-all animate-bounce ${showToast.type === 'success' ? 'bg-[#00A83E]' : 'bg-red-500'}`}>
          {showToast.type === 'success' ? <CheckCircle2 size={24} /> : '⚠️'}
          {showToast.msg}
        </div>
      )}

      <div className="bg-gradient-to-r from-[#00A83E] to-[#007A2C] rounded-b-[40px] p-8 pt-12 pb-16 text-center shadow-lg relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] pointer-events-none"></div>
        <img src="/logo.png" alt="Gmoves" className="w-32 mx-auto mb-4 drop-shadow-xl relative z-10" />
        <h1 className="text-3xl font-extrabold text-white relative z-10 tracking-tight">Book a Delivery</h1>
        <p className="text-green-100 mt-2 font-medium relative z-10">Fast. Safe. Reliable.</p>
      </div>

      <div className="max-w-md mx-auto px-4 -mt-10 relative z-20">
        
        {recentOrders.length > 0 && (
          <div className="bg-white rounded-3xl shadow-lg shadow-green-900/5 p-5 mb-4 border border-gray-100 flex items-center gap-3 overflow-x-auto">
             <div className="bg-green-50 p-2 rounded-full text-[#00A83E] shrink-0">
               <History size={20} />
             </div>
             <div className="flex gap-2">
                {recentOrders.map(code => (
                  <Link href={`/track?code=${code}`} key={code} className="shrink-0 bg-gray-50 border border-gray-200 text-[#00A83E] font-bold text-sm px-4 py-2 rounded-xl hover:bg-green-50 transition-colors">
                    {code}
                  </Link>
                ))}
             </div>
          </div>
        )}

        <div className="bg-white rounded-3xl shadow-xl shadow-green-900/5 p-6 sm:p-8 border border-gray-100">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <h2 className="text-xs font-extrabold text-gray-400 uppercase tracking-widest mb-4">1. Your Details</h2>
              <div className="relative">
                <User size={20} className="absolute left-4 top-3.5 text-gray-400" />
                <input type="text" placeholder="Full Name" required className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 p-4 text-black font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all h-[52px]"
                  value={formData.customer_name} onChange={(e) => setFormData({...formData, customer_name: e.target.value})} />
              </div>
              <div className="relative">
                <Phone size={20} className="absolute left-4 top-3.5 text-gray-400" />
                <input type="text" placeholder="Phone Number" required className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 p-4 text-black font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all h-[52px]"
                  value={formData.customer_phone} onChange={(e) => setFormData({...formData, customer_phone: e.target.value})} />
              </div>
            </div>

            <div className="pt-2">
              <h2 className="text-xs font-extrabold text-gray-400 uppercase tracking-widest mb-3">2. What to deliver?</h2>
              <div className="grid grid-cols-3 gap-3">
                {deliveryTypes.map(t => (
                  <button type="button" key={t.id} onClick={() => setFormData({...formData, type: t.id})}
                    className={`flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all ${formData.type === t.id ? 'border-[#00A83E] bg-[#F0FDF4] text-[#00A83E] shadow-sm' : 'border-gray-100 bg-gray-50 text-gray-500 hover:border-gray-200'}`}>
                    <t.icon size={24} className="mb-2" />
                    <span className="text-xs font-bold">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 space-y-4">
              <h2 className="text-xs font-extrabold text-gray-400 uppercase tracking-widest mb-4">3. Route</h2>
              <div className="relative">
                <MapPin size={20} className="absolute left-4 top-3.5 text-[#00A83E]" />
                <input type="text" placeholder="Pickup Address" required className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 p-4 text-black font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all h-[52px]"
                  value={formData.pickup_address} onChange={(e) => setFormData({...formData, pickup_address: e.target.value})} />
              </div>
              <div className="relative">
                <MapPin size={20} className="absolute left-4 top-3.5 text-[#FF7A00]" />
                <input type="text" placeholder="Drop-off Address" required className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 p-4 text-black font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all h-[52px]"
                  value={formData.dropoff_address} onChange={(e) => setFormData({...formData, dropoff_address: e.target.value})} />
              </div>
              <select className="w-full bg-gray-50 border border-gray-200 rounded-2xl p-4 text-black font-bold focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all h-[52px] appearance-none"
                value={formData.area} onChange={(e) => setFormData({...formData, area: e.target.value})}>
                <option value="city">📍 Within Masbate City</option>
                <option value="outside">🚗 Outside Municipality</option>
              </select>
            </div>

            <div className="pt-2">
              <h2 className="text-xs font-extrabold text-gray-400 uppercase tracking-widest mb-3">4. Payment & Notes</h2>
              <div className="relative mb-4">
                <CreditCard size={20} className="absolute left-4 top-3.5 text-gray-400" />
                <select className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 p-4 text-black font-bold focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all h-[52px] appearance-none"
                  value={formData.payment_method} onChange={(e) => setFormData({...formData, payment_method: e.target.value})}>
                  <option value="cash">💵 Cash on Delivery</option>
                  <option value="gcash">📱 GCash</option>
                </select>
              </div>

              {formData.payment_method === 'gcash' && (
                <div className="bg-[#F0FDF4] p-4 rounded-2xl border border-[#00A83E]/20 mb-4 animate-fade-in-up">
                  <label className="block text-sm font-bold text-[#00A83E] mb-2 flex items-center gap-2"><FileText size={16}/> Upload GCash Receipt</label>
                  <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-3 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-bold file:bg-[#00A83E] file:text-white hover:file:bg-[#007A2C] transition-all cursor-pointer" />
                </div>
              )}

              <textarea rows={2} placeholder="Notes / Special instructions (e.g. Blue gate...)"
                className="w-full bg-gray-50 border border-gray-200 rounded-2xl p-4 text-black font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all"
                value={formData.notes} onChange={(e) => setFormData({...formData, notes: e.target.value})} />
            </div>

            <div className="pt-4 space-y-3">
              <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-[#FFC400] to-[#FFA800] text-black p-4 rounded-2xl shadow-lg shadow-[#FFC400]/30 hover:-translate-y-1 hover:shadow-[#FFC400]/50 active:scale-[0.98] font-extrabold text-lg transition-all disabled:opacity-70 flex justify-center items-center gap-2">
                {loading ? 'Processing...' : 'Submit Order 🛵'}
              </button>
              
              {/* NEW TRACK ORDER BUTTON */}
              <Link href="/track" className="w-full bg-white border-2 border-[#00A83E] text-[#00A83E] p-4 rounded-2xl font-extrabold text-lg transition-all flex justify-center items-center gap-2 hover:bg-green-50">
                <Search size={20} /> Track an Order
              </Link>
            </div>
          </form>
        </div>
      </div>
    </main>
  )
}