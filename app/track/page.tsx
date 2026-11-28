'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'

export default function TrackOrder() {
  const [code, setCode] = useState('')
  const [order, setOrder] = useState<any>(null)
  const [searched, setSearched] = useState(false)

  // Read the code from the URL if it exists (e.g., /track?code=GM-1234)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const urlCode = params.get('code')
    if (urlCode) {
      setCode(urlCode)
      handleSearch(undefined, urlCode)
    }
  }, [])

  const handleSearch = async (e?: React.FormEvent, customCode?: string) => {
    if (e) e.preventDefault()
    setSearched(true)
    const searchCode = customCode || code
    
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_status_log(status, changed_at)')
      .eq('code', searchCode.toUpperCase())
      .single()

    if (data) {
      setOrder(data)
    } else {
      setOrder(null)
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#F0FDF4] to-[#DCFCE7] p-4 flex justify-center items-center font-sans">
      <div className="bg-white/90 backdrop-blur-md p-8 rounded-3xl shadow-xl w-full max-w-md border border-white">
        <h1 className="text-2xl font-extrabold text-green-700 mb-6 text-center">Track Your Order</h1>
        
        <form onSubmit={(e) => handleSearch(e)} className="flex gap-2 mb-6">
          <input 
            type="text" 
            placeholder="Enter Code (e.g., GM-1234)" 
            className="flex-1 bg-gray-50 border border-gray-200 rounded-xl p-3 text-black uppercase font-bold focus:outline-none focus:ring-2 focus:ring-[#00A83E] focus:bg-white transition-all"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
          <button type="submit" className="bg-[#00A83E] text-white px-6 py-3 rounded-xl hover:bg-[#007A2C] font-bold shadow-md transition-colors">
            Track
          </button>
        </form>

        {searched && !order && (
          <p className="text-red-500 text-center font-bold">Order not found. Please check your code.</p>
        )}

        {order && (
          <div className="border-t pt-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-extrabold text-gray-900">Order {order.code}</h2>
              <span className="px-3 py-1.5 bg-[#00A83E] text-white rounded-full text-xs font-extrabold uppercase">
                {order.status.replace('_', ' ')}
              </span>
            </div>
            
            <p className="text-gray-600 text-sm mb-6 bg-gray-50 p-4 rounded-xl border border-gray-100">
              Delivering to: <strong className="text-gray-900">{order.dropoff_address}</strong> ({order.area})
            </p>

            <h3 className="font-bold text-gray-800 mb-3 text-sm uppercase tracking-wide">Delivery Timeline</h3>
            <div className="space-y-3">
              {order.order_status_log?.map((log: any, index: number) => (
                <div key={index} className="flex justify-between text-sm border-b pb-2">
                  <span className="uppercase font-bold text-[#00A83E]">{log.status.replace('_', ' ')}</span>
                  <span className="text-gray-500 font-medium">{new Date(log.changed_at).toLocaleTimeString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}