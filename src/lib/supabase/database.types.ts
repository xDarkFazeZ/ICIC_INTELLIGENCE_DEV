import type { CourseRecord, CourseWrite } from "@/modules/courses/types";
import type { PaymentAccount, PortalPayload, PortalReceipt, PortalRegistration, TrackingData } from "@/modules/portal/types";
import type {
  Edition,
  EditionPayload,
  EditionPrice,
  EditionSession,
} from "@/modules/editions/types";
import type {
  Person,
  Interest,
  InterestEvent,
  CapturePayload,
  CaptureResult,
} from "@/modules/interests/types";

// Tipos de la tabla verificada para este módulo; ampliar al incorporar otras tablas.
export type Database = {
  public: {
    Tables: {
      staff_profiles: {
        Row: { id: string; full_name: string; role: string; active: boolean; created_at: string };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      payments: {
        Row: {
          id: string; order_id: string; method: "transferencia" | "efectivo" | "fecap";
          validated_amount: number; status: string; validated_at: string | null; validated_by: string | null; created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      registration_orders: {
        Row: {
          id: string; edition_id: string; source: string; requested_method: "transferencia" | "efectivo" | "fecap" | null;
          billing_name: string | null; billing_rfc: string | null; rate_verified_at: string | null;
        };
        Insert: never;
        Update: { rate_verified_at: string };
        Relationships: [];
      };
      portal_documents: {
        Row: {
          id: string; request_id: string | null; order_id: string | null; payment_id: string | null;
          kind: "comprobante" | "carta_fecap" | "constancia"; path: string; file_name: string; uploaded_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      payment_accounts: {
        Row: PaymentAccount & { audience: string; updated_at: string };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      portal_interest_requests: {
        Row: PortalReceipt;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      courses: {
        Row: CourseRecord;
        Insert: CourseWrite & { id?: string; created_at?: string };
        Update: Partial<CourseWrite>;
        Relationships: [];
      };
      people: {
        Row: Person;
        Insert: Omit<Person, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Person>;
        Relationships: [];
      };
      interests: {
        Row: Interest;
        Insert: Partial<Interest>;
        Update: Partial<Interest>;
        Relationships: [];
      };
      interest_events: {
        Row: InterestEvent;
        Insert: Partial<InterestEvent>;
        Update: Partial<InterestEvent>;
        Relationships: [];
      };
      course_editions: {
        Row: Edition;
        Insert: Partial<Edition>;
        Update: Partial<Edition>;
        Relationships: [];
      };
      edition_prices: {
        Row: EditionPrice;
        Insert: Partial<EditionPrice>;
        Update: Partial<EditionPrice>;
        Relationships: [];
      };
      edition_sessions: {
        Row: EditionSession;
        Insert: Partial<EditionSession>;
        Update: Partial<EditionSession>;
        Relationships: [];
      };
      monthly_plans: {
        Row: {
          id: string;
          month: string;
          institutional_target: number;
          demand_target: number;
          status: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      enrollments: {
        Row: {
          id: string;
          edition_id: string;
          person_id: string;
          status: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: {
      icic_directory: {
        Row: import("@/modules/registrations/types").DirectoryRow;
        Relationships: [];
      };
    };
    Functions: {
      icic_portal_new_contacts: {
        Args: Record<string, never>;
        Returns: {
          request_id: string; full_name: string; email: string | null; phone: string | null; course: string;
          folio: string | null; interest_id: string; order_id: string | null; created_at: string; total: number;
        }[];
      };
      icic_mark_contacted: {
        Args: { p_request: string; actor: string };
        Returns: undefined;
      };
      icic_choose_price: {
        Args: {i_id:string|null; o_id:string|null; price_id:string; invoice:boolean; expected:number; public_discount:boolean};
        Returns: string;
      };
      icic_edit_registration: {
        Args: { record_id: string; changes: Record<string, string | number | boolean | null> };
        Returns: undefined;
      };
      icic_registration_list: {
        Args: Record<never, never>;
        Returns: {order_id:string; course:string; edition:string; participants:string; total:number|null; paid:number; reviewing:boolean; edition_id:string; price_type:string|null; requires_invoice:boolean|null}[];
      };
      icic_set_registration_price: {
        Args: {o_id:string; price_id:string; invoice:boolean; expected:number};
        Returns: undefined;
      };
      icic_capture_registration: {
        Args: { p_request_id: string; p_payload: CapturePayload & {public_discount:boolean; edition_id:string; price_id:string; invoice:boolean; expected:number} };
        Returns: CaptureResult;
      };
      icic_billing: {
        Args: Record<never, never>;
        Returns: {order_id:string; course:string; edition:string; participants:string; total:number|null; paid:number; reviewing:boolean}[];
      };
      icic_pre_register: {
        Args: {i_id:string; price_id:string; invoice:boolean; expected:number};
        Returns: string;
      };
      icic_record_payment: {
        Args: {o_id:string; actor:string; method_in:string; ref_in:string; amount_in:number; expected_balance:number};
        Returns: number;
      };
      icic_payment_history: {
        Args: {order_ids:string[]};
        Returns: {order_id:string; entries:{id:string; amount:number; method:string; reference:string|null; date:string}[]}[];
      };
      icic_settle: {
        Args: {o_id:string; actor:string; method_in:string; ref_in:string; expected:number};
        Returns: undefined;
      };
      icic_edition_deletion_review: {
        Args: { p_edition_id: string };
        Returns: unknown;
      };
      icic_delete_edition: {
        Args: {
          p_edition_id: string;
          p_revision: string;
          p_confirmation: string;
        };
        Returns: string;
      };
      icic_course_deletion_review: {
        Args: { p_course_id: string };
        Returns: unknown;
      };
      icic_delete_course: {
        Args: {
          p_course_id: string;
          p_revision: string;
          p_confirmation: string;
        };
        Returns: string;
      };
      icic_capture_portal_interest: {
        Args: {
          p_request_id: string;
          p_edition_id: string;
          p_payload: PortalPayload;
        };
        Returns: undefined;
      };
      icic_tracking: {
        Args: { p_id: string };
        Returns: TrackingData | null;
      };
      icic_attach_document: {
        Args: { p_id: string; p_kind: string; p_path: string; p_name: string; p_mime: string; p_size: number };
        Returns: undefined;
      };
      icic_review_payment: {
        Args: {
          p_payment: string; actor: string; approve: boolean; ref_in: string | null;
          amount_in: number | null; expected_balance: number | null; reason: string | null;
        };
        Returns: number | null;
      };
      icic_capture_portal_registration: {
        Args: {
          p_request_id: string;
          p_edition_id: string;
          p_payload: PortalPayload;
          p_registration: PortalRegistration;
        };
        Returns: string;
      };
      icic_finish_portal_interest: {
        Args: {
          p_request_id: string;
          p_person_id?: string;
          p_shared?: boolean;
        };
        Returns: undefined;
      };
      icic_capture_interest: {
        Args: { p_request_id: string; p_payload: CapturePayload };
        Returns: CaptureResult;
      };
      icic_interest_is_pending: { Args: { i: Interest }; Returns: boolean };
      icic_link_interest: {
        Args: { p_interest_id: string; p_course_id: string };
        Returns: undefined;
      };
      icic_interest_topics: {
        Args: { p_period?: string; p_unassigned?: boolean };
        Returns: { topic: string; people_count: number }[];
      };
      icic_course_interest_counts: {
        Args: {
          p_course_ids?: string[];
          p_period?: string;
          p_unassigned?: boolean;
        };
        Returns: {
          course_id: string;
          title: string;
          people_count: number;
          preinscribed_count: number;
          confirmed_count: number;
        }[];
      };
      icic_individual_interests: {
        Args: {
          p_course_id?: string;
          p_topic?: string;
          p_person_id?: string;
          p_outside?: boolean;
          p_open_only?: boolean;
          p_period?: string;
          p_unassigned?: boolean;
          p_edition_id?: string;
        };
        Returns: Interest[];
        SetofOptions: {
          from: "*";
          to: "interests";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      icic_save_edition: {
        Args: { p_id: string; p_revision: number; p_payload: EditionPayload };
        Returns: string;
      };
      icic_save_edition_program: {
        Args: { p_id: string; p_revision: number; p_payload: EditionPayload };
        Returns: string;
      };
      icic_edition_enrollment_counts: {
        Args: { p_edition_ids: string[] };
        Returns: {
          edition_id: string;
          preinscribed_count: number;
          confirmed_count: number;
          linked_requests: number;
        }[];
      };
      icic_set_interest_period: {
        Args: {
          p_interest_id: string;
          p_period: string;
          p_edition_id?: string;
        };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
