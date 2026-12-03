#!/usr/bin/env node
// Load test (spec requirement, Phase 13): 50 concurrent orders on the same
// product must never oversell. This deliberately goes through the real
// PostgREST path (public_create_order via @supabase/supabase-js), not a
// direct DB connection, because the guarantee being tested is the guarded
// UPDATE under real concurrent HTTP requests - a single pgTAP transaction
// can't exercise that (see supabase/tests/database/05_orders.sql for the
// equivalent logical test, which runs sequentially in one transaction).
//
// Always targets the LOCAL Supabase stack (127.0.0.1:54331) with its
// well-known local demo keys, regardless of .env.local - this must never
// run against production. Usage: npm run load-test (after `npm run db:reset`).
import { createClient } from '@supabase/supabase-js'
import { execFileSync } from 'node:child_process'

const LOCAL_URL = 'http://127.0.0.1:54331'
const LOCAL_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0'
const DB_URL = 'postgresql://postgres:postgres@127.0.0.1:54332/postgres'

const CONCURRENT_REQUESTS = 50
const INITIAL_STOCK = 20

const SHOP_ID = '00000000-0000-0000-0000-00000000f001'
const PRODUCT_ID = '00000000-0000-0000-0000-00000000f002'
const VARIANT_ID = '00000000-0000-0000-0000-00000000f003'
// Scopes this run's orders apart from any left over from a previous run
// whose cleanup didn't complete, so the final count can't be inflated.
const RUN_PREFIX = `load-test-${Date.now()}`

function psql(sql) {
  return execFileSync('docker', ['exec', '-i', 'supabase_db_electro-saas', 'psql', '-U', 'postgres', '-d', 'postgres', '-t', '-A', '-c', sql], {
    encoding: 'utf8',
  }).trim()
}

function setup() {
  psql(`
    insert into public.shops (id, slug, name) values ('${SHOP_ID}', 'load-test-shop', 'Load Test Shop')
    on conflict (id) do update set name = excluded.name;

    insert into public.products (id, shop_id, category_id, slug, name, base_price_da, is_published)
    select '${PRODUCT_ID}', '${SHOP_ID}', c.id, 'load-test-product', 'Load Test Product', 5000, true
    from public.categories c where c.slug = 'telephones'
    on conflict (id) do nothing;

    insert into public.product_variants (id, product_id, price_da, stock_quantity)
    values ('${VARIANT_ID}', '${PRODUCT_ID}', 5000, ${INITIAL_STOCK})
    on conflict (id) do update set stock_quantity = ${INITIAL_STOCK};
  `)
}

function cleanup() {
  // Orders must go before the shop/product/variant (order_items.product_id
  // is ON DELETE RESTRICT) - deleting the shop cascades to products/variants
  // fine, but only once nothing still references them.
  psql(`delete from public.orders where shop_id = '${SHOP_ID}';`)
  psql(`delete from public.shops where id = '${SHOP_ID}';`)
}

async function fireOrder(client, i) {
  const { error } = await client.rpc('public_create_order', {
    p_shop_id: SHOP_ID,
    p_customer_name: `Load Test ${i}`,
    p_customer_phone: '0550000000',
    p_mode: 'retrait',
    p_wilaya_code: null,
    p_delivery_address: null,
    p_note: null,
    p_items: [{ variant_id: VARIANT_ID, quantity: 1 }],
    p_idempotency_key: `${RUN_PREFIX}-${i}`,
  })
  return !error
}

async function main() {
  console.log(`Setting up fixture (variant stock = ${INITIAL_STOCK})...`)
  setup()

  const client = createClient(LOCAL_URL, LOCAL_ANON_KEY)
  console.log(`Firing ${CONCURRENT_REQUESTS} concurrent orders for 1 unit each...`)

  const results = await Promise.all(Array.from({ length: CONCURRENT_REQUESTS }, (_, i) => fireOrder(client, i)))
  const accepted = results.filter(Boolean).length
  const rejected = results.length - accepted

  const finalStock = parseInt(psql(`select stock_quantity from public.product_variants where id = '${VARIANT_ID}';`), 10)
  const orderCount = parseInt(
    psql(`select count(*) from public.orders where shop_id = '${SHOP_ID}' and idempotency_key like '${RUN_PREFIX}%';`),
    10,
  )

  console.log(`Accepted: ${accepted}, Rejected: ${rejected}`)
  console.log(`Final stock: ${finalStock}, Orders actually created: ${orderCount}`)

  cleanup()

  const ok = finalStock === 0 && finalStock >= 0 && orderCount === INITIAL_STOCK && accepted === INITIAL_STOCK
  if (!ok) {
    console.error('FAIL: oversold or mismatched count - the guarded UPDATE did not hold under concurrency.')
    process.exit(1)
  }
  console.log('PASS: no oversell under 50 concurrent requests.')
}

main().catch((err) => {
  console.error(err)
  cleanup()
  process.exit(1)
})
