'use client'

import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { playAlertChime } from '@/lib/alerts'
import { MessageSquare, Send } from 'lucide-react'

type OrderMessage = {
  id: string
  order_code: string
  sender_role: 'customer' | 'rider'
  sender_label: string
  message: string
  created_at: string
}

const RIDER_QUICK_CHIPS = [
  'On the way to pickup',
  'At the store now',
  'Outside / arrived',
  'Checking item/price',
]

const CUSTOMER_QUICK_CHIPS = [
  'Okay, go ahead po',
  'Nasa gate lang po ako',
  'Pa-update po status',
  'Thank you po!',
]

export default function OrderChat({
  orderCode,
  role,
  senderLabel,
  defaultOpen = false,
}: {
  orderCode: string
  role: 'customer' | 'rider'
  senderLabel: string
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [messages, setMessages] = useState<OrderMessage[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement | null>(null)
  const initializedRef = useRef(false)
  const isOpenRef = useRef(open)

  useEffect(() => {
    isOpenRef.current = open
    if (open) {
      setUnreadCount(0)
    }
  }, [open])

  const normalizedCode = orderCode.trim().toUpperCase()
  const quickChips = role === 'rider' ? RIDER_QUICK_CHIPS : CUSTOMER_QUICK_CHIPS

  const loadMessages = async () => {
    if (!normalizedCode) return
    const { data, error } = await supabase
      .from('order_messages')
      .select('*')
      .eq('order_code', normalizedCode)
      .order('created_at', { ascending: true })

    if (!error && data) {
      setMessages(data as OrderMessage[])
      initializedRef.current = true
    }
  }

  useEffect(() => {
    initializedRef.current = false
    setUnreadCount(0)
    loadMessages()

    if (!normalizedCode) return

    const channel = supabase
      .channel(`order-chat-${normalizedCode}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'order_messages',
          filter: `order_code=eq.${normalizedCode}`,
        },
        (payload) => {
          const incoming = payload.new as OrderMessage
          setMessages((prev) => {
            if (prev.some((m) => m.id === incoming.id)) return prev
            return [...prev, incoming]
          })
          if (initializedRef.current && incoming.sender_role !== role) {
            playAlertChime()
            if (!isOpenRef.current) {
              setUnreadCount((c) => c + 1)
            }
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [normalizedCode, role])

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, open])

  const sendMessage = async (rawMsg?: string) => {
    const cleanMsg = (rawMsg !== undefined ? rawMsg : text).trim()
    if (!cleanMsg || sending || !normalizedCode) return

    setSending(true)
    if (rawMsg === undefined) setText('')

    const { error } = await supabase.from('order_messages').insert({
      order_code: normalizedCode,
      sender_role: role,
      sender_label: senderLabel || (role === 'rider' ? 'Rider' : 'Customer'),
      message: cleanMsg,
    })

    if (error && rawMsg === undefined) {
      setText(cleanMsg)
    }
    setSending(false)
  }

  return (
    <div className="border border-gray-200/90 rounded-2xl bg-gray-50/80 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between text-left bg-white hover:bg-emerald-50/40 transition-colors"
      >
        <span className="inline-flex items-center gap-2 text-xs font-extrabold text-gray-800">
          <MessageSquare size={14} className="text-[#009938]" />
          <span>Rider & Customer Chat</span>
          {unreadCount > 0 ? (
            <span className="bg-[#FF7A00] text-white text-[10px] px-2 py-0.5 rounded-full">
              {unreadCount} new
            </span>
          ) : (
            messages.length > 0 && (
              <span className="bg-emerald-100 text-[#008F35] text-[10px] px-2 py-0.5 rounded-full">
                {messages.length}
              </span>
            )
          )}
        </span>
        <span className="text-[11px] font-bold text-[#009938]">
          {open ? 'Hide' : 'Open'}
        </span>
      </button>

      {open && (
        <div className="p-3 space-y-2.5 border-t border-gray-100">
          <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
            {messages.length === 0 ? (
              <p className="text-[11px] text-gray-400 text-center py-4 font-medium">
                No messages yet. Say hi or tap a quick reply below.
              </p>
            ) : (
              messages.map((m) => {
                const isMine = m.sender_role === role
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <span className="text-[9px] font-bold text-gray-400 px-1 mb-0.5">
                      {m.sender_label}
                    </span>
                    <div
                      className={`max-w-[82%] px-3 py-2 rounded-2xl text-xs font-medium leading-snug break-words ${
                        isMine
                          ? 'bg-[#009938] text-white rounded-br-sm'
                          : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm'
                      }`}
                    >
                      {m.message}
                    </div>
                  </div>
                )
              })
            )}
            <div ref={bottomRef} />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-hide">
            {quickChips.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(chip)}
                className="shrink-0 text-[10px] font-bold bg-white hover:bg-emerald-50 text-gray-700 hover:text-[#008F35] border border-gray-200 px-2.5 py-1 rounded-full transition-colors"
              >
                {chip}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage()
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              placeholder="Type a message..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#00A83E]"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              aria-label="Send message"
              className="bg-[#009938] hover:bg-[#007F2E] disabled:opacity-50 text-white p-2 rounded-xl transition-colors shrink-0"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </div>
  )
}