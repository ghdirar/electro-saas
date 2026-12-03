import { useState } from 'react'
import SettingsIdentity from './SettingsIdentity'
import SettingsHours from './SettingsHours'
import SettingsDeliveryZones from './SettingsDeliveryZones'
import SettingsLegalPages from './SettingsLegalPages'
import SettingsStaff from './SettingsStaff'
import SettingsWhatsapp from './SettingsWhatsapp'

const SECTIONS = ['identite', 'horaires', 'livraison', 'legal', 'equipe', 'whatsapp'] as const
type Section = (typeof SECTIONS)[number]

const LABELS: Record<Section, string> = {
  identite: 'Identité & contact',
  horaires: 'Horaires',
  livraison: 'Livraison',
  legal: 'Pages légales',
  equipe: 'Équipe',
  whatsapp: 'Messages WhatsApp',
}

// Role is only needed to gate the "Équipe" section (owner-only invites) -
// everything else here already has owner/manager/staff RLS at the DB level.
export default function SettingsPanel({ shopId, role }: { shopId: string; role: string | undefined }) {
  const [section, setSection] = useState<Section>('identite')

  return (
    <div>
      <nav className="mb-4 flex flex-wrap gap-2 text-sm">
        {SECTIONS.map((s) => (
          <button
            key={s}
            onClick={() => setSection(s)}
            className={
              section === s
                ? 'rounded-full bg-blue-600 px-3 py-1 text-white'
                : 'rounded-full bg-slate-100 px-3 py-1 text-slate-600'
            }
          >
            {LABELS[s]}
          </button>
        ))}
      </nav>

      {section === 'identite' && <SettingsIdentity shopId={shopId} />}
      {section === 'horaires' && <SettingsHours shopId={shopId} />}
      {section === 'livraison' && <SettingsDeliveryZones shopId={shopId} />}
      {section === 'legal' && <SettingsLegalPages shopId={shopId} />}
      {section === 'equipe' && <SettingsStaff shopId={shopId} isOwner={role === 'owner'} />}
      {section === 'whatsapp' && <SettingsWhatsapp shopId={shopId} />}
    </div>
  )
}
