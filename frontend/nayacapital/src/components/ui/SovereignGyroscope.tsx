import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'

/**
 * Hand-crafted interactive 3D-projected Emerald & Sovereign Gold Gyroscope Sculpture.
 * Directly honors NayaCapital's signature orbital centerpiece with smooth 60fps specular canvas rendering,
 * mouse-reactive parallax tilt, and live Pakistani city micro-ticket pulse cards.
 */
export function SovereignGyroscope() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const mouseRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId = 0
    let t = 0

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const size = 440
      canvas.width = size * dpr
      canvas.height = size * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    const drawTorusRing = (
      cx: number,
      cy: number,
      radius: number,
      tiltX: number,
      tiltY: number,
      rotZ: number,
      strokeMain: string,
      strokeHighlight: string,
      thickness: number
    ) => {
      const steps = 110
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(rotZ)

      for (let pass = 0; pass < 2; pass++) {
        ctx.beginPath()
        for (let i = 0; i <= steps; i++) {
          const theta = (i / steps) * Math.PI * 2
          const x3 = Math.cos(theta) * radius
          const y3 = Math.sin(theta) * radius * Math.cos(tiltX)
          const z3 = Math.sin(theta) * radius * Math.sin(tiltX)
          const xFinal = x3 * Math.cos(tiltY) + z3 * Math.sin(tiltY)
          const yFinal = y3
          if (i === 0) ctx.moveTo(xFinal, yFinal)
          else ctx.lineTo(xFinal, yFinal)
        }
        if (pass === 0) {
          ctx.strokeStyle = strokeMain
          ctx.lineWidth = thickness
          ctx.shadowColor = 'rgba(21, 128, 61, 0.25)'
          ctx.shadowBlur = 14
          ctx.stroke()
        } else {
          ctx.strokeStyle = strokeHighlight
          ctx.lineWidth = Math.max(2, thickness * 0.28)
          ctx.shadowBlur = 0
          ctx.stroke()
        }
      }
      ctx.restore()
    }

    const render = () => {
      t += 0.012
      const W = 440
      const H = 440
      const cx = W / 2 + mouseRef.current.x * 10
      const cy = H / 2 + mouseRef.current.y * 10

      ctx.clearRect(0, 0, W, H)

      // Ambient warm halo
      const halo = ctx.createRadialGradient(cx, cy, 18, cx, cy, 200)
      halo.addColorStop(0, 'rgba(250, 204, 21, 0.28)')
      halo.addColorStop(0.45, 'rgba(34, 197, 94, 0.12)')
      halo.addColorStop(1, 'rgba(34, 197, 94, 0)')
      ctx.fillStyle = halo
      ctx.beginPath()
      ctx.arc(cx, cy, 200, 0, Math.PI * 2)
      ctx.fill()

      // Subtle outer precision compass hairlines
      ctx.strokeStyle = 'rgba(22, 163, 74, 0.14)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(cx, cy, 192, 0, Math.PI * 2)
      ctx.stroke()

      // Ring 1 — Outer Gold-Emerald Gimbal
      drawTorusRing(
        cx,
        cy,
        152,
        0.38 + mouseRef.current.y * 0.2,
        t * 0.45,
        0.25,
        '#16A34A',
        '#FACC15',
        13
      )

      // Ring 2 — Counter-Rotating Deep Emerald Meridian
      drawTorusRing(
        cx,
        cy,
        132,
        1.12,
        -t * 0.62 + mouseRef.current.x * 0.3,
        -0.52,
        '#15803D',
        '#86EFAC',
        11
      )

      // Ring 3 — Inner Sovereign Gold Gimbal
      drawTorusRing(
        cx,
        cy,
        98,
        0.78,
        t * 0.85,
        0.95,
        '#CA8A04',
        '#FEF08A',
        8
      )

      // Central Sovereign Gold Nucleus Sphere (with 3D specular highlight)
      const sphereR = 54 + Math.sin(t * 2) * 1.5
      const sphereGrad = ctx.createRadialGradient(
        cx - sphereR * 0.32,
        cy - sphereR * 0.35,
        6,
        cx,
        cy,
        sphereR
      )
      sphereGrad.addColorStop(0, '#FEF9C3')
      sphereGrad.addColorStop(0.32, '#FACC15')
      sphereGrad.addColorStop(0.78, '#CA8A04')
      sphereGrad.addColorStop(1, '#854D0E')

      ctx.save()
      ctx.shadowColor = 'rgba(234, 179, 8, 0.42)'
      ctx.shadowBlur = 28
      ctx.fillStyle = sphereGrad
      ctx.beginPath()
      ctx.arc(cx, cy, sphereR, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      // Orbiting satellite nodes representing live Pakistani syndicate hubs
      for (let k = 0; k < 4; k++) {
        const ang = t * 0.9 + (k * Math.PI) / 2
        const ox = cx + Math.cos(ang) * 152
        const oy = cy + Math.sin(ang) * 95
        ctx.fillStyle = k % 2 === 0 ? '#16A34A' : '#FACC15'
        ctx.beginPath()
        ctx.arc(ox, oy, 5.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#FFFFFF'
        ctx.lineWidth = 2
        ctx.stroke()
      }

      animId = requestAnimationFrame(render)
    }

    render()
    return () => cancelAnimationFrame(animId)
  }, [])

  return (
    <div
      className="relative mx-auto flex h-[390px] w-full max-w-[460px] items-center justify-center sm:h-[440px]"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        mouseRef.current = {
          x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
          y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
        }
      }}
      onMouseLeave={() => {
        mouseRef.current = { x: 0, y: 0 }
      }}
    >
      <canvas ref={canvasRef} className="h-[380px] w-[380px] sm:h-[440px] sm:w-[440px]" />

      {/* Floating Human-Crafted Live Activity Pills */}
      <motion.div
        initial={false}
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -left-2 top-8 rounded-2xl border border-[#86EFAC] bg-white px-3.5 py-2.5 shadow-lg shadow-[#052E16]/12 sm:left-0"
      >
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A] ring-4 ring-[#DCFCE7]" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#15803D]">
            Raast Escrow Live
          </span>
        </div>
        <p className="mt-0.5 num-mono text-xs font-bold text-[#0A0F0D]">
          Rs 500 Micro-Ticket · ZaraiSense
        </p>
      </motion.div>

      <motion.div
        initial={false}
        animate={{ y: [0, 6, 0] }}
        transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -right-1 bottom-8 rounded-2xl border border-[#FACC15] bg-[#052E16] px-3.5 py-2.5 text-white shadow-xl sm:right-0"
      >
        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#FACC15]">
          NIC Cohort + Sentinel AI
        </p>
        <p className="mt-0.5 text-xs font-medium text-[#ECFDF5]">
          Dual-Key Meezan Escrow Protected
        </p>
      </motion.div>
    </div>
  )
}
