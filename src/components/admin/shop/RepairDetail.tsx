import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../../../lib/supabase/client'
import type { Database } from '../../../lib/database.types'
import RepairLabel from './RepairLabel'
import { fillTemplate } from '../../../lib/whatsappTemplate'

type Repair = Database['public']['Tables']['repair_tickets']['Row'] & {
  customers: { name: string; phone: string } | null
  shops: { name: string; slug: string; whatsapp_templates: Record<string, string> | null } | null
}
type RepairStatus = Database['public']['Enums']['repair_status']
type RepairPart = Database['public']['Tables']['repair_parts']['Row']
type Technician = { user_id: string; email: string }

type ProductForParts = {
  id: string
  name: string
  product_variants: { id: string; storage_gb: number | null; ram_gb: number | null; color: string | null; price_da: number; stock_quantity: number }[]
}

const STATUS_LABELS: Record<RepairStatus, string> = {
  recu: 'Reçu',
  diagnostic: 'Diagnostic',
  devis_envoye: 'Devis envoyé',
  accepte: 'Accepté',
  en_reparation: 'En réparation',
  pret: 'Prêt',
  remis: 'Remis',
  annule: 'Annulé',
}

const STATUSES = Object.keys(STATUS_LABELS) as RepairStatus[]

export default function RepairDetail({
  shopId,
  repairId,
  onBack,
}: {
  shopId: string
  repairId: string
  onBack: () => void
}) {
  const [repair, setRepair] = useState<Repair | null>(null)
  const [parts, setParts] = useState<RepairPart[]>([])
  const [technicians, setTechnicians] = useState<Technician[]>([])
  const [products, setProducts] = useState<ProductForParts[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [showLabel, setShowLabel] = useState(false)

  const [status, setStatus] = useState<RepairStatus>('recu')
  const [imei, setImei] = useState('')
  const [deviceLocked, setDeviceLocked] = useState(false)
  const [accessoriesLeft, setAccessoriesLeft] = useState('')
  const [conditionOnArrival, setConditionOnArrival] = useState('')
  const [diagnostic, setDiagnostic] = useState('')
  const [quoteDa, setQuoteDa] = useState('')
  const [depositDa, setDepositDa] = useState('')
  const [assignedTechnicianId, setAssignedTechnicianId] = useState('')

  const [partSearch, setPartSearch] = useState('')
  const [partName, setPartName] = useState('')
  const [partCost, setPartCost] = useState('')
  const [partQuantity, setPartQuantity] = useState('1')
  const [partVariantId, setPartVariantId] = useState<string | null>(null)
  const [partError, setPartError] = useState<string | null>(null)

  async function load() {
    const [{ data, error: fetchError }, { data: partsData }, { data: techData }, { data: productsData }] =
      await Promise.all([
        supabase
          .from('repair_tickets')
          .select('*, customers(name, phone), shops(name, slug, whatsapp_templates)')
          .eq('id', repairId)
          .single(),
        supabase.from('repair_parts').select('*').eq('repair_ticket_id', repairId),
        supabase.rpc('shop_list_technicians', { p_shop_id: shopId }),
        supabase.from('products').select('id, name, product_variants(*)').eq('shop_id', shopId).order('name'),
      ])
    if (fetchError) setError(fetchError.message)
    const row = data as Repair | null
    setRepair(row)
    setParts(partsData ?? [])
    setTechnicians(techData ?? [])
    setProducts((productsData as ProductForParts[]) ?? [])

    if (row) {
      setStatus(row.status)
      setImei(row.imei ?? '')
      setDeviceLocked(row.device_locked)
      setAccessoriesLeft(row.accessories_left ?? '')
      setConditionOnArrival(row.condition_on_arrival ?? '')
      setDiagnostic(row.diagnostic ?? '')
      setQuoteDa(row.quote_da != null ? String(row.quote_da) : '')
      setDepositDa(row.deposit_da != null ? String(row.deposit_da) : '')
      setAssignedTechnicianId(row.assigned_technician_id ?? '')
    }
  }

  useEffect(() => {
    load()
  }, [repairId])

  const filteredProducts = useMemo(() => {
    const q = partSearch.trim().toLowerCase()
    if (!q) return []
    return products.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 6)
  }, [partSearch, products])

  async function save() {
    setSaving(true)
    setError(null)
    const { error: updateError } = await supabase
      .from('repair_tickets')
      .update({
        status,
        imei: imei || null,
        device_locked: deviceLocked,
        accessories_left: accessoriesLeft || null,
        condition_on_arrival: conditionOnArrival || null,
        diagnostic: diagnostic || null,
        quote_da: quoteDa ? parseInt(quoteDa, 10) : null,
        deposit_da: depositDa ? parseInt(depositDa, 10) : null,
        assigned_technician_id: assignedTechnicianId || null,
      })
      .eq('id', repairId)
    setSaving(false)
    if (updateError) setError(updateError.message)
    else load()
  }

  async function addPart(variantId: string | null, priceHint?: number) {
    setPartError(null)
    if (!partName.trim()) {
      setPartError('Le nom de la pièce est requis.')
      return
    }
    const { error: rpcError } = await supabase.rpc('shop_add_repair_part', {
      p_repair_ticket_id: repairId,
      p_name: partName,
      p_quantity: parseInt(partQuantity, 10) || 1,
      p_unit_cost_da: partCost ? parseInt(partCost, 10) : (priceHint ?? 0),
      ...(variantId ? { p_variant_id: variantId } : {}),
    })
    if (rpcError) {
      setPartError(rpcError.message)
      return
    }
    setPartName('')
    setPartCost('')
    setPartQuantity('1')
    setPartSearch('')
    setPartVariantId(null)
    load()
  }

  async function removePart(partId: string) {
    if (!window.confirm('Retirer cette pièce ?')) return
    await supabase.from('repair_parts').delete().eq('id', partId)
    load()
  }

  if (showLabel && repair) {
    return (
      <RepairLabel
        shopName={repair.shops?.name ?? ''}
        shopSlug={repair.shops?.slug ?? ''}
        token={repair.token}
        deviceBrand={repair.device_brand}
        deviceModel={repair.device_model}
        customerName={repair.customers?.name ?? ''}
        onClose={() => setShowLabel(false)}
      />
    )
  }

  if (!repair) {
    return (
      <div>
        <button onClick={onBack} className="mb-3 text-sm text-blue-600 underline">
          ← Retour
        </button>
        {error ? <p className="text-sm text-red-600">{error}</p> : <p className="text-sm text-slate-400">Chargement…</p>}
      </div>
    )
  }

  const partsTotal = parts.reduce((sum, p) => sum + p.unit_cost_da * p.quantity, 0)
  const whatsappReadyUrl = repair.customers?.phone
    ? `https://wa.me/${repair.customers.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
        fillTemplate(
          repair.shops?.whatsapp_templates?.repair_ready,
          `Bonjour {{nom}}, votre {{appareil}} est réparé et prêt à être récupéré.`,
          { nom: repair.customers.name, appareil: `${repair.device_brand} ${repair.device_model}` },
        ),
      )}`
    : null

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <button onClick={onBack} className="text-sm text-blue-600 underline">
          ← Retour
        </button>
        <button onClick={() => setShowLabel(true)} className="text-sm text-slate-600 underline">
          Étiquette (QR)
        </button>
        {whatsappReadyUrl && (
          <a href={whatsappReadyUrl} target="_blank" rel="noopener" className="text-sm text-green-700 underline">
            WhatsApp « Votre appareil est prêt »
          </a>
        )}
      </div>

      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

      <div className="mb-4 rounded-lg border border-slate-200 p-4 text-sm">
        <h3 className="font-bold">
          {repair.device_brand} {repair.device_model}
        </h3>
        <p className="text-slate-500">
          {repair.customers?.name} — {repair.customers?.phone}
        </p>
        <p className="mt-2">{repair.issue_description}</p>
        {repair.requested_date && (
          <p className="mt-1 text-xs text-slate-400">
            Date souhaitée : {new Date(repair.requested_date).toLocaleDateString('fr-DZ')}
          </p>
        )}
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium">Statut</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as RepairStatus)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium">Technicien assigné</label>
          <select
            value={assignedTechnicianId}
            onChange={(e) => setAssignedTechnicianId(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Aucun</option>
            {technicians.map((t) => (
              <option key={t.user_id} value={t.user_id}>
                {t.email}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium">IMEI</label>
          <input
            value={imei}
            onChange={(e) => setImei(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex items-end gap-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={deviceLocked} onChange={(e) => setDeviceLocked(e.target.checked)} />
            Appareil verrouillé (code non stocké)
          </label>
        </div>
        <div>
          <label className="block text-sm font-medium">Accessoires laissés</label>
          <input
            value={accessoriesLeft}
            onChange={(e) => setAccessoriesLeft(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">État à la réception</label>
          <input
            value={conditionOnArrival}
            onChange={(e) => setConditionOnArrival(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="col-span-2">
          <label className="block text-sm font-medium">Diagnostic</label>
          <textarea
            value={diagnostic}
            onChange={(e) => setDiagnostic(e.target.value)}
            rows={2}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Devis (DA)</label>
          <input
            type="number"
            value={quoteDa}
            onChange={(e) => setQuoteDa(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Acompte reçu (DA, espèces)</label>
          <input
            type="number"
            value={depositDa}
            onChange={(e) => setDepositDa(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <button
        onClick={save}
        disabled={saving}
        className="mb-6 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {saving ? 'Enregistrement…' : 'Enregistrer'}
      </button>

      <h4 className="mb-2 font-semibold">Pièces utilisées</h4>
      <table className="mb-3 w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th className="py-1">Pièce</th>
            <th>Qté</th>
            <th>Coût</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {parts.map((p) => (
            <tr key={p.id} className="border-b border-slate-100">
              <td className="py-1">{p.name}</td>
              <td>{p.quantity}</td>
              <td>{p.unit_cost_da * p.quantity} DA</td>
              <td>
                <button onClick={() => removePart(p.id)} className="text-sm text-red-600 underline">
                  Retirer
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mb-4 text-sm font-medium">Total pièces : {partsTotal} DA</p>

      <div className="mb-6 rounded-md border border-slate-200 p-3">
        <p className="mb-2 text-sm font-medium">Ajouter une pièce</p>
        {partError && <p className="mb-2 text-sm text-red-600">{partError}</p>}
        <input
          value={partSearch}
          onChange={(e) => setPartSearch(e.target.value)}
          placeholder="Chercher une pièce dans le stock du magasin (optionnel)…"
          className="mb-2 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
        {filteredProducts.length > 0 && (
          <div className="mb-2 rounded-md border border-slate-200 bg-white text-sm">
            {filteredProducts.map((p) =>
              p.product_variants
                .filter((v) => v.stock_quantity > 0)
                .map((v) => (
                  <button
                    key={v.id}
                    onClick={() => {
                      setPartName(p.name)
                      setPartCost(String(v.price_da))
                      setPartVariantId(v.id)
                      setPartSearch('')
                    }}
                    className="block w-full px-2 py-1 text-left hover:bg-slate-50"
                  >
                    {p.name} — {v.price_da} DA ({v.stock_quantity} dispo)
                  </button>
                )),
            )}
          </div>
        )}
        <div className="grid grid-cols-3 gap-2">
          <input
            value={partName}
            onChange={(e) => {
              setPartName(e.target.value)
              setPartVariantId(null)
            }}
            placeholder="Nom de la pièce"
            className="rounded-md border border-slate-300 px-2 py-1 text-sm"
          />
          <input
            type="number"
            min={1}
            value={partQuantity}
            onChange={(e) => setPartQuantity(e.target.value)}
            placeholder="Qté"
            className="rounded-md border border-slate-300 px-2 py-1 text-sm"
          />
          <input
            type="number"
            min={0}
            value={partCost}
            onChange={(e) => setPartCost(e.target.value)}
            placeholder="Coût unitaire (DA)"
            className="rounded-md border border-slate-300 px-2 py-1 text-sm"
          />
        </div>
        <button
          onClick={() => addPart(partVariantId)}
          className="mt-2 rounded-md bg-slate-800 px-3 py-1.5 text-sm text-white"
        >
          Ajouter
        </button>
      </div>
    </div>
  )
}
