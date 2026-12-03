import { useState } from 'react'
import { addToCart } from '../../lib/cart'

export default function AddToCartButton({
  shopSlug,
  productId,
  productSlug,
  name,
  variantId,
  variantLabel,
  productUnitId,
  unitPriceDa,
}: {
  shopSlug: string
  productId: string
  productSlug: string
  name: string
  variantId: string | null
  variantLabel: string | null
  productUnitId: string | null
  unitPriceDa: number
}) {
  const [added, setAdded] = useState(false)

  function handleClick() {
    addToCart(shopSlug, {
      productId,
      productSlug,
      name,
      variantId,
      productUnitId,
      variantLabel,
      quantity: 1,
      unitPriceDa,
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 1500)
  }

  return (
    <button
      onClick={handleClick}
      className="rounded-md bg-blue-600 px-5 py-3 text-sm font-medium text-white"
    >
      {added ? 'Ajouté ✓' : 'Ajouter au panier'}
    </button>
  )
}
