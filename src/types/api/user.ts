import type { EntityRef } from "./entity";

/** app/Http/Resources/UserResource.php */
export interface UserResource {
  id: number;
  name: string;
  email: string;
  role: "admin" | "user";
  entity_id: number | null;
  employee_id: number | null;
  entity?: EntityRef | null;
  employee?: { id: number; nik: string; name: string } | null;
}

/** AuthController@login */
export interface LoginResponse {
  token: string;
  /** Saat token berhenti berlaku (ISO 8601). */
  expires_at?: string;
  user: UserResource;
}
