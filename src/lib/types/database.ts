export interface Database {
  public: {
    Tables: {
      admin_users: {
        Row: {
          id: string
          email: string
          display_name: string | null
          created_at: string
        }
        Insert: {
          id?: string
          email: string
          display_name?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          email?: string
          display_name?: string | null
          created_at?: string
        }
      }
      categories: {
        Row: {
          id: string
          slug: string
          name: string
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          slug: string
          name: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          slug?: string
          name?: string
          description?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      products: {
        Row: {
          id: string
          slug: string
          title: string
          description: string | null
          status: 'draft' | 'published'
          brand: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          slug: string
          title: string
          description?: string | null
          status?: 'draft' | 'published'
          brand?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          slug?: string
          title?: string
          description?: string | null
          status?: 'draft' | 'published'
          brand?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      product_categories: {
        Row: {
          product_id: string
          category_id: string
        }
        Insert: {
          product_id: string
          category_id: string
        }
        Update: {
          product_id?: string
          category_id?: string
        }
      }
      product_images: {
        Row: {
          id: string
          product_id: string
          file_path: string
          alt: string | null
          sort_order: number
          created_at: string
        }
        Insert: {
          id?: string
          product_id: string
          file_path: string
          alt?: string | null
          sort_order?: number
          created_at?: string
        }
        Update: {
          id?: string
          product_id?: string
          file_path?: string
          alt?: string | null
          sort_order?: number
          created_at?: string
        }
      }
      variants: {
        Row: {
          id: string
          product_id: string
          sku: string
          option1: string | null
          option2: string | null
          option3: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          product_id: string
          sku: string
          option1?: string | null
          option2?: string | null
          option3?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          product_id?: string
          sku?: string
          option1?: string | null
          option2?: string | null
          option3?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      prices: {
        Row: {
          id: string
          variant_id: string
          currency: string
          amount_cents: number
          compare_at_cents: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          variant_id: string
          currency?: string
          amount_cents: number
          compare_at_cents?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          variant_id?: string
          currency?: string
          amount_cents?: number
          compare_at_cents?: number | null
          created_at?: string
          updated_at?: string
        }
      }
      inventory: {
        Row: {
          variant_id: string
          quantity: number
          low_stock_threshold: number
          updated_at: string
        }
        Insert: {
          variant_id: string
          quantity?: number
          low_stock_threshold?: number
          updated_at?: string
        }
        Update: {
          variant_id?: string
          quantity?: number
          low_stock_threshold?: number
          updated_at?: string
        }
      }
      content_blocks: {
        Row: {
          id: string
          key: string
          title: string
          body_rich: unknown | null
          body_text: string | null
          updated_by: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          key: string
          title: string
          body_rich?: unknown | null
          body_text?: string | null
          updated_by?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          key?: string
          title?: string
          body_rich?: unknown | null
          body_text?: string | null
          updated_by?: string | null
          updated_at?: string
        }
      }
      admin_audit_logs: {
        Row: {
          id: string
          admin_user_id: string | null
          action: string
          table_name: string | null
          record_id: string | null
          old_values: unknown | null
          new_values: unknown | null
          ip_address: string | null
          user_agent: string | null
          created_at: string
        }
        Insert: {
          id?: string
          admin_user_id?: string | null
          action: string
          table_name?: string | null
          record_id?: string | null
          old_values?: unknown | null
          new_values?: unknown | null
          ip_address?: string | null
          user_agent?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          admin_user_id?: string | null
          action?: string
          table_name?: string | null
          record_id?: string | null
          old_values?: unknown | null
          new_values?: unknown | null
          ip_address?: string | null
          user_agent?: string | null
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}

// Convenience types
export type AdminUser = Database['public']['Tables']['admin_users']['Row']
export type Category = Database['public']['Tables']['categories']['Row']
export type Product = Database['public']['Tables']['products']['Row']
export type ProductImage = Database['public']['Tables']['product_images']['Row']
export type Variant = Database['public']['Tables']['variants']['Row']
export type Price = Database['public']['Tables']['prices']['Row']
export type Inventory = Database['public']['Tables']['inventory']['Row']
export type ContentBlock = Database['public']['Tables']['content_blocks']['Row']
export type AuditLog = Database['public']['Tables']['admin_audit_logs']['Row']

// Insert types
export type AdminUserInsert = Database['public']['Tables']['admin_users']['Insert']
export type CategoryInsert = Database['public']['Tables']['categories']['Insert']
export type ProductInsert = Database['public']['Tables']['products']['Insert']
export type ProductImageInsert = Database['public']['Tables']['product_images']['Insert']
export type VariantInsert = Database['public']['Tables']['variants']['Insert']
export type PriceInsert = Database['public']['Tables']['prices']['Insert']
export type InventoryInsert = Database['public']['Tables']['inventory']['Insert']
export type ContentBlockInsert = Database['public']['Tables']['content_blocks']['Insert']

// Update types
export type AdminUserUpdate = Database['public']['Tables']['admin_users']['Update']
export type CategoryUpdate = Database['public']['Tables']['categories']['Update']
export type ProductUpdate = Database['public']['Tables']['products']['Update']
export type ProductImageUpdate = Database['public']['Tables']['product_images']['Update']
export type VariantUpdate = Database['public']['Tables']['variants']['Update']
export type PriceUpdate = Database['public']['Tables']['prices']['Update']
export type InventoryUpdate = Database['public']['Tables']['inventory']['Update']
export type ContentBlockUpdate = Database['public']['Tables']['content_blocks']['Update']
