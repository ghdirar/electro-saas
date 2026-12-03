// Fills a shop-customized WhatsApp message template (from
// shops.whatsapp_templates) with {{placeholder}} values, falling back to the
// component's own hardcoded French default when the shop hasn't set one.
export function fillTemplate(template: string | null | undefined, fallback: string, vars: Record<string, string>): string {
  const base = template?.trim() ? template : fallback
  return base.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? '')
}
