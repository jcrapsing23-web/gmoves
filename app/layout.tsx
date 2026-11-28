import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ 
  subsets: ['latin'],
  variable: '--font-inter',
})

export const metadata = {
  title: 'Gmoves Delivery',
  description: 'Fast and reliable delivery in Masbate.',
}

export const viewport = {
  themeColor: '#00A83E',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      {/* Added overscroll-none and a solid green background to fix the black space */}
      <body className={`${inter.className} bg-[#F0FDF4] overscroll-none text-[#111827] antialiased`}>
        {children}
      </body>
    </html>
  )
}