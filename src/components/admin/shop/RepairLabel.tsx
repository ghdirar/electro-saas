import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'

// A printable drop-off label with a QR code linking to the public tracking
// page - the same window.print() + @media print approach as the counter
// sale receipt (Phase 9), no PDF dependency needed for a single page.
export default function RepairLabel({
  shopName,
  shopSlug,
  token,
  deviceBrand,
  deviceModel,
  customerName,
  onClose,
}: {
  shopName: string
  shopSlug: string
  token: string
  deviceBrand: string
  deviceModel: string
  customerName: string
  onClose: () => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [trackingUrl, setTrackingUrl] = useState('')

  useEffect(() => {
    const url = `${window.location.origin}/s/${shopSlug}/reparation/${token}`
    setTrackingUrl(url)
    if (canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, url, { width: 160 })
    }
  }, [shopSlug, token])

  return (
    <div>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .label-print, .label-print * { visibility: visible; }
          .label-print { position: absolute; top: 0; left: 0; width: 100%; }
          .no-print { display: none; }
        }
      `}</style>

      <div className="no-print mb-3 flex gap-2">
        <button onClick={onClose} className="text-sm text-slate-500 underline">
          ← Retour
        </button>
        <button
          onClick={() => window.print()}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white"
        >
          Imprimer l'étiquette
        </button>
      </div>

      <div className="label-print mx-auto max-w-xs rounded-lg border border-slate-200 p-4 text-sm">
        <p className="mb-1 font-bold">{shopName}</p>
        <p className="mb-1">{customerName}</p>
        <p className="mb-2">
          {deviceBrand} {deviceModel}
        </p>
        <canvas ref={canvasRef} />
        <p className="mt-2 break-all text-xs text-slate-400">{trackingUrl}</p>
      </div>
    </div>
  )
}
