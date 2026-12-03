export type CartItem = {
  productId: string
  productSlug: string
  name: string
  variantId: string | null
  productUnitId: string | null
  quantity: number
  unitPriceDa: number
  variantLabel: string | null
}

function storageKey(shopSlug: string): string {
  return `electro-saas:cart:${shopSlug}`
}

function read(shopSlug: string): CartItem[] {
  try {
    const raw = window.localStorage.getItem(storageKey(shopSlug))
    return raw ? (JSON.parse(raw) as CartItem[]) : []
  } catch {
    return []
  }
}

function write(shopSlug: string, items: CartItem[]) {
  try {
    window.localStorage.setItem(storageKey(shopSlug), JSON.stringify(items))
  } catch {
    // Storage unavailable (private mode, blocked, etc.) - the cart just
    // won't persist across reloads; nothing else to do about it here.
  }
}

function lineKey(item: Pick<CartItem, 'variantId' | 'productUnitId'>): string {
  return item.variantId ?? item.productUnitId ?? ''
}

export function getCart(shopSlug: string): CartItem[] {
  return read(shopSlug)
}

export function addToCart(shopSlug: string, item: CartItem): CartItem[] {
  const items = read(shopSlug)
  const existing = items.find((i) => lineKey(i) === lineKey(item))
  if (existing && item.variantId) {
    existing.quantity += item.quantity
  } else {
    items.push(item)
  }
  write(shopSlug, items)
  return items
}

export function updateQuantity(shopSlug: string, key: string, quantity: number): CartItem[] {
  let items = read(shopSlug)
  if (quantity <= 0) {
    items = items.filter((i) => lineKey(i) !== key)
  } else {
    items = items.map((i) => (lineKey(i) === key ? { ...i, quantity } : i))
  }
  write(shopSlug, items)
  return items
}

export function removeFromCart(shopSlug: string, key: string): CartItem[] {
  return updateQuantity(shopSlug, key, 0)
}

export function clearCart(shopSlug: string) {
  write(shopSlug, [])
}

export function cartTotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.unitPriceDa * i.quantity, 0)
}
