'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function TrackOrder() {
  const [code, setCode] = useState('')
  const [order, setOrder] = useState<any>(null)
  const [searched, setSearched] = useState(false)

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    setSearched(true)
    
    // We look up the order using the public 'anon' key (no secret key needed!)
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_status_log(status, changed_at)')
      .eq('code', code.toUpperCase())
      .single()

    if (data) {
      setOrder(data)
    } else {
      setOrder(null)
    }
  }

  return (
    <main className="min-h-screen bg-gray-100 p-4 flex justify-center items-center">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h1 className="text-2xl font-bold text-blue-600 mb-6 text-center">Track Your Order</h1>
        
        <form onSubmit={handleSearch} className="flex gap-2 mb-6">
          <input 
            type="text" 
            placeholder="Enter Code (e.g., GM-3773)" 
            className="flex-1 border border-gray-300 rounded-md p-2 text-black uppercase"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 font-bold">
            Track
          </button>
        </form>

        {searched && !order && (
          <p className="text-red-500 text-center font-medium">Order not found. Please check your code.</p>
        )}

        {order && (
          <div className="border-t pt-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-gray-800">Order {order.code}</h2>
              <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-bold uppercase">
                {order.status.replace('_', ' ')}
              </span>
            </div>
            
            <p className="text-gray-600 text-sm mb-4">
              Delivering to: <strong>{order.dropoff_address}</strong> ({order.area})
            </p>

            <h3 className="font-bold text-gray-700 mb-2">Delivery Timeline</h3>
            <div className="space-y-2">
              {order.order_status_log?.map((log: any, index: number) => (
                <div key={index} className="flex justify-between text-sm text-gray-600 border-b pb-2">
                  <span className="uppercase font-medium">{log.status.replace('_', ' ')}</span>
                  <span>{new Date(log.changed_at).toLocaleTimeString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}