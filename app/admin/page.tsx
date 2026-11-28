'use client'

import { useEffect, useState } from 'react'

export default function AdminDashboard() {
  const [orders, setOrders] = useState<any[]>([])
  const [riders, setRiders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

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
    fetchOrders()
    fetchRiders()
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

  const getStatusColor = (status: string) => {
    if (status === 'new') return 'bg-yellow-100 text-yellow-800'
    if (status === 'assigned') return 'bg-blue-100 text-blue-800'
    if (status === 'picked_up') return 'bg-purple-100 text-purple-800'
    if (status === 'delivered') return 'bg-green-100 text-green-800'
    return 'bg-gray-100 text-gray-800'
  }

  return (
    <main className="min-h-screen bg-[#e8f5e9] p-8 font-sans">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8 bg-white p-4 rounded-lg shadow-sm border-l-8 border-green-600">
          <div className="flex items-center gap-4">
            <img src="/logo.png" alt="Gmoves Logo" className="w-16" />
            <h1 className="text-3xl font-extrabold text-green-700">Admin Dashboard</h1>
          </div>
          <button onClick={fetchOrders} className="bg-yellow-400 text-black px-6 py-2 rounded-md hover:bg-yellow-500 font-extrabold shadow-sm transition-colors">
            Refresh Orders
          </button>
        </div>

        {loading ? (
          <p className="text-center font-bold text-green-700">Loading orders...</p>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full text-left text-sm text-gray-800">
              <thead className="bg-green-600 text-white border-b">
                <tr>
                  <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Code</th>
                  <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Customer</th>
                  <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Drop-off</th>
                  <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Status</th>
                  <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Assign Rider</th>
                  <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Fee</th>
                  <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Receipt</th>
                  <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-green-50 transition-colors">
                    <td className="px-6 py-4 font-extrabold text-green-700 text-base">{order.code}</td>
                    <td className="px-6 py-4">
                      <span className="font-bold text-gray-800">{order.customer_name}</span><br/>
                      <span className="text-gray-500 text-xs">{order.customer_phone}</span>
                    </td>
                    <td className="px-6 py-4">
                      {order.dropoff_address}<br/>
                      <span className="text-gray-500 text-xs uppercase font-bold">{order.area}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-extrabold uppercase ${getStatusColor(order.status)}`}>
                        {order.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {order.status === 'new' ? (
                        <select 
                          onChange={(e) => assignRider(order.id, e.target.value)} 
                          className="border border-gray-300 rounded p-1 text-sm bg-white focus:outline-none focus:border-green-500 font-medium"
                          defaultValue=""
                        >
                          <option value="" disabled>Select Rider...</option>
                          {riders.map(rider => (
                            <option key={rider.id} value={rider.id}>{rider.name}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-gray-400 text-xs font-bold uppercase">Assigned</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <input 
                        type="number" 
                        placeholder="0"
                        defaultValue={order.fee || ''}
                        onBlur={(e) => updateFee(order.id, e.target.value)}
                        className="w-20 border border-gray-300 rounded p-1 text-sm text-black font-bold focus:outline-none focus:border-green-500"
                      />
                    </td>
                    <td className="px-6 py-4">
                      {order.proof_url ? (
                        <a href={order.proof_url} target="_blank" rel="noreferrer" className="text-green-600 underline text-sm font-bold hover:text-green-800">
                          View Receipt
                        </a>
                      ) : (
                        <span className="text-gray-400 text-xs">N/A</span>
                      )}
                    </td>
                    <td className="px-6 py-4 space-x-2">
                      {order.status === 'assigned' && (
                        <button onClick={() => updateStatus(order.id, 'picked_up')} className="bg-purple-500 text-white px-3 py-1 rounded text-xs font-bold hover:bg-purple-600 transition-colors">
                          Picked Up
                        </button>
                      )}
                      {order.status === 'picked_up' && (
                        <button onClick={() => updateStatus(order.id, 'delivered')} className="bg-green-500 text-white px-3 py-1 rounded text-xs font-bold hover:bg-green-600 transition-colors">
                          Delivered
                        </button>
                      )}
                      {order.status === 'delivered' && (
                        <span className="text-green-600 font-extrabold text-xs">Done ✓</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  )
}