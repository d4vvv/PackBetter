export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      trips: {
        Row: {
          id: string;
          user_id: string;
          destination: string;
          start_date: string;
          end_date: string;
          trip_type: "city" | "beach" | "hiking" | "business" | "weekend";
          travel_method: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          destination: string;
          start_date: string;
          end_date: string;
          trip_type: "city" | "beach" | "hiking" | "business" | "weekend";
          travel_method?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          destination?: string;
          start_date?: string;
          end_date?: string;
          trip_type?: "city" | "beach" | "hiking" | "business" | "weekend";
          travel_method?: string | null;
          notes?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      packing_items: {
        Row: {
          id: string;
          trip_id: string;
          user_id: string;
          item_name: string;
          quantity: number;
          is_packed: boolean;
          sort_order: number;
          weather_tag: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          trip_id: string;
          user_id?: string;
          item_name: string;
          quantity?: number;
          is_packed?: boolean;
          sort_order?: number;
          weather_tag?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          item_name?: string;
          quantity?: number;
          is_packed?: boolean;
          sort_order?: number;
          weather_tag?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "packing_items_trip_id_fkey";
            columns: ["trip_id"];
            referencedRelation: "trips";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
