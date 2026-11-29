'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { Package, User, MapPin, Receipt, RefreshCw, BarChart3, TrendingUp, DollarSign, Clock, Map, LogOut } from 'lucide-react'

export default function AdminDashboard() {
  const [orders, setOrders] = useState<any[]>([])
  const [riders, setRiders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const router = useRouter()

  const fetchOrders = async () => {
    const res = await fetch('/api/admin/orders')
    const data = await res.json()
    if (data.orders) setOrders(data.orders)
    setLoading(false)
  }

  const fetchRiders = async () => {
    const res = await fetch('/api/admin/orders', { method: 'PUT' })
    const data = await res.json()
    if (data.riders) setRiders(data.riders)
  }

  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'manifest';
    link.href = '/manifest-admin.json';
    document.head.appendChild(link);
    return () => { document.head.removeChild(link); };
  }, []);

  useEffect(() => {
    fetchOrders()
    fetchRiders()

    // Realtime channel setup
    const channel = supabase
      .channel('admin-orders-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => { 
          console.log("Realtime change detected!", payload);
          fetchOrders() 
        }
      )
      .subscribe((status) => {
        console.log("Realtime Status:", status);
      })

    // HEARTBEAT: Keeps the connection alive and fetches fresh data every 60 seconds
    const interval = setInterval(() => {
      fetchOrders();
        }, 10000); // Check every 10 seconds

    return () => { 
      supabase.removeChannel(channel);
      clearInterval(interval);
    }
  }, [])

  const assignRider = async (orderId: number, riderId: string) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: orderId, status: 'assigned', rider_id: riderId })
    })
    if (res.ok) fetchOrders()
  }

  const updateStatus = async (id: number, newStatus: string) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: newStatus })
    })
    if (res.ok) fetchOrders()
  }

  const updateFee = async (id: number, fee: string) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, fee: Number(fee) })
    })
    if (res.ok) fetchOrders()
  }

  const handleLogout = () => {
    document.cookie = "admin_auth=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    router.push('/admin-login');
  }

  const getStatusStyle = (status: string) => {
    if (status === 'new') return 'bg-orange-100 text-[#FF7A00]'
    if (status === 'assigned') return 'bg-blue-100 text-blue-600'
    if (status === 'picked_up') return 'bg-purple-100 text-purple-600'
    if (status === 'delivered') return 'bg-green-100 text-[#00A83E]'
    return 'bg-gray-100 text-gray-600'
  }

  const totalOrders = orders.length
  const activeOrders = orders.filter(o => o.status !== 'delivered' && o.status !== 'cancelled').length
  const deliveredOrders = orders.filter(o => o.status === 'delivered').length
  const totalEarnings = orders.filter(o => o.status === 'delivered').reduce((sum, o) => sum + (Number(o.fee) || 0), 0)

  const filteredOrders = orders.filter(order => 
    order.code.toLowerCase().includes(searchTerm.toLowerCase()) || 
    order.customer_name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <main className="min-h-screen bg-[#F0FDF4] p-4 sm:p-8 font-sans">
      <div className="max-w-[1400px] mx-auto">
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 bg-white p-5 rounded-3xl shadow-sm border border-gray-100 gap-4">
          <div className="flex items-center gap-4">
            <img src="/logo.png" alt="Gmoves Logo" className="w-12 drop-shadow-sm" />
            <div>
              <h1 className="text-2xl font-extrabold text-gray-900">Command Center</h1>
              <p className="text-sm text-[#00A83E] font-bold">Live Dispatch Dashboard</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 w-full sm:w-auto flex-wrap">
            <button onClick={fetchOrders} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-gray-100 text-gray-700 px-5 py-2.5 rounded-xl hover:bg-gray-200 font-bold transition-all">
              <RefreshCw size={18} /> Sync
            </button>
            
            <div className="relative flex-1 sm:w-72">
              <input type="text" placeholder="Search code or name..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#00A83E] transition-all" />
              <BarChart3 size={18} className="absolute left-3 top-3 text-gray-400" />
            </div>

            <button onClick={handleLogout} className="flex items-center justify-center gap-2 bg-red-50 text-red-600 px-5 py-2.5 rounded-xl hover:bg-red-100 font-bold transition-all">
              <LogOut size={18} /> Logout
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="bg-blue-50 p-3 rounded-2xl text-blue-600"><BarChart3 size={24} /></div>
            <div><p className="text-xs font-bold text-gray-400 uppercase">Total Orders</p><p className="text-2xl font-extrabold text-gray-900">{totalOrders}</p></div>
          </div>
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="bg-orange-50 p-3 rounded-2xl text-[#FF7A00]"><Clock size={24} /></div>
            <div><p className="text-xs font-bold text-gray-400 uppercase">Active</p><p className="text-2xl font-extrabold text-gray-900">{activeOrders}</p></div>
          </div>
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="bg-green-50 p-3 rounded-2xl text-[#00A83E]"><TrendingUp size={24} /></div>
            <div><p className="text-xs font-bold text-gray-400 uppercase">Delivered</p><p className="text-2xl font-extrabold text-gray-900">{deliveredOrders}</p></div>
          </div>
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="bg-yellow-50 p-3 rounded-2xl text-[#FFC400]"><DollarSign size={24} /></div>
            <div><p className="text-xs font-bold text-gray-400 uppercase">Earnings</p><p className="text-2xl font-extrabold text-gray-900">₱{totalEarnings}</p></div>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 flex justify-center"><p className="animate-pulse font-bold text-gray-400">Loading orders...</p></div>
        ) : (
          <div className="bg-white rounded-3xl shadow-lg shadow-green-900/5 border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm text-gray-800 min-w-[1000px]">
                <thead className="bg-[#00A83E] text-white">
                  <tr>
                    <th className="px-6 py-5 font-bold uppercase tracking-wider text-xs">Order</th>
                    <th className="px-6 py-5 font-bold uppercase tracking-wider text-xs">Customer</th>
                    <th className="px-6 py-5 font-bold uppercase tracking-wider text-xs">Route</th>
                    <th className="px-6 py-5 font-bold uppercase tracking-wider text-xs">Status</th>
                    <th className="px-6 py-5 font-bold uppercase tracking-wider text-xs">Rider</th>
                    <th className="px-6 py-5 font-bold uppercase tracking-wider text-xs">Fee</th>
                    <th className="px-6 py-5 font-bold uppercase tracking-wider text-xs">Receipt</th>
                    <th className="px-6 py-5 font-bold uppercase tracking-wider text-xs text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#F0FDF4] transition-colors group">
                      
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Package size={16} className="text-[#00A83E]" />
                          <span className="font-extrabold text-[#00A83E] text-base">{order.code}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-gray-900">{order.customer_name}</span>
                          <span className="text-gray-500 text-xs">{order.customer_phone}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1">
                            <span className="font-medium text-gray-800 flex items-center gap-1 whitespace-nowrap">
                              <MapPin size={14} className="text-[#FF7A00]"/> {order.dropoff_address}
                            </span>
                            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.dropoff_address + ', Masbate')}`} target="_blank" rel="noreferrer" className="text-blue-500 hover:text-blue-700 ml-1">
                              <Map size={14} />
                            </a>
                          </div>
                          <span className="text-gray-500 text-[10px] uppercase font-bold ml-5">{order.area}</span>
                          
                          {order.notes && (
                            <div className="mt-1 text-xs text-[#FF7A00] bg-orange-50 px-2 py-1 rounded-md max-w-[200px] break-words cursor-help" title={order.notes}>
                              📝 {order.notes}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${getStatusStyle(order.status)}`}>
                          {order.status.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        {order.status === 'new' ? (
                          <select onChange={(e) => assignRider(order.id, e.target.value)} className="border border-gray-200 rounded-xl p-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#00A83E] font-medium" defaultValue="">
                            <option value="" disabled>Select Rider...</option>
                            {riders.map(rider => <option key={rider.id} value={rider.id}>{rider.name}</option>)}
                          </select>
                        ) : (
                          <span className="text-gray-400 text-xs font-bold uppercase flex items-center gap-1"><User size={14} /> Assigned</span>
                        )}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="relative w-24">
                          <span className="absolute left-3 top-2 text-gray-400 font-bold">₱</span>
                          <input type="number" placeholder="0" defaultValue={order.fee || ''} onBlur={(e) => updateFee(order.id, e.target.value)}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-7 p-2 text-sm text-gray-900 font-extrabold focus:outline-none focus:ring-2 focus:ring-[#00A83E] transition-all" />
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        {order.proof_url ? (
                          <a href={order.proof_url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[#00A83E] underline text-sm font-bold hover:text-[#007A2C]">
                            <Receipt size={16} /> View
                          </a>
                        ) : <span className="text-gray-300 text-xs font-bold">None</span>}
                      </td>

                      <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                        {order.status === 'assigned' && <button onClick={() => updateStatus(order.id, 'picked_up')} className="bg-purple-500 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-purple-600 transition-colors shadow-sm active:scale-95">Picked Up</button>}
                        {order.status === 'picked_up' && <button onClick={() => updateStatus(order.id, 'delivered')} className="bg-[#00A83E] text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-[#007A2C] transition-colors shadow-sm active:scale-95">Deliver</button>}
                        {order.status === 'delivered' && <span className="text-[#00A83E] font-extrabold text-xs bg-green-50 px-3 py-1.5 rounded-xl border border-green-200">Completed</span>}
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}