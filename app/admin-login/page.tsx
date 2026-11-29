'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Lock, ArrowRight } from 'lucide-react'

export default function AdminLogin() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (password === process.env.ADMIN_PASSWORD) {
      document.cookie = "admin_auth=true; path=/; max-age=86400";
      router.push('/admin'); 
    } else {
      setError('Incorrect password. Please try again.');
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#F0FDF4] to-[#DCFCE7] p-4 flex justify-center items-center font-sans">
      <div className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-sm border border-gray-100 text-center">
        
        <div className="bg-green-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
          <Lock size={32} className="text-[#00A83E]" />
        </div>
        
        <h1 className="text-2xl font-extrabold text-gray-900 mb-2">Admin Access</h1>
        <p className="text-sm text-gray-500 mb-6">Enter your password to access the Command Center.</p>

        {error && <p className="text-red-500 text-sm font-bold mb-4 bg-red-50 p-2 rounded-lg">{error}</p>}

        <form onSubmit={handleLogin} className="space-y-4">
          <input 
            type="password" 
            placeholder="Password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded-xl p-4 text-center text-black font-extrabold tracking-widest focus:outline-none focus:ring-2 focus:ring-[#00A83E] transition-all"
            required
          />
          <button type="submit" className="w-full bg-[#00A83E] text-white p-4 rounded-xl font-extrabold hover:bg-[#007A2C] transition-colors flex justify-center items-center gap-2">
            Unlock Dashboard <ArrowRight size={20} />
          </button>
        </form>
      </div>
    </main>
  )
}