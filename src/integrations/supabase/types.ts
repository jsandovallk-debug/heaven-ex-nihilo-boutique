export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      admin_emails: {
        Row: {
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      collections: {
        Row: {
          created_at: string
          description: string
          handle: string
          id: string
          is_visible: boolean
          name: string
          position: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          handle: string
          id?: string
          is_visible?: boolean
          name: string
          position?: number
        }
        Update: {
          created_at?: string
          description?: string
          handle?: string
          id?: string
          is_visible?: boolean
          name?: string
          position?: number
        }
        Relationships: []
      }
      customization_designs: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          id: string
          notes: string
          order_id: string | null
          product_id: string
          second_file_name: string | null
          second_file_path: string | null
          second_notes: string | null
          second_width: number | null
          second_x: number | null
          second_y: number | null
          side: string
          user_id: string
          variant_id: string
          width: number
          x: number
          y: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          id?: string
          notes?: string
          order_id?: string | null
          product_id: string
          second_file_name?: string | null
          second_file_path?: string | null
          second_notes?: string | null
          second_width?: number | null
          second_x?: number | null
          second_y?: number | null
          side: string
          user_id: string
          variant_id: string
          width: number
          x: number
          y: number
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          id?: string
          notes?: string
          order_id?: string | null
          product_id?: string
          second_file_name?: string | null
          second_file_path?: string | null
          second_notes?: string | null
          second_width?: number | null
          second_x?: number | null
          second_y?: number | null
          side?: string
          user_id?: string
          variant_id?: string
          width?: number
          x?: number
          y?: number
        }
        Relationships: [
          {
            foreignKeyName: "customization_designs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customization_designs_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customization_designs_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          carrier_id: string
          carrier_name: string
          carrier_tracking_label: string
          carrier_tracking_url: string
          created_at: string
          currency: string
          customer_email: string
          customer_name: string
          customer_phone: string
          delivery_mode: string
          delivery_notes: string
          id: string
          identity_document: string
          items: NonNullable<Json>
          order_number: number | null
          payment_method: string
          payment_method_label: string | null
          payment_reference: string
          proof_path: string
          shipping_address: string
          shipping_city: string
          shipping_state: string
          status: string
          status_history: NonNullable<Json>
          total_amount: number
          tracking_number: string
          user_id: string | null
          zoom_office: string
        }
        ComputedFields: never
        Insert: {
          carrier_id?: string
          carrier_name?: string
          carrier_tracking_label?: string
          carrier_tracking_url?: string
          created_at?: string
          currency: string
          customer_email: string
          customer_name: string
          customer_phone: string
          delivery_mode?: string
          delivery_notes?: string
          id?: string
          identity_document?: string
          items: NonNullable<Json>
          order_number?: number | null
          payment_method: string
          payment_method_label?: string | null
          payment_reference: string
          proof_path: string
          shipping_address: string
          shipping_city?: string
          shipping_state?: string
          status?: string
          status_history?: NonNullable<Json>
          total_amount: number
          tracking_number?: string
          user_id?: string | null
          zoom_office?: string
        }
        Update: {
          carrier_id?: string
          carrier_name?: string
          carrier_tracking_label?: string
          carrier_tracking_url?: string
          created_at?: string
          currency?: string
          customer_email?: string
          customer_name?: string
          customer_phone?: string
          delivery_mode?: string
          delivery_notes?: string
          id?: string
          identity_document?: string
          items?: NonNullable<Json>
          order_number?: number | null
          payment_method?: string
          payment_method_label?: string | null
          payment_reference?: string
          proof_path?: string
          shipping_address?: string
          shipping_city?: string
          shipping_state?: string
          status?: string
          status_history?: NonNullable<Json>
          total_amount?: number
          tracking_number?: string
          user_id?: string | null
          zoom_office?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt: string
          color: string
          id: string
          path: string
          position: number
          product_id: string
        }
        ComputedFields: never
        Insert: {
          alt?: string
          color?: string
          id?: string
          path: string
          position?: number
          product_id: string
        }
        Update: {
          alt?: string
          color?: string
          id?: string
          path?: string
          position?: number
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          color: string
          color_hex: string
          id: string
          position: number
          product_id: string
          size: string
          stock: number
        }
        ComputedFields: never
        Insert: {
          color?: string
          color_hex?: string
          id?: string
          position?: number
          product_id: string
          size: string
          stock?: number
        }
        Update: {
          color?: string
          color_hex?: string
          id?: string
          position?: number
          product_id?: string
          size?: string
          stock?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category: string
          collection_id: string | null
          created_at: string
          customization_both_price: number | null
          customization_enabled: boolean
          customization_price: number | null
          description: string
          handle: string
          id: string
          is_published: boolean
          position: number
          price: number
          title: string
          workshop_only: boolean
        }
        ComputedFields: never
        Insert: {
          category?: string
          collection_id?: string | null
          created_at?: string
          customization_both_price?: number | null
          customization_enabled?: boolean
          customization_price?: number | null
          description?: string
          handle: string
          id?: string
          is_published?: boolean
          position?: number
          price?: number
          title: string
          workshop_only?: boolean
        }
        Update: {
          category?: string
          collection_id?: string | null
          created_at?: string
          customization_both_price?: number | null
          customization_enabled?: boolean
          customization_price?: number | null
          description?: string
          handle?: string
          id?: string
          is_published?: boolean
          position?: number
          price?: number
          title?: string
          workshop_only?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "products_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          carrier_id: string
          delivery_mode: string
          delivery_notes: string
          full_name: string
          id: string
          identity_document: string
          phone: string
          shipping_address: string
          shipping_city: string
          shipping_state: string
          updated_at: string
          zoom_office: string
        }
        ComputedFields: never
        Insert: {
          carrier_id?: string
          delivery_mode?: string
          delivery_notes?: string
          full_name?: string
          id: string
          identity_document?: string
          phone?: string
          shipping_address?: string
          shipping_city?: string
          shipping_state?: string
          updated_at?: string
          zoom_office?: string
        }
        Update: {
          carrier_id?: string
          delivery_mode?: string
          delivery_notes?: string
          full_name?: string
          id?: string
          identity_document?: string
          phone?: string
          shipping_address?: string
          shipping_city?: string
          shipping_state?: string
          updated_at?: string
          zoom_office?: string
        }
        Relationships: []
      }
      store_admin_status: {
        Row: {
          bcv_error: string | null
          id: boolean
        }
        ComputedFields: never
        Insert: {
          bcv_error?: string | null
          id?: boolean
        }
        Update: {
          bcv_error?: string | null
          id?: boolean
        }
        Relationships: []
      }
      store_settings: {
        Row: {
          bcv_checked_at: string | null
          bcv_error: string | null
          bcv_rate: number | null
          bcv_value_date: string | null
          brand_name: string
          brand_tagline: string
          bs_rate: number | null
          home_eyebrow: string
          home_quote: string
          id: boolean
          payment_methods: NonNullable<Json>
          shipping_carrier: string
          shipping_details: string
          site_content: NonNullable<Json>
          whatsapp_number: string
        }
        ComputedFields: never
        Insert: {
          bcv_checked_at?: string | null
          bcv_error?: string | null
          bcv_rate?: number | null
          bcv_value_date?: string | null
          brand_name: string
          brand_tagline?: string
          bs_rate?: number | null
          home_eyebrow?: string
          home_quote?: string
          id?: boolean
          payment_methods?: NonNullable<Json>
          shipping_carrier?: string
          shipping_details?: string
          site_content?: NonNullable<Json>
          whatsapp_number?: string
        }
        Update: {
          bcv_checked_at?: string | null
          bcv_error?: string | null
          bcv_rate?: number | null
          bcv_value_date?: string | null
          brand_name?: string
          brand_tagline?: string
          bs_rate?: number | null
          home_eyebrow?: string
          home_quote?: string
          id?: boolean
          payment_methods?: NonNullable<Json>
          shipping_carrier?: string
          shipping_details?: string
          site_content?: NonNullable<Json>
          whatsapp_number?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_customer_directory: {
        Args: {
          p_filter?: string
          p_limit?: number
          p_offset?: number
          p_search?: string
        }
        Returns: Json
      }
      claim_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      delete_cancelled_order: { Args: { p_order_id: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      place_order: { Args: { p_order: Json }; Returns: undefined }
      remove_admin: { Args: { p_email: string }; Returns: undefined }
      replace_order_proof: {
        Args: {
          p_order_id: string
          p_path: string
          p_reference: string
          p_user_id: string
        }
        Returns: string
      }
      set_order_status: {
        Args: { p_order_id: string; p_status: string }
        Returns: undefined
      }
      set_order_tracking: {
        Args: { p_order_id: string; p_tracking: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin"],
    },
  },
} as const
