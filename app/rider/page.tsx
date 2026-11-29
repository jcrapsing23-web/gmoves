'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { MapPin, Phone, LogOut, PackageCheck, CheckCircle2, Navigation, Map } from 'lucide-react'

export default function RiderDashboard() {
  const [user, setUser] = useState<any>(null)
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  const fetchMyOrders = async (riderId: string) => {
    const res = await fetch('/api/rider/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ riderId })
    })
    const data = await res.json()
    if (data.orders) setOrders(data.orders)
    setLoading(false)
  }

  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'manifest';
    link.href = '/manifest-rider.json';
    document.head.appendChild(link);
    return () => { document.head.removeChild(link); };
  }, []);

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

  useEffect(() => {
    if (!user) return

    // Realtime channel setup with heartbeat
    const channel = supabase.channel('rider-live')
      .on(
        'postgres_changes', 
        { event: '*', schema: 'public', table: 'orders' }, 
        (payload) => { 
          console.log("Rider Realtime update:", payload);
          fetchMyOrders(user.id) 
        }
      )
      .subscribe((status) => {
        console.log("Rider Realtime Status:", status);
      })

    // HEARTBEAT: Fetch fresh data every 60 seconds just in case the connection drops
    const interval = setInterval(() => {
      fetchMyOrders(user.id);
        }, 10000); // Check every 10 seconds

    return () => { 
      supabase.removeChannel(channel);
      clearInterval(interval);
    }
  }, [user])

  const updateStatus = async (orderId: number, newStatus: string) => {
    const res = await fetch('/api/rider/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, status: newStatus })
    })
    if (res.ok) fetchMyOrders(user.id)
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

  if (loading) return <div className="min-h-screen bg-[#F0FDF4] flex justify-center items-center font-bold text-[#00A83E]">Loading Dashboard...</div>

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#F0FDF4] to-[#DCFCE7] p-4 font-sans pb-24">
      <div className="max-w-md mx-auto">
        
        <div className="flex justify-between items-center mb-8 bg-white/80 backdrop-blur-md p-4 rounded-3xl shadow-sm border border-white">
          <div>
            <h1 className="text-xl font-extrabold text-gray-900">Hello, Rider!</h1>
            <p className="text-xs text-gray-500 font-medium">{user?.email}</p>
          </div>
          <button onClick={handleLogout} className="flex items-center gap-1.5 text-sm text-red-600 font-bold hover:bg-red-50 px-3 py-2 rounded-xl transition-colors">
            <LogOut size={16} /> Logout
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white p-8 rounded-3xl shadow-sm text-center border border-gray-100 flex flex-col items-center justify-center h-64">
            <PackageCheck size={56} className="text-gray-300 mb-4" />
            <p className="text-gray-500 font-bold text-lg">No active orders</p>
            <p className="text-sm text-gray-400 mt-2 max-w-[200px]">We will notify you immediately when dispatch assigns you a delivery.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <div key={order.id} className="bg-white rounded-3xl shadow-lg shadow-green-900/5 overflow-hidden border border-gray-100 relative">
                
                <div className={`h-2 w-full ${order.status === 'assigned' ? 'bg-[#FF7A00]' : 'bg-[#00A83E]'}`}></div>

                <div className="p-6">
                  <div className="flex justify-between items-start mb-6">
                    <div>
                      <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-widest">Tracking Code</span>
                      <h2 className="font-extrabold text-2xl text-gray-900">{order.code}</h2>
                    </div>
                    <span className={`text-[10px] font-extrabold px-3 py-1.5 rounded-full uppercase tracking-wider ${order.status === 'assigned' ? 'bg-orange-100 text-[#FF7A00]' : 'bg-green-100 text-[#00A83E]'}`}>
                      {order.status.replace('_', ' ')}
                    </span>
                  </div>
                  
                  <div className="relative pl-6 mb-6">
                    <div className="absolute left-[9px] top-2 bottom-2 w-0.5 bg-gray-200"></div>
                    <div className="relative mb-6">
                      <div className="absolute -left-6 top-1 w-3 h-3 bg-[#00A83E] rounded-full border-2 border-white shadow-sm"></div>
                      <p className="text-xs font-bold text-gray-500 uppercase mb-1">Pickup</p>
                      <p className="text-sm text-gray-900 font-semibold">{order.pickup_address}</p>
                    </div>
                    <div className="relative">
                      <div className="absolute -left-6 top-1 w-3 h-3 bg-[#FF7A00] rounded-full border-2 border-white shadow-sm"></div>
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-xs font-bold text-gray-500 uppercase mb-1">Drop-off ({order.area})</p>
                          <p className="text-sm text-gray-900 font-semibold">{order.dropoff_address}</p>
                        </div>
                        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.dropoff_address + ', Masbate')}`} target="_blank" rel="noreferrer" className="bg-blue-50 text-blue-600 p-2 rounded-lg hover:bg-blue-100 transition-colors">
                          <Map size={20} />
                        </a>
                      </div>
                    </div>
                  </div>

                  {order.notes && (
                    <div className="bg-orange-50 p-3 rounded-2xl border border-orange-100 mb-6 flex gap-2 items-start">
                      <span className="text-[#FF7A00] mt-0.5">📝</span>
                      <p className="text-sm text-gray-800 font-medium break-all whitespace-pre-wrap">{order.notes}</p>
                    </div>
                  )}

                  <div className="flex gap-3 mb-6">
                    <div className="flex-1 bg-gray-50 p-3 rounded-2xl border border-gray-100">
                      <label className="block text-[10px] font-extrabold text-gray-500 mb-1 uppercase tracking-wider">Quote Fee (₱)</label>
                      <input type="number" placeholder="0" defaultValue={order.fee || ''} onBlur={(e) => updateFee(order.id, e.target.value)}
                        className="w-full bg-transparent text-xl text-gray-900 font-extrabold focus:outline-none placeholder-gray-300" />
                    </div>
                    <a href={`tel:${order.customer_phone}`} className="flex flex-col items-center justify-center bg-[#00A83E] text-white w-16 rounded-2xl shadow-md hover:bg-[#007A2C] transition-colors active:scale-95">
                      <Phone size={20} />
                      <span className="text-[10px] font-bold mt-1">Call</span>
                    </a>
                  </div>

                  {order.status === 'assigned' && (
                    <button onClick={() => updateStatus(order.id, 'picked_up')} className="w-full bg-gradient-to-r from-[#FFC400] to-[#FFA800] text-black p-4 rounded-2xl font-extrabold text-lg shadow-lg shadow-[#FFC400]/30 active:scale-95 transition-all flex items-center justify-center gap-2">
                      <Navigation size={20} /> Mark as Picked Up
                    </button>
                  )}
                  {order.status === 'picked_up' && (
                    <button onClick={() => updateStatus(order.id, 'delivered')} className="w-full bg-gradient-to-r from-[#00A83E] to-[#007A2C] text-white p-4 rounded-2xl font-extrabold text-lg shadow-lg shadow-[#00A83E]/30 active:scale-95 transition-all flex items-center justify-center gap-2">
                      <CheckCircle2 size={20} /> Mark as Delivered
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}