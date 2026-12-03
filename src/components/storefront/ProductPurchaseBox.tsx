import { useState } from 'react'
import AddToCartButton from './AddToCartButton'

type Variant = {
  id: string
  storage_gb: number | null
  ram_gb: number | null
  color: string | null
  price_da: number
  in_stock: boolean
}

type AvailableUnit = {
  id: string
  grade: 'A' | 'B' | 'C' | null
  battery_health_pct: number | null
  sale_price_da: number
}

function variantLabel(v: Variant): string {
  return [v.storage_gb && `${v.storage_gb} Go`, v.ram_gb && `${v.ram_gb} Go RAM`, v.color]
    .filter(Boolean)
    .join(' · ')
}

function unitLabel(u: AvailableUnit): string {
  return [u.grade && `Grade ${u.grade}`, u.battery_health_pct !== null && `Batterie ${u.battery_health_pct}%`]
    .filter(Boolean)
    .join(' · ')
}

/** Lets the visitor pick a variant or a specific second-hand unit before adding to cart. */
export default function ProductPurchaseBox({
  shopSlug,
  productId,
  productSlug,
  name,
  variants,
  availableUnits,
}: {
  shopSlug: string
  productId: string
  productSlug: string
  name: string
  variants: Variant[]
  availableUnits: AvailableUnit[]
}) {
  const inStockVariants = variants.filter((v) => v.in_stock)
  const [selectedVariantId, setSelectedVariantId] = useState(inStockVariants[0]?.id ?? '')
  const [selectedUnitId, setSelectedUnitId] = useState(availableUnits[0]?.id ?? '')

  if (variants.length > 0) {
    if (inStockVariants.length === 0) {
      return <p className="mt-4 text-sm font-medium text-red-600">Rupture de stock.</p>
    }
    const selected = variants.find((v) => v.id === selectedVariantId) ?? inStockVariants[0]
    return (
      <div className="mt-4">
        <select
          aria-label="Variante"
          value={selectedVariantId}
          onChange={(e) => setSelectedVariantId(e.target.value)}
          className="mb-3 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          {inStockVariants.map((v) => (
            <option key={v.id} value={v.id}>
              {variantLabel(v)} — {v.price_da} DA
            </option>
          ))}
        </select>
        <AddToCartButton
          shopSlug={shopSlug}
          productId={productId}
          productSlug={productSlug}
          name={name}
          variantId={selected.id}
          variantLabel={variantLabel(selected)}
          productUnitId={null}
          unitPriceDa={selected.price_da}
        />
      </div>
    )
  }

  if (availableUnits.length === 0) {
    return <p className="mt-4 text-sm font-medium text-red-600">Rupture de stock.</p>
  }

  const selectedUnit = availableUnits.find((u) => u.id === selectedUnitId) ?? availableUnits[0]

  return (
    <div className="mt-4">
      {availableUnits.length > 1 && (
        <select
          aria-label="Unité"
          value={selectedUnitId}
          onChange={(e) => setSelectedUnitId(e.target.value)}
          className="mb-3 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          {availableUnits.map((u) => (
            <option key={u.id} value={u.id}>
              {unitLabel(u) || 'Unité'} — {u.sale_price_da} DA
            </option>
          ))}
        </select>
      )}
      <AddToCartButton
        shopSlug={shopSlug}
        productId={productId}
        productSlug={productSlug}
        name={name}
        variantId={null}
        variantLabel={unitLabel(selectedUnit) || null}
        productUnitId={selectedUnit.id}
        unitPriceDa={selectedUnit.sale_price_da}
      />
    </div>
  )
}
