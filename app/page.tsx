'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { User, Phone, MapPin, Store, CreditCard, FileText, CheckCircle2, History, Search, ChevronRight, MessageCircle, Home as HomeIcon, ShoppingBag } from 'lucide-react'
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
  
  const [showForm, setShowForm] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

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

  // THE 6 CORE SERVICES WITH 3D ICONS
  const deliveryTypes = [
    { id: 'food', img: 'https://cdn-icons-png.flaticon.com/512/1046/1046784.png', label: 'Fast Food', bg: 'bg-orange-50' },
    { id: 'grocery', img: 'https://cdn-icons-png.flaticon.com/512/3724/3724788.png', label: 'Groceries', bg: 'bg-green-50' },
    { id: 'medicine', img: 'https://cdn-icons-png.flaticon.com/512/4320/4320337.png', label: 'Pharmacy', bg: 'bg-red-50' },
    { id: 'cake', img: 'https://img.icons8.com/3d-fluency/94/birthday-cake.png', label: 'Cakes & Flowers', bg: 'bg-pink-50' }, 
    { id: 'cargo', img: 'https://cdn-icons-png.flaticon.com/512/679/679720.png', label: 'Cargo', bg: 'bg-gray-100' },
    { id: 'pasuyo', img: 'https://cdn-icons-png.flaticon.com/512/1067/1067357.png', label: 'Pasuyo', bg: 'bg-blue-50' },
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

      {/* GRAB-STYLE HEADER */}
      <div className="bg-[#00A83E] rounded-b-3xl pt-8 pb-6 px-6 shadow-md">
        <div className="flex justify-between items-center mb-4 text-white">
          <div className="flex flex-col">
            <span className="text-[10px] text-green-100 uppercase font-bold tracking-wider">Deliver to</span>
            {/* Made the location clickable to show a message */}
            <button 
              onClick={() => alert("We deliver to anywhere in Masbate City and nearby municipalities!")}
              className="flex items-center gap-1 font-bold text-sm hover:text-yellow-300 transition-colors"
            >
              <MapPin size={14} /> Masbate City & Nearby <ChevronRight size={14} className="rotate-90" />
            </button>
          </div>
          <img src="/logo.png" alt="Gmoves" className="w-10 h-10 bg-white rounded-full p-1" />
        </div>
        
        {/* FUNCTIONAL SEARCH BAR */}
        <form 
          onSubmit={(e) => {
            e.preventDefault();
            if(searchQuery.trim() !== '') {
              setFormData({...formData, pickup_address: searchQuery, type: 'pasuyo'});
              setShowForm(true);
            }
          }}
          className="bg-white rounded-full p-3 flex items-center gap-2 shadow-sm text-gray-400 text-sm"
        >
          <Search size={18} />
          <input 
            type="text" 
            placeholder="Search a store (e.g., Jollibee, LCC)" 
            className="flex-1 bg-transparent outline-none text-gray-800 placeholder:text-gray-400"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </form>
      </div>

      {/* DASHBOARD GRID */}
      <div className="max-w-md sm:max-w-2xl mx-auto px-5 mt-6">
        
        <h1 className="text-2xl font-extrabold text-gray-900 mb-6">Ipa-GMOVES Mo Na!</h1>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
          {deliveryTypes.map((t) => (
            <button 
              key={t.id} 
              onClick={() => {
                setFormData({...formData, type: t.id})
                setShowForm(true)
              }}
              className={`${t.bg} p-5 rounded-3xl shadow-sm border border-white/50 flex flex-col items-center justify-center gap-3 hover:-translate-y-1 hover:shadow-md transition-all active:scale-95`}
            >
              <img src={t.img} alt={t.label} className="w-16 h-16 object-contain drop-shadow-sm" />
              <span className="font-extrabold text-gray-800 text-sm">{t.label}</span>
            </button>
          ))}
        </div>

        {recentOrders.length > 0 && (
          <div className="mb-8 bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 text-gray-500 text-xs font-bold uppercase tracking-wider mb-3">
              <History size={14} /> Track Recent Orders
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {recentOrders.map(code => (
                <Link href={`/track?code=${code}`} key={code} className="shrink-0 flex items-center gap-1 bg-gray-50 border border-gray-100 text-gray-700 font-bold text-sm px-4 py-2 rounded-xl hover:bg-green-50 hover:text-[#00A83E] transition-all">
                  {code} <ChevronRight size={14} />
                </Link>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* THE BOOKING FORM MODAL */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex justify-center items-end bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white w-full max-w-md rounded-t-[40px] p-6 sm:p-8 max-h-[90vh] overflow-y-auto animate-slide-up relative">
            
            <button onClick={() => setShowForm(false)} className="absolute top-6 right-6 text-gray-400 hover:text-black font-bold text-xl">
              ✕
            </button>

            <h2 className="text-xl font-extrabold text-gray-900 mb-6">
              Order {deliveryTypes.find(t => t.id === formData.type)?.label}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-5 pb-10">
              
              <div className="space-y-4">
                <div className="relative group">
                  <Store size={20} className="absolute left-4 top-4 text-[#00A83E]" />
                  <input type="text" placeholder="Store / Restaurant (e.g. Jollibee)" required className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 p-4 text-black font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all text-sm"
                    value={formData.pickup_address} onChange={(e) => setFormData({...formData, pickup_address: e.target.value})} />
                </div>

                <div className="relative group">
                  <FileText size={20} className="absolute left-4 top-3 text-gray-400" />
                  <textarea rows={3} required placeholder="What exactly should the rider buy or do? (e.g. 2pc Chickenjoy)"
                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 p-4 text-black font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all resize-none text-sm leading-relaxed"
                    value={formData.notes} onChange={(e) => setFormData({...formData, notes: e.target.value})} />
                </div>

                <div className="relative group">
                  <MapPin size={20} className="absolute left-4 top-4 text-[#FF7A00]" />
                  <input type="text" placeholder="Delivery Address (Saan ihahatid?)" required className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 p-4 text-black font-medium focus:outline-none focus:ring-2 focus:ring-[#FF7A00] focus:bg-white transition-all text-sm"
                    value={formData.dropoff_address} onChange={(e) => setFormData({...formData, dropoff_address: e.target.value})} />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="relative group">
                    <User size={18} className="absolute left-4 top-4 text-gray-400" />
                    <input type="text" placeholder="Name" required className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-11 p-4 text-black font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] text-sm"
                      value={formData.customer_name} onChange={(e) => setFormData({...formData, customer_name: e.target.value})} />
                  </div>
                  <div className="relative group">
                    <Phone size={18} className="absolute left-4 top-4 text-gray-400" />
                    <input type="text" placeholder="Phone" required className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-11 p-4 text-black font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] text-sm"
                      value={formData.customer_phone} onChange={(e) => setFormData({...formData, customer_phone: e.target.value})} />
                  </div>
                </div>

                <div className="relative">
                  <CreditCard size={20} className="absolute left-4 top-4 text-gray-400" />
                  <select className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-12 p-4 text-gray-700 font-bold focus:outline-none focus:ring-2 focus:ring-[#00A83E] appearance-none text-sm"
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
                    <label className="block text-xs font-extrabold text-blue-800 mb-2 uppercase tracking-wider">Upload GCash Receipt</label>
                    <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)}
                      className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-bold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer" />
                  </div>
                )}
              </div>

              <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-[#00A83E] to-[#007A2C] text-white p-4 rounded-2xl shadow-xl shadow-green-900/20 hover:-translate-y-1 active:scale-[0.98] font-extrabold text-lg transition-all mt-4">
                {loading ? 'Processing...' : 'Submit Order'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* BOTTOM NAVIGATION BAR */}
      <div className="fixed bottom-0 w-full bg-white border-t border-gray-100 flex justify-around py-3 pb-safe z-40 shadow-[0_-5px_10px_rgba(0,0,0,0.05)]">
        <button className="flex flex-col items-center text-[#00A83E]">
          <HomeIcon size={22} />
          <span className="text-[10px] font-bold mt-1">Home</span>
        </button>
        <Link href="/track" className="flex flex-col items-center text-gray-400 hover:text-gray-600">
          <ShoppingBag size={22} />
          <span className="text-[10px] font-bold mt-1">Track Order</span>
        </Link>
        <a href="https://m.me/102305574880806" target="_blank" rel="noreferrer" className="flex flex-col items-center text-gray-400 hover:text-gray-600">
          <MessageCircle size={22} />
          <span className="text-[10px] font-bold mt-1">Help</span>
        </a>
      </div>

    </main>
  )
}