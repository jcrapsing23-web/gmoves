'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

export default function RiderDashboard() {
  const [user, setUser] = useState<any>(null)
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        router.push('/rider/login')
        return
      }
      
      setUser(user)
      fetchMyOrders(user.id)
    }

    checkUser()
  }, [router])

  const fetchMyOrders = async (riderId: string) => {
    const res = await fetch('/api/rider/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ riderId })
    })
    
    const data = await res.json()
    if (data.orders) {
      setOrders(data.orders)
    }
    setLoading(false)
  }

  const updateStatus = async (orderId: number, newStatus: string) => {
    const res = await fetch('/api/rider/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, status: newStatus })
    })

    if (res.ok) {
      fetchMyOrders(user.id)
    } else {
      alert('Error updating status')
    }
  }

  const updateFee = async (orderId: number, fee: string) => {
    const res = await fetch('/api/rider/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, fee: Number(fee) })
    })
    if (res.ok) fetchMyOrders(user.id)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/rider/login')
  }

  if (loading) return <p className="text-center mt-10 font-bold text-green-700">Loading...</p>

  return (
    <main className="min-h-screen bg-[#e8f5e9] p-4 font-sans">
      <div className="max-w-md mx-auto">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-6 bg-white p-4 rounded-lg shadow-sm border-t-4 border-green-600">
          <div>
            <h1 className="text-xl font-extrabold text-green-700">Rider Dashboard</h1>
            <p className="text-xs text-gray-500 font-medium">{user?.email}</p>
          </div>
          <button onClick={handleLogout} className="text-sm text-red-600 font-bold hover:underline">
            Log Out
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white p-6 rounded-lg shadow-sm text-center text-gray-500 font-bold">
            No orders assigned to you yet.
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="bg-white p-4 rounded-lg shadow-sm border-l-8 border-green-500">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-extrabold text-green-700 text-lg">{order.code}</span>
                  <span className="text-xs font-bold px-2 py-1 bg-yellow-100 text-yellow-800 rounded uppercase">
                    {order.status.replace('_', ' ')}
                  </span>
                </div>
                
                <p className="text-sm text-gray-600 mb-1">
                  <strong className="text-gray-800">Pickup:</strong> {order.pickup_address}
                </p>
                <p className="text-sm text-gray-600 mb-4">
                  <strong className="text-gray-800">Drop-off:</strong> {order.dropoff_address} ({order.area})
                </p>

                {/* Fee Input */}
                <div className="bg-yellow-50 p-3 rounded mb-4 border border-yellow-300">
                  <label className="block text-xs font-extrabold text-yellow-800 mb-1 uppercase tracking-wide">
                    Quote Delivery Fee (₱)
                  </label>
                  <input 
                    type="number" 
                    placeholder="0"
                    defaultValue={order.fee || ''}
                    onBlur={(e) => updateFee(order.id, e.target.value)}
                    className="w-full border border-gray-300 rounded p-2 text-black font-extrabold text-lg focus:outline-none focus:border-green-500"
                  />
                </div>

                {/* Action Buttons */}
                {order.status === 'assigned' && (
                  <button onClick={() => updateStatus(order.id, 'picked_up')} className="w-full bg-yellow-400 text-black p-3 rounded-md font-extrabold text-lg hover:bg-yellow-500 transition-colors">
                    Mark as Picked Up
                  </button>
                )}
                {order.status === 'picked_up' && (
                  <button onClick={() => updateStatus(order.id, 'delivered')} className="w-full bg-green-600 text-white p-3 rounded-md font-extrabold text-lg hover:bg-green-700 transition-colors">
                    Mark as Delivered
                  </button>
                )}
                {order.status === 'delivered' && (
                  <p className="text-center text-green-700 font-extrabold text-sm uppercase">✅ Delivered</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}