export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      admin_profile: {
        Row: {
          id: string
          role: string
        }
        Insert: {
          id: string
          role: string
        }
        Update: {
          id?: string
          role?: string
        }
        Relationships: []
      }
      brand: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          logo_url: string | null
          name: string
          primary_color: string | null
          show_in_storefront: boolean | null
          slug: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          name: string
          primary_color?: string | null
          show_in_storefront?: boolean | null
          slug: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          logo_url?: string | null
          name?: string
          primary_color?: string | null
          show_in_storefront?: boolean | null
          slug?: string
        }
        Relationships: []
      }
      category: {
        Row: {
          icon_class: string | null
          id: string
          is_active: boolean | null
          name: string
          navbar_index: number
          show_in_navbar: boolean
          slug: string
        }
        Insert: {
          icon_class?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          navbar_index?: number
          show_in_navbar?: boolean
          slug: string
        }
        Update: {
          icon_class?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          navbar_index?: number
          show_in_navbar?: boolean
          slug?: string
        }
        Relationships: []
      }
      customer_profile: {
        Row: {
          created_at: string | null
          dni: string
          full_name: string
          id: string
          phone_number: string | null
          shipping_address: string | null
        }
        Insert: {
          created_at?: string | null
          dni: string
          full_name: string
          id: string
          phone_number?: string | null
          shipping_address?: string | null
        }
        Update: {
          created_at?: string | null
          dni?: string
          full_name?: string
          id?: string
          phone_number?: string | null
          shipping_address?: string | null
        }
        Relationships: []
      }
      global_settings: {
        Row: {
          current_bcv_rate: number
          id: number
          is_manual_override: boolean | null
          last_updated_at: string | null
          maintenance_mode: boolean
          max_login_attempts: number
          national_shipping_companies: Json
          registration_open: boolean
          session_duration_minutes: number
          whatsapp_number: string | null
        }
        Insert: {
          current_bcv_rate: number
          id?: number
          is_manual_override?: boolean | null
          last_updated_at?: string | null
          maintenance_mode?: boolean
          max_login_attempts?: number
          national_shipping_companies?: Json
          registration_open?: boolean
          session_duration_minutes?: number
          whatsapp_number?: string | null
        }
        Update: {
          current_bcv_rate?: number
          id?: number
          is_manual_override?: boolean | null
          last_updated_at?: string | null
          maintenance_mode?: boolean
          max_login_attempts?: number
          national_shipping_companies?: Json
          registration_open?: boolean
          session_duration_minutes?: number
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      inventory: {
        Row: {
          current_stock: number | null
          last_updated: string | null
          min_threshold: number | null
          product_id: string
        }
        Insert: {
          current_stock?: number | null
          last_updated?: string | null
          min_threshold?: number | null
          product_id: string
        }
        Update: {
          current_stock?: number | null
          last_updated?: string | null
          min_threshold?: number | null
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "product"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_movement: {
        Row: {
          admin_id: string | null
          created_at: string | null
          id: string
          movement_type: string | null
          product_id: string | null
          quantity: number
          reference_note: string | null
          sale_id: string | null
          unit_cost_usd: number | null
          unit_price_usd_snapshot: number | null
        }
        Insert: {
          admin_id?: string | null
          created_at?: string | null
          id?: string
          movement_type?: string | null
          product_id?: string | null
          quantity: number
          reference_note?: string | null
          sale_id?: string | null
          unit_cost_usd?: number | null
          unit_price_usd_snapshot?: number | null
        }
        Update: {
          admin_id?: string | null
          created_at?: string | null
          id?: string
          movement_type?: string | null
          product_id?: string | null
          quantity?: number
          reference_note?: string | null
          sale_id?: string | null
          unit_cost_usd?: number | null
          unit_price_usd_snapshot?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movement_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "admin_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movement_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movement_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sale"
            referencedColumns: ["id"]
          },
        ]
      }
      passkeys: {
        Row: {
          backed_up: boolean
          counter: number
          created_at: string
          credential_id: string
          device_type: string
          friendly_name: string | null
          id: string
          last_used_at: string | null
          public_key: string
          transports: string[] | null
          user_id: string
          webauthn_user_id: string
        }
        Insert: {
          backed_up?: boolean
          counter?: number
          created_at?: string
          credential_id: string
          device_type?: string
          friendly_name?: string | null
          id?: string
          last_used_at?: string | null
          public_key: string
          transports?: string[] | null
          user_id: string
          webauthn_user_id: string
        }
        Update: {
          backed_up?: boolean
          counter?: number
          created_at?: string
          credential_id?: string
          device_type?: string
          friendly_name?: string | null
          id?: string
          last_used_at?: string | null
          public_key?: string
          transports?: string[] | null
          user_id?: string
          webauthn_user_id?: string
        }
        Relationships: []
      }
      product: {
        Row: {
          brand_id: string | null
          cost_usd: number
          created_at: string | null
          description: string | null
          id: string
          image_url: string | null
          is_published: boolean | null
          name: string
          price_usd: number
          sku: string
          slug: string
          specifications: Json | null
        }
        Insert: {
          brand_id?: string | null
          cost_usd?: number
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean | null
          name: string
          price_usd: number
          sku: string
          slug: string
          specifications?: Json | null
        }
        Update: {
          brand_id?: string | null
          cost_usd?: number
          created_at?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_published?: boolean | null
          name?: string
          price_usd?: number
          sku?: string
          slug?: string
          specifications?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "product_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brand"
            referencedColumns: ["id"]
          },
        ]
      }
      product_category: {
        Row: {
          category_id: string
          product_id: string
        }
        Insert: {
          category_id: string
          product_id: string
        }
        Update: {
          category_id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_category_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "category"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_category_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product"
            referencedColumns: ["id"]
          },
        ]
      }
      product_image: {
        Row: {
          created_at: string | null
          display_order: number | null
          id: string
          image_url: string
          product_id: string | null
        }
        Insert: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          image_url: string
          product_id?: string | null
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          image_url?: string
          product_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_image_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variant: {
        Row: {
          attributes: Json | null
          cost_usd: number
          created_at: string | null
          id: string
          name: string | null
          price_adjustment: number | null
          product_id: string | null
          sku: string | null
          stock: number
        }
        Insert: {
          attributes?: Json | null
          cost_usd?: number
          created_at?: string | null
          id?: string
          name?: string | null
          price_adjustment?: number | null
          product_id?: string | null
          sku?: string | null
          stock?: number
        }
        Update: {
          attributes?: Json | null
          cost_usd?: number
          created_at?: string | null
          id?: string
          name?: string | null
          price_adjustment?: number | null
          product_id?: string | null
          sku?: string | null
          stock?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_variant_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product"
            referencedColumns: ["id"]
          },
        ]
      }
      promotion: {
        Row: {
          discount_type: string | null
          discount_value: number
          end_date: string | null
          id: string
          is_active: boolean | null
          min_price_threshold: number | null
          name: string
          start_date: string | null
          target_id: string | null
          target_type: string | null
        }
        Insert: {
          discount_type?: string | null
          discount_value: number
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          min_price_threshold?: number | null
          name: string
          start_date?: string | null
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          discount_type?: string | null
          discount_value?: number
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          min_price_threshold?: number | null
          name?: string
          start_date?: string | null
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      promotion_banners: {
        Row: {
          chip_icon_class: string | null
          chip_text: string | null
          created_at: string
          discount_badge: string | null
          id: string
          image_url: string
          is_active: boolean
          link_url: string | null
          primary_button_text: string | null
          secondary_button_text: string | null
          secondary_button_url: string | null
          sort_order: number
          subtitle: string | null
          title: string
          updated_at: string
        }
        Insert: {
          chip_icon_class?: string | null
          chip_text?: string | null
          created_at?: string
          discount_badge?: string | null
          id?: string
          image_url: string
          is_active?: boolean
          link_url?: string | null
          primary_button_text?: string | null
          secondary_button_text?: string | null
          secondary_button_url?: string | null
          sort_order?: number
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          chip_icon_class?: string | null
          chip_text?: string | null
          created_at?: string
          discount_badge?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          link_url?: string | null
          primary_button_text?: string | null
          secondary_button_text?: string | null
          secondary_button_url?: string | null
          sort_order?: number
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      promotion_cards: {
        Row: {
          chip_icon_class: string | null
          chip_text: string | null
          created_at: string
          discount_badge: string | null
          id: string
          image_url: string
          is_active: boolean
          link_url: string | null
          primary_button_text: string | null
          secondary_button_text: string | null
          secondary_button_url: string | null
          sort_order: number
          subtitle: string | null
          title: string
          type: string
          updated_at: string
        }
        Insert: {
          chip_icon_class?: string | null
          chip_text?: string | null
          created_at?: string
          discount_badge?: string | null
          id?: string
          image_url: string
          is_active?: boolean
          link_url?: string | null
          primary_button_text?: string | null
          secondary_button_text?: string | null
          secondary_button_url?: string | null
          sort_order?: number
          subtitle?: string | null
          title: string
          type: string
          updated_at?: string
        }
        Update: {
          chip_icon_class?: string | null
          chip_text?: string | null
          created_at?: string
          discount_badge?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          link_url?: string | null
          primary_button_text?: string | null
          secondary_button_text?: string | null
          secondary_button_url?: string | null
          sort_order?: number
          subtitle?: string | null
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      sale: {
        Row: {
          admin_id: string | null
          after_discounts_usd: number | null
          created_at: string | null
          currency_paid: string | null
          custom_discount_usd: number | null
          customer_profile_id: string | null
          delivery_method: Database["public"]["Enums"]["delivery_method"] | null
          exchange_rate_snapshot: number | null
          final_total_usd: number
          id: string
          igtf_amount_usd: number | null
          iva_amount_usd: number | null
          motorizado_first_name: string | null
          motorizado_last_name: string | null
          national_agency_address: string | null
          national_carrier: string | null
          payment_reference: string | null
          pickup_ready_at: string | null
          promotion_discount_usd: number | null
          promotion_id: string | null
          status: Database["public"]["Enums"]["sale_status"] | null
          stock_decremented: boolean
          subtotal_usd: number
          tracking_number: string | null
        }
        Insert: {
          admin_id?: string | null
          after_discounts_usd?: number | null
          created_at?: string | null
          currency_paid?: string | null
          custom_discount_usd?: number | null
          customer_profile_id?: string | null
          delivery_method?: Database["public"]["Enums"]["delivery_method"] | null
          exchange_rate_snapshot?: number | null
          final_total_usd: number
          id?: string
          igtf_amount_usd?: number | null
          iva_amount_usd?: number | null
          motorizado_first_name?: string | null
          motorizado_last_name?: string | null
          national_agency_address?: string | null
          national_carrier?: string | null
          payment_reference?: string | null
          pickup_ready_at?: string | null
          promotion_discount_usd?: number | null
          promotion_id?: string | null
          status?: Database["public"]["Enums"]["sale_status"] | null
          stock_decremented?: boolean
          subtotal_usd: number
          tracking_number?: string | null
        }
        Update: {
          admin_id?: string | null
          after_discounts_usd?: number | null
          created_at?: string | null
          currency_paid?: string | null
          custom_discount_usd?: number | null
          customer_profile_id?: string | null
          delivery_method?: Database["public"]["Enums"]["delivery_method"] | null
          exchange_rate_snapshot?: number | null
          final_total_usd?: number
          id?: string
          igtf_amount_usd?: number | null
          iva_amount_usd?: number | null
          motorizado_first_name?: string | null
          motorizado_last_name?: string | null
          national_agency_address?: string | null
          national_carrier?: string | null
          payment_reference?: string | null
          pickup_ready_at?: string | null
          promotion_discount_usd?: number | null
          promotion_id?: string | null
          status?: Database["public"]["Enums"]["sale_status"] | null
          stock_decremented?: boolean
          subtotal_usd?: number
          tracking_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sale_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "admin_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_customer_profile_id_fkey"
            columns: ["customer_profile_id"]
            isOneToOne: false
            referencedRelation: "customer_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "promotion"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_item: {
        Row: {
          id: string
          product_id: string | null
          quantity: number
          sale_id: string | null
          unit_price_usd: number
          variant_id: string | null
        }
        Insert: {
          id?: string
          product_id?: string | null
          quantity: number
          sale_id?: string | null
          unit_price_usd: number
          variant_id?: string | null
        }
        Update: {
          id?: string
          product_id?: string | null
          quantity?: number
          sale_id?: string | null
          unit_price_usd?: number
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sale_item_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "product"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_item_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sale"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_item_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variant"
            referencedColumns: ["id"]
          },
        ]
      },
      saved_cart: {
        Row: {
          id: string
          customer_name: string | null
          customer_phone: string | null
          customer_email: string | null
          cart_data: Record<string, unknown> | null
          share_token: string
          subtotal_usd: number
          iva_usd: number
          total_usd: number
          notes: string | null
          status: string
          created_at: string
          attended_at: string | null
          attended_by: string | null
        }
        Insert: {
          id?: string
          customer_name?: string | null
          customer_phone?: string | null
          customer_email?: string | null
          cart_data?: Record<string, unknown> | null
          share_token?: string
          subtotal_usd: number
          iva_usd: number
          total_usd: number
          notes?: string | null
          status?: string
          created_at?: string
          attended_at?: string | null
          attended_by?: string | null
        }
        Update: {
          id?: string
          customer_name?: string | null
          customer_phone?: string | null
          customer_email?: string | null
          cart_data?: Record<string, unknown> | null
          share_token?: string
          subtotal_usd?: number
          iva_usd?: number
          total_usd?: number
          notes?: string | null
          status?: string
          created_at?: string
          attended_at?: string | null
          attended_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "saved_cart_attended_by_fkey"
            columns: ["attended_by"]
            isOneToOne: false
            referencedRelation: "admin_profile"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_superadmin: { Args: never; Returns: boolean }
    }
    Enums: {
      delivery_method: "nacional" | "delivery" | "pickup"
      sale_status:
        | "pendiente"
        | "pagado"
        | "enviado"
        | "listo_para_recoger"
        | "completado"
        | "cancelado"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      delivery_method: ["nacional", "delivery", "pickup"],
      sale_status: [
        "pendiente",
        "pagado",
        "enviado",
        "listo_para_recoger",
        "completado",
        "cancelado",
      ],
    },
  },
} as const

