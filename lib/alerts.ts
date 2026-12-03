export function playAlertChime() {
  if (typeof window === 'undefined') return

  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
    if (!AudioCtx) return

    const ctx = new AudioCtx()
    const now = ctx.currentTime

    const notes = [587.33, 880] // D5 -> A5 pleasant two-tone chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.14)

      gain.gain.setValueAtTime(0.001, now + idx * 0.14)
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.14 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.32)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(now + idx * 0.14)
      osc.stop(now + idx * 0.14 + 0.34)
    })

    setTimeout(() => {
      ctx.close().catch(() => {})
    }, 900)
  } catch {
    // Ignore audio autoplay blocks until user interacts with page
  }
}

export async function requestBrowserAlertPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported'
  }
  if (Notification.permission === 'granted') {
    return 'granted'
  }
  return await Notification.requestPermission()
}

export function showBrowserAlert(title: string, body: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return
  if (Notification.permission !== 'granted') return

  try {
    new Notification(title, {
      body,
      icon: '/logo.png',
    })
  } catch {
    // Ignore if browser/PWA blocks notification constructor
  }
}