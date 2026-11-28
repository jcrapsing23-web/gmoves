'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { User, Phone, MapPin, Package, CreditCard, FileText } from 'lucide-react'

export default function Home() {
  const [formData, setFormData] = useState({
    customer_name: '', customer_phone: '', type: 'food',
    pickup_address: '', dropoff_address: '', area: 'city',
    payment_method: 'cash', notes: '',
  })
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)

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
        alert(`Success! Order created. Tracking Code: ${data.order.code}`)
        setFormData({
          customer_name: '', customer_phone: '', type: 'food',
          pickup_address: '', dropoff_address: '', area: 'city', payment_method: 'cash', notes: '',
        })
        setFile(null)
      } else {
        alert('Error: ' + data.error)
      }
    } catch (err: any) {
      alert('Something went wrong: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 p-4 flex justify-center items-center font-sans">
      <div className="bg-white/90 backdrop-blur-md p-6 sm:p-8 rounded-3xl shadow-xl shadow-green-900/5 w-full max-w-md border border-white">
        
        <div className="text-center mb-8">
          <img src="/logo.png" alt="Gmoves Logo" className="w-32 mx-auto mb-3 drop-shadow-sm" />
          <h1 className="text-2xl font-extrabold text-gray-800">Book a Delivery</h1>
          <p className="text-gray-500 text-sm mt-1">Fast, safe, and reliable.</p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Name */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-1">
              <User size={16} className="text-green-600" /> Name
            </label>
            <input type="text" required className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-black focus:outline-none focus:ring-2 focus:ring-green-500 focus:bg-white transition-all"
              value={formData.customer_name} onChange={(e) => setFormData({...formData, customer_name: e.target.value})} />
          </div>

          {/* Phone */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-1">
              <Phone size={16} className="text-green-600" /> Phone Number
            </label>
            <input type="text" required className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-black focus:outline-none focus:ring-2 focus:ring-green-500 focus:bg-white transition-all"
              value={formData.customer_phone} onChange={(e) => setFormData({...formData, customer_phone: e.target.value})} />
          </div>

          {/* Delivery Type */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-1">
              <Package size={16} className="text-green-600" /> What to deliver?
            </label>
            <select className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-black focus:outline-none focus:ring-2 focus:ring-green-500 focus:bg-white transition-all"
              value={formData.type} onChange={(e) => setFormData({...formData, type: e.target.value})}>
              <option value="food">Food</option>
              <option value="parcel">Parcel</option>
              <option value="grocery">Grocery / Market</option>
              <option value="pasuyo">Pasuyo</option>
            </select>
          </div>

          {/* Pickup */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-1">
              <MapPin size={16} className="text-green-600" /> Pickup Address
            </label>
            <input type="text" required className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-black focus:outline-none focus:ring-2 focus:ring-green-500 focus:bg-white transition-all"
              value={formData.pickup_address} onChange={(e) => setFormData({...formData, pickup_address: e.target.value})} />
          </div>

          {/* Dropoff */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-1">
              <MapPin size={16} className="text-green-600" /> Drop-off Address
            </label>
            <input type="text" required className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-black focus:outline-none focus:ring-2 focus:ring-green-500 focus:bg-white transition-all"
              value={formData.dropoff_address} onChange={(e) => setFormData({...formData, dropoff_address: e.target.value})} />
          </div>

          {/* Area */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-1">
              <MapPin size={16} className="text-green-600" /> Delivery Area
            </label>
            <select className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-black focus:outline-none focus:ring-2 focus:ring-green-500 focus:bg-white transition-all"
              value={formData.area} onChange={(e) => setFormData({...formData, area: e.target.value})}>
              <option value="city">Masbate City</option>
              <option value="outside">Outside Municipality</option>
            </select>
          </div>

          {/* Payment */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-1">
              <CreditCard size={16} className="text-green-600" /> Payment Method
            </label>
            <select className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-black focus:outline-none focus:ring-2 focus:ring-green-500 focus:bg-white transition-all"
              value={formData.payment_method} onChange={(e) => setFormData({...formData, payment_method: e.target.value})}>
              <option value="cash">Cash on Delivery</option>
              <option value="gcash">GCash</option>
            </select>
          </div>

          {/* Notes */}
          <div>
            <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-1">
              <FileText size={16} className="text-green-600" /> Notes
            </label>
            <textarea rows={2} placeholder="e.g., Blue gate, leave with guard..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-black focus:outline-none focus:ring-2 focus:ring-green-500 focus:bg-white transition-all"
              value={formData.notes} onChange={(e) => setFormData({...formData, notes: e.target.value})} />
          </div>

          {formData.payment_method === 'gcash' && (
            <div className="bg-green-50 p-3 rounded-xl border border-green-200">
              <label className="block text-sm font-bold text-green-800 mb-1">Upload GCash Receipt</label>
              <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-bold file:bg-green-600 file:text-white hover:file:bg-green-700 transition-all" />
            </div>
          )}

          <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-yellow-400 to-yellow-500 text-black p-4 rounded-xl shadow-lg shadow-yellow-500/30 hover:shadow-yellow-500/50 hover:-translate-y-0.5 font-extrabold text-lg disabled:bg-gray-400 transition-all mt-6">
            {loading ? 'Submitting...' : 'Submit Order 🛵'}
          </button>
        </form>
      </div>
    </main>
  )
}