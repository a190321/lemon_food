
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
            "babies": {
                  Row: {
                    "archived_at": string | null,"avatar_path": string | null,"birth_date": string | null,"created_at": string,"household_id": string,"id": string,"nickname": string,"notes": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"avatar_path"?: string | null,"birth_date"?: string | null,"created_at"?: string,"household_id": string,"id"?: string,"nickname": string,"notes"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"avatar_path"?: string | null,"birth_date"?: string | null,"created_at"?: string,"household_id"?: string,"id"?: string,"nickname"?: string,"notes"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "babies_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "households"
      referencedColumns: ["id"]
    }
                  ]
                },"baby_avoid_ingredients": {
                  Row: {
                    "baby_id": string,"ingredient_id": string,"note": string,"reason": string
                  }
                  ComputedFields: never
                  Insert: {
                    "baby_id": string,"ingredient_id": string,"note"?: string,"reason": string
                  }
                  Update: {
                    "baby_id"?: string,"ingredient_id"?: string,"note"?: string,"reason"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "baby_avoid_ingredients_baby_id_fkey"
      columns: ["baby_id"]
isOneToOne: false
      referencedRelation: "babies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "baby_avoid_ingredients_ingredient_id_fkey"
      columns: ["ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["id"]
    }
                  ]
                },"household_invites": {
                  Row: {
                    "code": string,"created_by": string,"expires_at": string,"household_id": string,"id": string,"used_at": string | null,"used_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_by": string,"expires_at"?: string,"household_id": string,"id"?: string,"used_at"?: string | null,"used_by"?: string | null
                  }
                  Update: {
                    "code"?: string,"created_by"?: string,"expires_at"?: string,"household_id"?: string,"id"?: string,"used_at"?: string | null,"used_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "household_invites_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "household_invites_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "households"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "household_invites_used_by_fkey"
      columns: ["used_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"household_members": {
                  Row: {
                    "household_id": string,"joined_at": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "household_id": string,"joined_at"?: string,"role": string,"user_id": string
                  }
                  Update: {
                    "household_id"?: string,"joined_at"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "household_members_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "households"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "household_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"households": {
                  Row: {
                    "created_at": string,"created_by": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by": string,"id"?: string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "households_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ingredients": {
                  Row: {
                    "allergens": (string)[],"category": string,"created_at": string,"created_by": string | null,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allergens"?: (string)[],"category"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"name": string
                  }
                  Update: {
                    "allergens"?: (string)[],"category"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ingredients_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"meal_logs": {
                  Row: {
                    "amount": string | null,"baby_id": string,"created_at": string,"created_by": string,"date": string,"dish_name": string,"household_id": string,"id": string,"legacy_id": string | null,"meal": string | null,"note": string,"plan_item_id": string | null,"reaction": string | null,"recipe_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount"?: string | null,"baby_id": string,"created_at"?: string,"created_by"?: string,"date": string,"dish_name": string,"household_id": string,"id"?: string,"legacy_id"?: string | null,"meal"?: string | null,"note"?: string,"plan_item_id"?: string | null,"reaction"?: string | null,"recipe_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: string | null,"baby_id"?: string,"created_at"?: string,"created_by"?: string,"date"?: string,"dish_name"?: string,"household_id"?: string,"id"?: string,"legacy_id"?: string | null,"meal"?: string | null,"note"?: string,"plan_item_id"?: string | null,"reaction"?: string | null,"recipe_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "meal_logs_baby_id_household_id_fkey"
      columns: ["baby_id","household_id"]
isOneToOne: false
      referencedRelation: "babies"
      referencedColumns: ["id","household_id"]
    },{
      foreignKeyName: "meal_logs_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "meal_logs_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "households"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "meal_logs_plan_item_id_fkey"
      columns: ["plan_item_id"]
isOneToOne: false
      referencedRelation: "plan_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "meal_logs_recipe_id_fkey"
      columns: ["recipe_id"]
isOneToOne: false
      referencedRelation: "recipes"
      referencedColumns: ["id"]
    }
                  ]
                },"meal_plans": {
                  Row: {
                    "created_at": string,"created_by": string,"end_date": string,"household_id": string,"id": string,"notes": string,"start_date": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string,"end_date": string,"household_id": string,"id"?: string,"notes"?: string,"start_date": string,"title"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"end_date"?: string,"household_id"?: string,"id"?: string,"notes"?: string,"start_date"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "meal_plans_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "meal_plans_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "households"
      referencedColumns: ["id"]
    }
                  ]
                },"plan_items": {
                  Row: {
                    "baby_id": string | null,"date": string,"id": string,"meal": string,"plan_id": string,"portions": number,"recipe_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "baby_id"?: string | null,"date": string,"id"?: string,"meal": string,"plan_id": string,"portions"?: number,"recipe_id": string
                  }
                  Update: {
                    "baby_id"?: string | null,"date"?: string,"id"?: string,"meal"?: string,"plan_id"?: string,"portions"?: number,"recipe_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_items_baby_id_fkey"
      columns: ["baby_id"]
isOneToOne: false
      referencedRelation: "babies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "plan_items_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "meal_plans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "plan_items_recipe_id_fkey"
      columns: ["recipe_id"]
isOneToOne: false
      referencedRelation: "recipes"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name"?: string,"id": string
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string,"id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"recipe_ingredients": {
                  Row: {
                    "id": string,"ingredient_id": string,"position": number,"prep_note": string,"quantity": number | null,"recipe_id": string,"unit": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"ingredient_id": string,"position": number,"prep_note"?: string,"quantity"?: number | null,"recipe_id": string,"unit"?: string
                  }
                  Update: {
                    "id"?: string,"ingredient_id"?: string,"position"?: number,"prep_note"?: string,"quantity"?: number | null,"recipe_id"?: string,"unit"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipe_ingredients_ingredient_id_fkey"
      columns: ["ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recipe_ingredients_recipe_id_fkey"
      columns: ["recipe_id"]
isOneToOne: false
      referencedRelation: "recipes"
      referencedColumns: ["id"]
    }
                  ]
                },"recipe_reports": {
                  Row: {
                    "created_at": string,"id": string,"reason": string,"recipe_id": string,"reporter_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"reason": string,"recipe_id": string,"reporter_id"?: string,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"reason"?: string,"recipe_id"?: string,"reporter_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipe_reports_recipe_id_fkey"
      columns: ["recipe_id"]
isOneToOne: false
      referencedRelation: "recipes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recipe_reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"recipe_saves": {
                  Row: {
                    "household_id": string,"recipe_id": string,"saved_at": string,"saved_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "household_id": string,"recipe_id": string,"saved_at"?: string,"saved_by"?: string
                  }
                  Update: {
                    "household_id"?: string,"recipe_id"?: string,"saved_at"?: string,"saved_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipe_saves_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "households"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recipe_saves_recipe_id_fkey"
      columns: ["recipe_id"]
isOneToOne: false
      referencedRelation: "recipes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recipe_saves_saved_by_fkey"
      columns: ["saved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"recipe_steps": {
                  Row: {
                    "body": string,"id": string,"position": number,"recipe_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"id"?: string,"position": number,"recipe_id": string
                  }
                  Update: {
                    "body"?: string,"id"?: string,"position"?: number,"recipe_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipe_steps_recipe_id_fkey"
      columns: ["recipe_id"]
isOneToOne: false
      referencedRelation: "recipes"
      referencedColumns: ["id"]
    }
                  ]
                },"recipes": {
                  Row: {
                    "author_id": string,"cover_path": string | null,"created_at": string,"deleted_at": string | null,"description": string,"forked_from": string | null,"household_id": string,"id": string,"min_age_months": number | null,"servings": number,"source_credit": string,"source_url": string | null,"tags": (string)[],"title": string,"updated_at": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string,"cover_path"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"description"?: string,"forked_from"?: string | null,"household_id": string,"id"?: string,"min_age_months"?: number | null,"servings"?: number,"source_credit"?: string,"source_url"?: string | null,"tags"?: (string)[],"title": string,"updated_at"?: string,"visibility"?: string
                  }
                  Update: {
                    "author_id"?: string,"cover_path"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"description"?: string,"forked_from"?: string | null,"household_id"?: string,"id"?: string,"min_age_months"?: number | null,"servings"?: number,"source_credit"?: string,"source_url"?: string | null,"tags"?: (string)[],"title"?: string,"updated_at"?: string,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipes_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recipes_forked_from_fkey"
      columns: ["forked_from"]
isOneToOne: false
      referencedRelation: "recipes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recipes_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "households"
      referencedColumns: ["id"]
    }
                  ]
                },"shopping_checks": {
                  Row: {
                    "checked_at": string,"checked_by": string,"ingredient_id": string,"plan_id": string,"unit": string
                  }
                  ComputedFields: never
                  Insert: {
                    "checked_at"?: string,"checked_by"?: string,"ingredient_id": string,"plan_id": string,"unit"?: string
                  }
                  Update: {
                    "checked_at"?: string,"checked_by"?: string,"ingredient_id"?: string,"plan_id"?: string,"unit"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shopping_checks_checked_by_fkey"
      columns: ["checked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "shopping_checks_ingredient_id_fkey"
      columns: ["ingredient_id"]
isOneToOne: false
      referencedRelation: "ingredients"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "shopping_checks_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "meal_plans"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_invite":
{ Args: { "p_code": string }; Returns: string
                           },
"can_edit_recipe":
{ Args: { "rid": string }; Returns: boolean
                           },
"can_read_recipe":
{ Args: { "rid": string }; Returns: boolean
                           },
"can_write_cover":
{ Args: { "object_name": string }; Returns: boolean
                           },
"create_household":
{ Args: { "p_name": string }; Returns: string
                           },
"create_invite":
{ Args: { "p_household_id": string }; Returns: string
                           },
"get_invite":
{ Args: { "p_code": string }; Returns: {
              "household_name": string,"status": string
            }[]
                           },
"is_member":
{ Args: { "hid": string }; Returns: boolean
                           },
"is_owner":
{ Args: { "hid": string }; Returns: boolean
                           },
"plan_household":
{ Args: { "pid": string }; Returns: string
                           },
"save_recipe":
{ Args: { "p": Json }; Returns: string
                           },
"shares_household":
{ Args: { "uid": string }; Returns: boolean
                           }
          }
          Enums: {
            [_ in never]: never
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
            
          }
        }
} as const
