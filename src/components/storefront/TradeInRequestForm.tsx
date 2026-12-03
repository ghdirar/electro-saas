import { useState } from 'react'
import { supabase } from '../../lib/supabase/client'
import { isValidAlgerianMobile } from '../../lib/phone'
import { compressImage } from '../../lib/imageCompress'

type ProductOption = { id: string; name: string }

export default function TradeInRequestForm({ shopId, shopSlug }: { shopId: string; shopSlug: string }) {
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [brand, setBrand] = useState('')
  const [model, setModel] = useState('')
  const [storageGb, setStorageGb] = useState('')
  const [deviceCondition, setDeviceCondition] = useState('bon')
  const [batteryHealth, setBatteryHealth] = useState('')
  const [accessories, setAccessories] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [honeypot, setHoneypot] = useState('')
  const [productSearch, setProductSearch] = useState('')
  const [productOptions, setProductOptions] = useState<ProductOption[]>([])
  const [desiredProduct, setDesiredProduct] = useState<ProductOption | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [trackingToken, setTrackingToken] = useState<string | null>(null)

  async function searchProducts(query: string) {
    setProductSearch(query)
    setDesiredProduct(null)
    if (query.trim().length < 2) {
      setProductOptions([])
      return
    }
    const { data } = await supabase.rpc('public_list_products', {
      p_shop_id: shopId,
      p_search: query,
    })
    setProductOptions((data ?? []).slice(0, 6).map((p) => ({ id: p.id, name: p.name })))
  }

  function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []).slice(0, 5)
    setFiles(selected)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (honeypot) return // bot filled the hidden field
    setError(null)

    if (!isValidAlgerianMobile(customerPhone)) {
      setError('Le numéro de téléphone doit être un numéro algérien valide (ex: 0550111222).')
      return
    }

    setSubmitting(true)
    try {
      const requestId = crypto.randomUUID()
      const photoPaths: string[] = []

      for (let i = 0; i < files.length; i++) {
        const compressed = await compressImage(files[i])
        const path = `${shopId}/${requestId}/${i}.jpg`
        const { error: uploadError } = await supabase.storage
          .from('trade-in-photos')
          .upload(path, compressed, { contentType: 'image/jpeg' })
        if (uploadError) throw new Error(uploadError.message)
        photoPaths.push(path)
      }

      const { data, error: rpcError } = await supabase.rpc('public_create_trade_in_request', {
        p_shop_id: shopId,
        p_request_id: requestId,
        p_customer_name: customerName,
        p_customer_phone: customerPhone,
        p_brand: brand,
        p_model: model,
        p_device_condition: deviceCondition,
        p_accessories: accessories,
        p_photo_paths: photoPaths,
        ...(storageGb ? { p_storage_gb: parseInt(storageGb, 10) } : {}),
        ...(batteryHealth ? { p_battery_health_pct: parseInt(batteryHealth, 10) } : {}),
        ...(desiredProduct ? { p_desired_product_id: desiredProduct.id } : {}),
      })
      if (rpcError) throw new Error(rpcError.message)

      setTrackingToken(data?.[0]?.token ?? null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.')
    } finally {
      setSubmitting(false)
    }
  }

  if (trackingToken) {
    return (
      <div className="rounded-md border border-green-200 bg-green-50 p-4 text-sm">
        <p className="mb-2 font-medium">Votre demande de reprise a bien été envoyée.</p>
        <p>
          Suivez son statut ici :{' '}
          <a href={`/s/${shopSlug}/reprise/${trackingToken}`} className="text-blue-600 underline">
            /s/{shopSlug}/reprise/{trackingToken}
          </a>
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />

      <div>
        <label htmlFor="trade-in-name" className="block text-sm font-medium">Nom</label>
        <input
          id="trade-in-name"
          required
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label htmlFor="trade-in-phone" className="block text-sm font-medium">Téléphone</label>
        <input
          id="trade-in-phone"
          required
          value={customerPhone}
          onChange={(e) => setCustomerPhone(e.target.value)}
          placeholder="0550111222"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="trade-in-brand" className="block text-sm font-medium">Marque</label>
          <input
            id="trade-in-brand"
            required
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="trade-in-model" className="block text-sm font-medium">Modèle</label>
          <input
            id="trade-in-model"
            required
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label htmlFor="trade-in-storage" className="block text-sm font-medium">Stockage (Go)</label>
          <input
            id="trade-in-storage"
            type="number"
            value={storageGb}
            onChange={(e) => setStorageGb(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="trade-in-condition" className="block text-sm font-medium">État</label>
          <select
            id="trade-in-condition"
            value={deviceCondition}
            onChange={(e) => setDeviceCondition(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="excellent">Excellent</option>
            <option value="bon">Bon</option>
            <option value="moyen">Moyen</option>
            <option value="mauvais">Mauvais</option>
          </select>
        </div>
        <div>
          <label htmlFor="trade-in-battery" className="block text-sm font-medium">Batterie (%)</label>
          <input
            id="trade-in-battery"
            type="number"
            min={0}
            max={100}
            value={batteryHealth}
            onChange={(e) => setBatteryHealth(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>
      <div>
        <label htmlFor="trade-in-accessories" className="block text-sm font-medium">Accessoires inclus</label>
        <input
          id="trade-in-accessories"
          value={accessories}
          onChange={(e) => setAccessories(e.target.value)}
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label htmlFor="trade-in-product" className="block text-sm font-medium">Produit souhaité (optionnel)</label>
        <input
          id="trade-in-product"
          value={desiredProduct ? desiredProduct.name : productSearch}
          onChange={(e) => searchProducts(e.target.value)}
          placeholder="Rechercher un produit du magasin…"
          className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
        {productOptions.length > 0 && !desiredProduct && (
          <div className="mt-1 rounded-md border border-slate-200 bg-white text-sm shadow-sm">
            {productOptions.map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => {
                  setDesiredProduct(p)
                  setProductOptions([])
                }}
                className="block w-full px-2 py-1 text-left hover:bg-slate-50"
              >
                {p.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium">Photos (jusqu'à 5)</label>
        <input type="file" accept="image/*" multiple onChange={handleFiles} className="mt-1 text-sm" />
        {files.length > 0 && <p className="mt-1 text-xs text-slate-400">{files.length} photo(s) sélectionnée(s)</p>}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {submitting ? 'Envoi…' : 'Envoyer ma demande'}
      </button>
    </form>
  )
}
