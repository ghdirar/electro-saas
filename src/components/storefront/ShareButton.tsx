import { useState } from 'react'

// Copies the product link and gives a prefilled share text for
// Instagram/WhatsApp (clipboard-only - Instagram has no public share-intent
// URL, so "share" there means paste the caption the merchant already copied).
export default function ShareButton({ url, text }: { url: string; text: string }) {
  const [copied, setCopied] = useState(false)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`

  return (
    <div className="mt-3 flex items-center justify-center gap-4 text-sm">
      <button onClick={copyLink} className="text-blue-600 underline">
        {copied ? 'Lien copié !' : 'Copier le lien'}
      </button>
      <a href={whatsappShareUrl} target="_blank" rel="noopener" className="text-green-700 underline">
        Partager sur WhatsApp
      </a>
    </div>
  )
}
