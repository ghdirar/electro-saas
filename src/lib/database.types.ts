
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "admin_audit_log": {
                  Row: {
                    "action": string,"actor_user_id": string | null,"created_at": string,"details": NonNullable<Json>,"id": string,"target_shop_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_user_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: string,"target_shop_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_user_id"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"id"?: string,"target_shop_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_audit_log_target_shop_id_fkey"
      columns: ["target_shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"brands": {
                  Row: {
                    "id": string,"logo_url": string | null,"name": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"logo_url"?: string | null,"name": string,"slug": string
                  }
                  Update: {
                    "id"?: string,"logo_url"?: string | null,"name"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"categories": {
                  Row: {
                    "default_shop_types": (Database["public"]['Enums']["shop_type"])[] | null,"id": string,"name_ar": string,"name_fr": string,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "default_shop_types"?: (Database["public"]['Enums']["shop_type"])[] | null,"id"?: string,"name_ar": string,"name_fr": string,"slug": string,"sort_order"?: number
                  }
                  Update: {
                    "default_shop_types"?: (Database["public"]['Enums']["shop_type"])[] | null,"id"?: string,"name_ar"?: string,"name_fr"?: string,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"counter_sale_items": {
                  Row: {
                    "counter_sale_id": string,"id": string,"line_total_da": number,"name_snapshot": string,"product_id": string | null,"product_unit_id": string | null,"quantity": number,"unit_price_da": number,"variant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "counter_sale_id": string,"id"?: string,"line_total_da": number,"name_snapshot": string,"product_id"?: string | null,"product_unit_id"?: string | null,"quantity"?: number,"unit_price_da": number,"variant_id"?: string | null
                  }
                  Update: {
                    "counter_sale_id"?: string,"id"?: string,"line_total_da"?: number,"name_snapshot"?: string,"product_id"?: string | null,"product_unit_id"?: string | null,"quantity"?: number,"unit_price_da"?: number,"variant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "counter_sale_items_counter_sale_id_fkey"
      columns: ["counter_sale_id"]
isOneToOne: false
      referencedRelation: "counter_sales"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "counter_sale_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "counter_sale_items_product_unit_id_fkey"
      columns: ["product_unit_id"]
isOneToOne: false
      referencedRelation: "product_units"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "counter_sale_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"counter_sales": {
                  Row: {
                    "created_at": string,"created_by": string | null,"customer_id": string | null,"discount_da": number,"id": string,"payment_mode": string,"shop_id": string,"subtotal_da": number,"total_da": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"discount_da"?: number,"id"?: string,"payment_mode"?: string,"shop_id": string,"subtotal_da": number,"total_da": number
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"customer_id"?: string | null,"discount_da"?: number,"id"?: string,"payment_mode"?: string,"shop_id"?: string,"subtotal_da"?: number,"total_da"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "counter_sales_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "counter_sales_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "address": string | null,"created_at": string,"id": string,"name": string,"phone": string,"shop_id": string,"wilaya_code": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"created_at"?: string,"id"?: string,"name": string,"phone": string,"shop_id": string,"wilaya_code"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"created_at"?: string,"id"?: string,"name"?: string,"phone"?: string,"shop_id"?: string,"wilaya_code"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"delivery_zones": {
                  Row: {
                    "free_above_da": number | null,"id": string,"price_da": number,"shop_id": string,"wilaya_code": string,"wilaya_name_ar": string,"wilaya_name_fr": string
                  }
                  ComputedFields: never
                  Insert: {
                    "free_above_da"?: number | null,"id"?: string,"price_da": number,"shop_id": string,"wilaya_code": string,"wilaya_name_ar": string,"wilaya_name_fr": string
                  }
                  Update: {
                    "free_above_da"?: number | null,"id"?: string,"price_da"?: number,"shop_id"?: string,"wilaya_code"?: string,"wilaya_name_ar"?: string,"wilaya_name_fr"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "delivery_zones_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"legal_pages": {
                  Row: {
                    "content_ar": string,"content_fr": string,"id": string,"page_type": Database["public"]['Enums']["legal_page_type"],"shop_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content_ar"?: string,"content_fr"?: string,"id"?: string,"page_type": Database["public"]['Enums']["legal_page_type"],"shop_id": string,"updated_at"?: string
                  }
                  Update: {
                    "content_ar"?: string,"content_fr"?: string,"id"?: string,"page_type"?: Database["public"]['Enums']["legal_page_type"],"shop_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "legal_pages_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "id": string,"line_total_da": number,"name_snapshot": string,"order_id": string,"product_id": string,"product_unit_id": string | null,"quantity": number,"unit_price_da": number,"variant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"line_total_da": number,"name_snapshot": string,"order_id": string,"product_id": string,"product_unit_id"?: string | null,"quantity"?: number,"unit_price_da": number,"variant_id"?: string | null
                  }
                  Update: {
                    "id"?: string,"line_total_da"?: number,"name_snapshot"?: string,"order_id"?: string,"product_id"?: string,"product_unit_id"?: string | null,"quantity"?: number,"unit_price_da"?: number,"variant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_unit_id_fkey"
      columns: ["product_unit_id"]
isOneToOne: false
      referencedRelation: "product_units"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"order_status_history": {
                  Row: {
                    "created_at": string,"id": string,"note": string | null,"order_id": string,"status": Database["public"]['Enums']["order_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"note"?: string | null,"order_id": string,"status": Database["public"]['Enums']["order_status"]
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"note"?: string | null,"order_id"?: string,"status"?: Database["public"]['Enums']["order_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_status_history_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "carrier_tracking_number": string | null,"created_at": string,"customer_id": string,"delivery_address": string | null,"delivery_fee_da": number,"id": string,"idempotency_key": string,"mode": Database["public"]['Enums']["order_mode"],"note": string | null,"rejection_reason": string | null,"shop_id": string,"status": Database["public"]['Enums']["order_status"],"subtotal_da": number,"token": string,"total_da": number,"updated_at": string,"wilaya_code": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "carrier_tracking_number"?: string | null,"created_at"?: string,"customer_id": string,"delivery_address"?: string | null,"delivery_fee_da"?: number,"id"?: string,"idempotency_key": string,"mode": Database["public"]['Enums']["order_mode"],"note"?: string | null,"rejection_reason"?: string | null,"shop_id": string,"status"?: Database["public"]['Enums']["order_status"],"subtotal_da": number,"token"?: string,"total_da": number,"updated_at"?: string,"wilaya_code"?: string | null
                  }
                  Update: {
                    "carrier_tracking_number"?: string | null,"created_at"?: string,"customer_id"?: string,"delivery_address"?: string | null,"delivery_fee_da"?: number,"id"?: string,"idempotency_key"?: string,"mode"?: Database["public"]['Enums']["order_mode"],"note"?: string | null,"rejection_reason"?: string | null,"shop_id"?: string,"status"?: Database["public"]['Enums']["order_status"],"subtotal_da"?: number,"token"?: string,"total_da"?: number,"updated_at"?: string,"wilaya_code"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"product_images": {
                  Row: {
                    "alt_text": string | null,"id": string,"product_id": string,"sort_order": number,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_text"?: string | null,"id"?: string,"product_id": string,"sort_order"?: number,"url": string
                  }
                  Update: {
                    "alt_text"?: string | null,"id"?: string,"product_id"?: string,"sort_order"?: number,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_units": {
                  Row: {
                    "accessories_included": string | null,"battery_health_pct": number | null,"created_at": string,"grade": Database["public"]['Enums']["product_grade"] | null,"id": string,"imei": string,"product_id": string,"purchase_price_da": number | null,"sale_price_da": number,"shop_id": string,"source_date": string | null,"source_seller": string | null,"status": Database["public"]['Enums']["unit_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "accessories_included"?: string | null,"battery_health_pct"?: number | null,"created_at"?: string,"grade"?: Database["public"]['Enums']["product_grade"] | null,"id"?: string,"imei": string,"product_id": string,"purchase_price_da"?: number | null,"sale_price_da": number,"shop_id": string,"source_date"?: string | null,"source_seller"?: string | null,"status"?: Database["public"]['Enums']["unit_status"]
                  }
                  Update: {
                    "accessories_included"?: string | null,"battery_health_pct"?: number | null,"created_at"?: string,"grade"?: Database["public"]['Enums']["product_grade"] | null,"id"?: string,"imei"?: string,"product_id"?: string,"purchase_price_da"?: number | null,"sale_price_da"?: number,"shop_id"?: string,"source_date"?: string | null,"source_seller"?: string | null,"status"?: Database["public"]['Enums']["unit_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_units_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_units_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"product_variants": {
                  Row: {
                    "color": string | null,"compare_at_price_da": number | null,"created_at": string,"id": string,"is_available": boolean,"low_stock_threshold": number,"price_da": number,"product_id": string,"ram_gb": number | null,"sku": string | null,"stock_quantity": number,"storage_gb": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string | null,"compare_at_price_da"?: number | null,"created_at"?: string,"id"?: string,"is_available"?: boolean,"low_stock_threshold"?: number,"price_da": number,"product_id": string,"ram_gb"?: number | null,"sku"?: string | null,"stock_quantity"?: number,"storage_gb"?: number | null
                  }
                  Update: {
                    "color"?: string | null,"compare_at_price_da"?: number | null,"created_at"?: string,"id"?: string,"is_available"?: boolean,"low_stock_threshold"?: number,"price_da"?: number,"product_id"?: string,"ram_gb"?: number | null,"sku"?: string | null,"stock_quantity"?: number,"storage_gb"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_variants_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "base_price_da": number,"brand_id": string | null,"category_id": string,"compare_at_price_da": number | null,"condition": Database["public"]['Enums']["product_condition"],"condition_rating": number | null,"created_at": string,"description_ar": string | null,"description_fr": string | null,"id": string,"is_featured": boolean,"is_published": boolean,"name": string,"shop_id": string,"slug": string,"sort_order": number,"specs": NonNullable<Json>,"updated_at": string,"view_count": number,"warranty_months": number
                  }
                  ComputedFields: never
                  Insert: {
                    "base_price_da": number,"brand_id"?: string | null,"category_id": string,"compare_at_price_da"?: number | null,"condition"?: Database["public"]['Enums']["product_condition"],"condition_rating"?: number | null,"created_at"?: string,"description_ar"?: string | null,"description_fr"?: string | null,"id"?: string,"is_featured"?: boolean,"is_published"?: boolean,"name": string,"shop_id": string,"slug": string,"sort_order"?: number,"specs"?: NonNullable<Json>,"updated_at"?: string,"view_count"?: number,"warranty_months"?: number
                  }
                  Update: {
                    "base_price_da"?: number,"brand_id"?: string | null,"category_id"?: string,"compare_at_price_da"?: number | null,"condition"?: Database["public"]['Enums']["product_condition"],"condition_rating"?: number | null,"created_at"?: string,"description_ar"?: string | null,"description_fr"?: string | null,"id"?: string,"is_featured"?: boolean,"is_published"?: boolean,"name"?: string,"shop_id"?: string,"slug"?: string,"sort_order"?: number,"specs"?: NonNullable<Json>,"updated_at"?: string,"view_count"?: number,"warranty_months"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_brand_id_fkey"
      columns: ["brand_id"]
isOneToOne: false
      referencedRelation: "brands"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"repair_parts": {
                  Row: {
                    "id": string,"name": string,"quantity": number,"repair_ticket_id": string,"unit_cost_da": number,"variant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"name": string,"quantity"?: number,"repair_ticket_id": string,"unit_cost_da"?: number,"variant_id"?: string | null
                  }
                  Update: {
                    "id"?: string,"name"?: string,"quantity"?: number,"repair_ticket_id"?: string,"unit_cost_da"?: number,"variant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "repair_parts_repair_ticket_id_fkey"
      columns: ["repair_ticket_id"]
isOneToOne: false
      referencedRelation: "repair_tickets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "repair_parts_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"repair_status_history": {
                  Row: {
                    "created_at": string,"id": string,"note": string | null,"repair_ticket_id": string,"status": Database["public"]['Enums']["repair_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"note"?: string | null,"repair_ticket_id": string,"status": Database["public"]['Enums']["repair_status"]
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"note"?: string | null,"repair_ticket_id"?: string,"status"?: Database["public"]['Enums']["repair_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "repair_status_history_repair_ticket_id_fkey"
      columns: ["repair_ticket_id"]
isOneToOne: false
      referencedRelation: "repair_tickets"
      referencedColumns: ["id"]
    }
                  ]
                },"repair_tickets": {
                  Row: {
                    "accessories_left": string | null,"assigned_technician_id": string | null,"condition_on_arrival": string | null,"created_at": string,"customer_id": string,"deposit_da": number | null,"device_brand": string,"device_locked": boolean,"device_model": string,"diagnostic": string | null,"id": string,"imei": string | null,"issue_description": string,"quote_da": number | null,"requested_date": string | null,"shop_id": string,"status": Database["public"]['Enums']["repair_status"],"token": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accessories_left"?: string | null,"assigned_technician_id"?: string | null,"condition_on_arrival"?: string | null,"created_at"?: string,"customer_id": string,"deposit_da"?: number | null,"device_brand": string,"device_locked"?: boolean,"device_model": string,"diagnostic"?: string | null,"id"?: string,"imei"?: string | null,"issue_description": string,"quote_da"?: number | null,"requested_date"?: string | null,"shop_id": string,"status"?: Database["public"]['Enums']["repair_status"],"token"?: string,"updated_at"?: string
                  }
                  Update: {
                    "accessories_left"?: string | null,"assigned_technician_id"?: string | null,"condition_on_arrival"?: string | null,"created_at"?: string,"customer_id"?: string,"deposit_da"?: number | null,"device_brand"?: string,"device_locked"?: boolean,"device_model"?: string,"diagnostic"?: string | null,"id"?: string,"imei"?: string | null,"issue_description"?: string,"quote_da"?: number | null,"requested_date"?: string | null,"shop_id"?: string,"status"?: Database["public"]['Enums']["repair_status"],"token"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "repair_tickets_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "repair_tickets_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"shop_categories": {
                  Row: {
                    "active": boolean,"category_id": string,"shop_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"category_id": string,"shop_id": string
                  }
                  Update: {
                    "active"?: boolean,"category_id"?: string,"shop_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shop_categories_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "shop_categories_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"shop_invitations": {
                  Row: {
                    "consumed_at": string | null,"created_at": string,"email": string,"id": string,"invited_by": string | null,"role": Database["public"]['Enums']["shop_member_role"],"shop_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "consumed_at"?: string | null,"created_at"?: string,"email": string,"id"?: string,"invited_by"?: string | null,"role": Database["public"]['Enums']["shop_member_role"],"shop_id": string
                  }
                  Update: {
                    "consumed_at"?: string | null,"created_at"?: string,"email"?: string,"id"?: string,"invited_by"?: string | null,"role"?: Database["public"]['Enums']["shop_member_role"],"shop_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shop_invitations_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"shop_members": {
                  Row: {
                    "created_at": string,"id": string,"role": Database["public"]['Enums']["shop_member_role"],"shop_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"role": Database["public"]['Enums']["shop_member_role"],"shop_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"role"?: Database["public"]['Enums']["shop_member_role"],"shop_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shop_members_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"shop_opening_hours": {
                  Row: {
                    "close_time": string | null,"id": string,"is_closed": boolean,"open_time": string | null,"shop_id": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "close_time"?: string | null,"id"?: string,"is_closed"?: boolean,"open_time"?: string | null,"shop_id": string,"weekday": number
                  }
                  Update: {
                    "close_time"?: string | null,"id"?: string,"is_closed"?: boolean,"open_time"?: string | null,"shop_id"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "shop_opening_hours_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"shops": {
                  Row: {
                    "address": string | null,"banner_url": string | null,"created_at": string,"default_locale": string,"facebook_url": string | null,"id": string,"instagram_url": string | null,"logo_url": string | null,"map_link": string | null,"min_free_delivery_da": number | null,"name": string,"phone": string | null,"primary_color": string,"shop_type": Database["public"]['Enums']["shop_type"],"slug": string,"status": Database["public"]['Enums']["shop_status"],"subscription_paid_until": string | null,"timezone": string,"updated_at": string,"whatsapp_phone": string | null,"whatsapp_templates": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"banner_url"?: string | null,"created_at"?: string,"default_locale"?: string,"facebook_url"?: string | null,"id"?: string,"instagram_url"?: string | null,"logo_url"?: string | null,"map_link"?: string | null,"min_free_delivery_da"?: number | null,"name": string,"phone"?: string | null,"primary_color"?: string,"shop_type"?: Database["public"]['Enums']["shop_type"],"slug": string,"status"?: Database["public"]['Enums']["shop_status"],"subscription_paid_until"?: string | null,"timezone"?: string,"updated_at"?: string,"whatsapp_phone"?: string | null,"whatsapp_templates"?: NonNullable<Json>
                  }
                  Update: {
                    "address"?: string | null,"banner_url"?: string | null,"created_at"?: string,"default_locale"?: string,"facebook_url"?: string | null,"id"?: string,"instagram_url"?: string | null,"logo_url"?: string | null,"map_link"?: string | null,"min_free_delivery_da"?: number | null,"name"?: string,"phone"?: string | null,"primary_color"?: string,"shop_type"?: Database["public"]['Enums']["shop_type"],"slug"?: string,"status"?: Database["public"]['Enums']["shop_status"],"subscription_paid_until"?: string | null,"timezone"?: string,"updated_at"?: string,"whatsapp_phone"?: string | null,"whatsapp_templates"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"spec_templates": {
                  Row: {
                    "category_id": string,"fields": NonNullable<Json>,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"fields"?: NonNullable<Json>,"id"?: string
                  }
                  Update: {
                    "category_id"?: string,"fields"?: NonNullable<Json>,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "spec_templates_category_id_fkey"
      columns: ["category_id"]
isOneToOne: true
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"stock_movements": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"movement_type": Database["public"]['Enums']["stock_movement_type"],"product_unit_id": string | null,"quantity_delta": number,"reason": string | null,"shop_id": string,"variant_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"movement_type": Database["public"]['Enums']["stock_movement_type"],"product_unit_id"?: string | null,"quantity_delta": number,"reason"?: string | null,"shop_id": string,"variant_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"movement_type"?: Database["public"]['Enums']["stock_movement_type"],"product_unit_id"?: string | null,"quantity_delta"?: number,"reason"?: string | null,"shop_id"?: string,"variant_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_movements_product_unit_id_fkey"
      columns: ["product_unit_id"]
isOneToOne: false
      referencedRelation: "product_units"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_movements_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_movements_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"subscriptions": {
                  Row: {
                    "amount_da": number | null,"created_at": string,"id": string,"note": string | null,"paid_until": string,"recorded_by": string | null,"shop_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_da"?: number | null,"created_at"?: string,"id"?: string,"note"?: string | null,"paid_until": string,"recorded_by"?: string | null,"shop_id": string
                  }
                  Update: {
                    "amount_da"?: number | null,"created_at"?: string,"id"?: string,"note"?: string | null,"paid_until"?: string,"recorded_by"?: string | null,"shop_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"super_admins": {
                  Row: {
                    "user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "user_id": string
                  }
                  Update: {
                    "user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"trade_in_photos": {
                  Row: {
                    "id": string,"sort_order": number,"trade_in_request_id": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"sort_order"?: number,"trade_in_request_id": string,"url": string
                  }
                  Update: {
                    "id"?: string,"sort_order"?: number,"trade_in_request_id"?: string,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trade_in_photos_trade_in_request_id_fkey"
      columns: ["trade_in_request_id"]
isOneToOne: false
      referencedRelation: "trade_in_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"trade_in_requests": {
                  Row: {
                    "accessories": string | null,"battery_health_pct": number | null,"brand": string,"created_at": string,"customer_id": string,"desired_product_id": string | null,"device_condition": string | null,"estimate_da": number | null,"estimate_valid_until": string | null,"id": string,"model": string,"shop_id": string,"status": Database["public"]['Enums']["trade_in_status"],"storage_gb": number | null,"token": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accessories"?: string | null,"battery_health_pct"?: number | null,"brand": string,"created_at"?: string,"customer_id": string,"desired_product_id"?: string | null,"device_condition"?: string | null,"estimate_da"?: number | null,"estimate_valid_until"?: string | null,"id"?: string,"model": string,"shop_id": string,"status"?: Database["public"]['Enums']["trade_in_status"],"storage_gb"?: number | null,"token"?: string,"updated_at"?: string
                  }
                  Update: {
                    "accessories"?: string | null,"battery_health_pct"?: number | null,"brand"?: string,"created_at"?: string,"customer_id"?: string,"desired_product_id"?: string | null,"device_condition"?: string | null,"estimate_da"?: number | null,"estimate_valid_until"?: string | null,"id"?: string,"model"?: string,"shop_id"?: string,"status"?: Database["public"]['Enums']["trade_in_status"],"storage_gb"?: number | null,"token"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trade_in_requests_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "trade_in_requests_desired_product_id_fkey"
      columns: ["desired_product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "trade_in_requests_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"warranties": {
                  Row: {
                    "created_at": string,"customer_id": string,"duration_months": number,"ends_at": string,"id": string,"imei_or_serial": string | null,"order_item_id": string | null,"product_unit_id": string | null,"shop_id": string,"starts_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_id": string,"duration_months": number,"ends_at": string,"id"?: string,"imei_or_serial"?: string | null,"order_item_id"?: string | null,"product_unit_id"?: string | null,"shop_id": string,"starts_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"customer_id"?: string,"duration_months"?: number,"ends_at"?: string,"id"?: string,"imei_or_serial"?: string | null,"order_item_id"?: string | null,"product_unit_id"?: string | null,"shop_id"?: string,"starts_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "warranties_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "warranties_order_item_id_fkey"
      columns: ["order_item_id"]
isOneToOne: false
      referencedRelation: "order_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "warranties_product_unit_id_fkey"
      columns: ["product_unit_id"]
isOneToOne: false
      referencedRelation: "product_units"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "warranties_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"warranty_check_attempts": {
                  Row: {
                    "created_at": string,"id": string,"phone": string,"shop_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"phone": string,"shop_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"phone"?: string,"shop_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "warranty_check_attempts_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "create_shop":
{ Args: { "p_name": string,"p_owner_email": string,"p_shop_type": Database["public"]['Enums']["shop_type"],"p_slug": string }; Returns: string
                           },
"is_active_shop":
{ Args: { "p_shop_id": string }; Returns: boolean
                           },
"is_shop_member":
{ Args: { "p_shop_id": string }; Returns: boolean
                           },
"is_shop_staff":
{ Args: { "p_shop_id": string }; Returns: boolean
                           },
"is_super_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_valid_imei":
{ Args: { "p_imei": string }; Returns: boolean
                           },
"my_shop_memberships":
{ Args: Record<PropertyKey, never>; Returns: {
              "role": Database["public"]['Enums']["shop_member_role"],"shop_id": string,"shop_name": string,"shop_slug": string
            }[]
                           },
"public_check_warranty":
{ Args: { "p_imei_or_serial": string,"p_phone": string,"p_shop_id": string }; Returns: {
              "duration_months": number,"ends_at": string,"found": boolean
            }[]
                           },
"public_count_available_units":
{ Args: { "p_product_id": string }; Returns: number
                           },
"public_create_order":
{ Args: { "p_customer_name": string,"p_customer_phone": string,"p_delivery_address": string,"p_idempotency_key": string,"p_items": Json,"p_mode": Database["public"]['Enums']["order_mode"],"p_note": string,"p_shop_id": string,"p_wilaya_code": string }; Returns: {
              "order_id": string,"order_token": string
            }[]
                           },
"public_create_repair_request":
{ Args: { "p_customer_name": string,"p_customer_phone": string,"p_device_brand": string,"p_device_model": string,"p_issue_description": string,"p_request_id": string,"p_requested_date"?: string,"p_shop_id": string }; Returns: {
              "request_id": string,"token": string
            }[]
                           },
"public_create_trade_in_request":
{ Args: { "p_accessories"?: string,"p_battery_health_pct"?: number,"p_brand": string,"p_customer_name": string,"p_customer_phone": string,"p_desired_product_id"?: string,"p_device_condition"?: string,"p_model": string,"p_photo_paths"?: Json,"p_request_id": string,"p_shop_id": string,"p_storage_gb"?: number }; Returns: {
              "request_id": string,"token": string
            }[]
                           },
"public_get_legal_page":
{ Args: { "p_page_type": Database["public"]['Enums']["legal_page_type"],"p_shop_id": string }; Returns: {
              "content_ar": string,"content_fr": string,"updated_at": string
            }[]
                           },
"public_get_order":
{ Args: { "p_token": string }; Returns: {
              "carrier_tracking_number": string,"created_at": string,"delivery_fee_da": number,"mode": Database["public"]['Enums']["order_mode"],"rejection_reason": string,"status": Database["public"]['Enums']["order_status"],"subtotal_da": number,"total_da": number,"wilaya_code": string
            }[]
                           },
"public_get_product":
{ Args: { "p_shop_id": string,"p_slug": string }; Returns: {
              "base_price_da": number,"brand_name": string,"category_name_fr": string,"compare_at_price_da": number,"condition": Database["public"]['Enums']["product_condition"],"condition_rating": number,"description_ar": string,"description_fr": string,"id": string,"name": string,"slug": string,"specs": Json,"warranty_months": number
            }[]
                           },
"public_get_repair_by_token":
{ Args: { "p_token": string }; Returns: {
              "created_at": string,"device_brand": string,"device_model": string,"issue_description": string,"quote_da": number,"requested_date": string,"status": Database["public"]['Enums']["repair_status"]
            }[]
                           },
"public_get_shop":
{ Args: { "p_slug": string }; Returns: {
              "address": string,"banner_url": string,"default_locale": string,"facebook_url": string,"id": string,"instagram_url": string,"logo_url": string,"map_link": string,"min_free_delivery_da": number,"name": string,"phone": string,"primary_color": string,"shop_type": Database["public"]['Enums']["shop_type"],"slug": string,"whatsapp_phone": string
            }[]
                           },
"public_get_trade_in_by_token":
{ Args: { "p_token": string }; Returns: {
              "brand": string,"created_at": string,"device_condition": string,"estimate_da": number,"estimate_valid_until": string,"model": string,"status": Database["public"]['Enums']["trade_in_status"],"storage_gb": number
            }[]
                           },
"public_list_available_product_units":
{ Args: { "p_product_id": string }; Returns: {
              "battery_health_pct": number,"grade": Database["public"]['Enums']["product_grade"],"id": string,"sale_price_da": number
            }[]
                           },
"public_list_categories":
{ Args: { "p_shop_id": string }; Returns: {
              "id": string,"name_ar": string,"name_fr": string,"slug": string,"sort_order": number
            }[]
                           },
"public_list_delivery_zones":
{ Args: { "p_shop_id": string }; Returns: {
              "free_above_da": number,"price_da": number,"wilaya_code": string,"wilaya_name_ar": string,"wilaya_name_fr": string
            }[]
                           },
"public_list_order_items":
{ Args: { "p_token": string }; Returns: {
              "line_total_da": number,"name_snapshot": string,"quantity": number,"unit_price_da": number
            }[]
                           },
"public_list_order_status_history":
{ Args: { "p_token": string }; Returns: {
              "created_at": string,"status": Database["public"]['Enums']["order_status"]
            }[]
                           },
"public_list_product_images":
{ Args: { "p_product_id": string }; Returns: {
              "alt_text": string,"url": string
            }[]
                           },
"public_list_product_variants":
{ Args: { "p_product_id": string }; Returns: {
              "color": string,"compare_at_price_da": number,"id": string,"in_stock": boolean,"price_da": number,"ram_gb": number,"storage_gb": number
            }[]
                           },
"public_list_products":
{ Args: { "p_category_slug"?: string,"p_search"?: string,"p_shop_id": string }; Returns: {
              "brand_name": string,"category_name_fr": string,"category_slug": string,"compare_at_price_da": number,"condition": Database["public"]['Enums']["product_condition"],"condition_rating": number,"description_ar": string,"description_fr": string,"display_price_da": number,"id": string,"image_url": string,"in_stock": boolean,"is_featured": boolean,"name": string,"slug": string
            }[]
                           },
"public_list_repair_status_history":
{ Args: { "p_token": string }; Returns: {
              "created_at": string,"status": Database["public"]['Enums']["repair_status"]
            }[]
                           },
"record_subscription_payment":
{ Args: { "p_amount_da"?: number,"p_note"?: string,"p_paid_until": string,"p_shop_id": string }; Returns: undefined
                           },
"set_shop_status":
{ Args: { "p_shop_id": string,"p_status": Database["public"]['Enums']["shop_status"] }; Returns: undefined
                           },
"shop_add_repair_part":
{ Args: { "p_name": string,"p_quantity": number,"p_repair_ticket_id": string,"p_unit_cost_da": number,"p_variant_id"?: string }; Returns: string
                           },
"shop_cash_register_today":
{ Args: { "p_shop_id": string }; Returns: {
              "discount_da": number,"sales_count": number,"total_da": number
            }[]
                           },
"shop_create_counter_sale":
{ Args: { "p_customer_name": string,"p_customer_phone": string,"p_discount_da": number,"p_items": Json,"p_shop_id": string }; Returns: string
                           },
"shop_list_technicians":
{ Args: { "p_shop_id": string }; Returns: {
              "email": string,"user_id": string
            }[]
                           },
"shop_role":
{ Args: { "p_shop_id": string }; Returns: Database["public"]['Enums']["shop_member_role"]
                           },
"shop_stats_categories":
{ Args: { "p_from": string,"p_shop_id": string,"p_to": string }; Returns: {
              "category_id": string,"category_name": string,"qty": number,"revenue_da": number
            }[]
                           },
"shop_stats_conversion":
{ Args: { "p_from": string,"p_shop_id": string,"p_to": string }; Returns: {
              "confirmed_orders": number,"conversion_rate": number,"total_orders": number
            }[]
                           },
"shop_stats_margin":
{ Args: { "p_from": string,"p_shop_id": string,"p_to": string }; Returns: {
              "cost_da": number,"margin_da": number,"revenue_da": number,"units_counted": number
            }[]
                           },
"shop_stats_requests":
{ Args: { "p_from": string,"p_shop_id": string,"p_to": string }; Returns: {
              "repairs_by_status": Json,"repairs_count": number,"trade_ins_by_status": Json,"trade_ins_count": number
            }[]
                           },
"shop_stats_sales":
{ Args: { "p_from": string,"p_shop_id": string,"p_to": string }; Returns: {
              "counter_sales_count": number,"counter_sales_total_da": number,"day": string,"orders_count": number,"orders_total_da": number
            }[]
                           },
"shop_stats_top_products":
{ Args: { "p_from": string,"p_limit"?: number,"p_shop_id": string,"p_to": string }; Returns: {
              "name": string,"product_id": string,"revenue_da": number,"sold_qty": number,"view_count": number
            }[]
                           }
          }
          Enums: {
            "legal_page_type": "privacy"|"terms"|"returns_warranty","order_mode": "livraison"|"retrait","order_status": "recue"|"confirmee"|"expediee"|"livree"|"retournee"|"annulee","product_condition": "neuf"|"occasion"|"reconditionne","product_grade": "A"|"B"|"C","repair_status": "recu"|"diagnostic"|"devis_envoye"|"accepte"|"en_reparation"|"pret"|"remis"|"annule","shop_member_role": "owner"|"manager"|"vendeur"|"technicien","shop_status": "active"|"suspended","shop_type": "telephones"|"informatique"|"mixte"|"accessoires_reparation","stock_movement_type": "entree"|"vente"|"ajustement","trade_in_status": "nouvelle"|"estimee"|"acceptee"|"refusee"|"finalisee","unit_status": "en_stock"|"reserve"|"vendu"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "legal_page_type": ["privacy", "terms", "returns_warranty"],"order_mode": ["livraison", "retrait"],"order_status": ["recue", "confirmee", "expediee", "livree", "retournee", "annulee"],"product_condition": ["neuf", "occasion", "reconditionne"],"product_grade": ["A", "B", "C"],"repair_status": ["recu", "diagnostic", "devis_envoye", "accepte", "en_reparation", "pret", "remis", "annule"],"shop_member_role": ["owner", "manager", "vendeur", "technicien"],"shop_status": ["active", "suspended"],"shop_type": ["telephones", "informatique", "mixte", "accessoires_reparation"],"stock_movement_type": ["entree", "vente", "ajustement"],"trade_in_status": ["nouvelle", "estimee", "acceptee", "refusee", "finalisee"],"unit_status": ["en_stock", "reserve", "vendu"]
          }
        }
} as const
