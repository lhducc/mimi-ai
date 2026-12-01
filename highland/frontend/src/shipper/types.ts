export type DeliveryStatus = 'UNASSIGNED' | 'ASSIGNED' | 'PICKED_UP' | 'DELIVERED' | 'FAILED';

export interface User {
  id: string | number;
  name: string;
  phone: string;
  email?: string | null;
  role: 'CUSTOMER' | 'ADMIN' | 'SHIPPER';
  avatar_url?: string | null;
  created_at?: string;
}

export interface AuthResponse {
  token: string;
  expires_at: string;
  user: User;
}

export interface Shipper {
  id: string | number;
  name: string;
  phone: string;
  avatar_url?: string | null;
  vehicle_type?: string | null;
  plate_number?: string | null;
  rating?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  online: boolean;
}

export interface Delivery {
  status: DeliveryStatus;
  shipper?: Shipper | null;
  assigned_at?: string | null;
  picked_up_at?: string | null;
  delivered_at?: string | null;
  distance_km?: number | null;
  eta_minutes?: number | null;
  shipping_fee?: number | null;
  failure_reason?: string | null;
  pickup: { store_id: string; store_name: string; latitude: number; longitude: number };
  dropoff: {
    address_line: string;
    latitude: number;
    longitude: number;
    receiver_name?: string | null;
    receiver_phone?: string | null;
    note?: string | null;
  };
}

export interface Job {
  order_id: string;
  order_code: string;
  status: DeliveryStatus | string;
  order_status: string;
  items_summary?: string | null;
  total: number;
  payment_status: string;
  delivery: Delivery;
  customer?: { name?: string | null; phone?: string | null } | null;
  shipper_fee: number;
  created_at?: string;
}

export interface Me {
  shipper: Shipper;
  today: { delivered: number; earnings: number; distance_km: number };
  active_jobs: Job[];
}

export interface Earnings {
  total: number;
  jobs: number;
  per_day: { date: string; jobs: number; earnings: number }[];
  per_job: { order_code: string; delivered_at: string; fee: number; distance_km: number }[];
}
