export type User = {
  id: number;
  name: string;
  email: string;
};

export type Doctor = {
  id: number;
  name: string;
  specialty: string;
};

export type Appointment = {
  id: number;
  doctor_id: number;
  doctor: string;
  specialty: string;
  starts_at: string;
  status: 'planned' | 'cancelled' | string;
};

export type PatientRecord = {
  id: number;
  title: string;
  details: string | null;
  doctor_id: number | null;
  doctor: string | null;
  created_at: string | null;
};

export type ApiCollection<T> = {
  data: T[];
  links?: {
    next?: string | null;
    prev?: string | null;
  };
  meta?: {
    current_page?: number;
    last_page?: number;
    per_page?: number;
    total?: number;
  };
};

export type ApiResource<T> = {
  data: T;
};
