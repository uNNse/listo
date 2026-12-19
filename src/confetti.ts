/** Tiny dependency-free confetti burst. */
export function confetti(x = window.innerWidth / 2, y = window.innerHeight / 3) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const colors = ['#8b7bff', '#e0559e', '#f97316', '#22c55e', '#06b6d4', '#eab308']
  const layer = document.createElement('div')
  layer.className = 'confetti-layer'
  document.body.appendChild(layer)
  for (let i = 0; i < 80; i++) {
    const p = document.createElement('span')
    const angle = Math.random() * Math.PI * 2
    const dist = 120 + Math.random() * 260
    p.style.left = `${x}px`
    p.style.top = `${y}px`
    p.style.background = colors[i % colors.length]
    p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`)
    p.style.setProperty('--dy', `${Math.sin(angle) * dist + 220}px`)
    p.style.setProperty('--r', `${Math.random() * 720 - 360}deg`)
    p.style.animationDelay = `${Math.random() * 80}ms`
    layer.appendChild(p)
  }
  setTimeout(() => layer.remove(), 1600)
}
