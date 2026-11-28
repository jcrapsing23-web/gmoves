import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ 
  subsets: ['latin'],
  variable: '--font-inter',
})

export const metadata = {
  title: 'Gmoves Delivery',
  description: 'Fast and reliable delivery in Masbate.',
  manifest: '/manifest.json',
  themeColor: '#00A83E',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-[#F0FDF4] text-[#111827] antialiased`}>
        {children}
      </body>
    </html>
  )
}