'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function Home() {
  const [formData, setFormData] = useState({
    customer_name: '',
    customer_phone: '',
    type: 'food',
    pickup_address: '',
    dropoff_address: '',
    area: 'city',
    payment_method: 'cash',
  })
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    
    try {
      let proofUrl = null

      // 1. If there is a file, upload it to Supabase Storage
      if (file) {
        const fileExt = file.name.split('.').pop()
        const fileName = `${Date.now()}.${fileExt}`
        
        const { data, error } = await supabase.storage
          .from('proofs')
          .upload(fileName, file)

        if (error) throw error
        
        // Get the public URL of the uploaded image
        const { data: { publicUrl } } = supabase.storage
          .from('proofs')
          .getPublicUrl(fileName)
          
        proofUrl = publicUrl
      }

      // 2. Send the order data (and the image URL) to our API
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
          pickup_address: '', dropoff_address: '', area: 'city', payment_method: 'cash',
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
    <main className="min-h-screen bg-[#e8f5e9] p-4 flex justify-center items-center">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md border-t-8 border-green-600">
        
        {/* Logo and Title */}
        <img src="/logo.png" alt="Gmoves Logo" className="w-40 mx-auto mb-2" />
        <h1 className="text-3xl font-extrabold text-green-700 mb-6 text-center">Gmoves Delivery</h1>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700">Name</label>
            <input type="text" required className="mt-1 block w-full border border-gray-300 rounded-md p-2 text-black"
              value={formData.customer_name} onChange={(e) => setFormData({...formData, customer_name: e.target.value})} />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700">Phone Number</label>
            <input type="text" required className="mt-1 block w-full border border-gray-300 rounded-md p-2 text-black"
              value={formData.customer_phone} onChange={(e) => setFormData({...formData, customer_phone: e.target.value})} />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700">What to deliver?</label>
            <select className="mt-1 block w-full border border-gray-300 rounded-md p-2 text-black"
              value={formData.type} onChange={(e) => setFormData({...formData, type: e.target.value})}>
              <option value="food">Food</option>
              <option value="parcel">Parcel</option>
              <option value="grocery">Grocery / Market</option>
              <option value="pasuyo">Pasuyo</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700">Pickup Address</label>
            <input type="text" required className="mt-1 block w-full border border-gray-300 rounded-md p-2 text-black"
              value={formData.pickup_address} onChange={(e) => setFormData({...formData, pickup_address: e.target.value})} />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700">Drop-off Address</label>
            <input type="text" required className="mt-1 block w-full border border-gray-300 rounded-md p-2 text-black"
              value={formData.dropoff_address} onChange={(e) => setFormData({...formData, dropoff_address: e.target.value})} />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700">Delivery Area</label>
            <select className="mt-1 block w-full border border-gray-300 rounded-md p-2 text-black"
              value={formData.area} onChange={(e) => setFormData({...formData, area: e.target.value})}>
              <option value="city">Masbate City</option>
              <option value="outside">Outside Municipality</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700">Payment Method</label>
            <select className="mt-1 block w-full border border-gray-300 rounded-md p-2 text-black"
              value={formData.payment_method} onChange={(e) => setFormData({...formData, payment_method: e.target.value})}>
              <option value="cash">Cash on Delivery</option>
              <option value="gcash">GCash</option>
            </select>
          </div>

          {/* GCash Upload Field - Only shows if GCash is selected */}
          {formData.payment_method === 'gcash' && (
            <div className="bg-green-50 p-3 rounded border border-green-200">
              <label className="block text-sm font-bold text-green-800 mb-1">
                Upload GCash Receipt (Screenshot)
              </label>
              <input 
                type="file" 
                accept="image/*"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-bold file:bg-green-600 file:text-white hover:file:bg-green-700"
              />
            </div>
          )}

          <button type="submit" disabled={loading} className="w-full bg-yellow-400 text-black p-3 rounded-md hover:bg-yellow-500 font-extrabold text-lg disabled:bg-gray-400 transition-colors">
            {loading ? 'Submitting...' : 'Submit Order'}
          </button>
        </form>
      </div>
    </main>
  )
}