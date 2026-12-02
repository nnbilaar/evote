export type EventStatus = "draft" | "open" | "closed";
export type OrderStatus = "pending" | "paid" | "cancelled";

export interface EventRow {
  id: number;
  slug: string;
  title: string;
  description: string;
  status: EventStatus;
}

export interface Candidate {
  id: number;
  event_id: number;
  number: number;
  name: string;
  origin: string;
  description: string;
}

export interface CandidateResult extends Candidate {
  votes: number;
}

export interface Product {
  id: number;
  event_id: number;
  name: string;
  description: string;
  kind: "ballot" | "product";
  price: number;
  ballots_per_unit: number;
  active: number;
}

export interface Order {
  id: number;
  code: string;
  event_id: number;
  product_id: number;
  quantity: number;
  buyer_name: string;
  buyer_email: string;
  total: number;
  status: OrderStatus;
  created_at: string;
  paid_at: string | null;
}

export interface Ballot {
  id: number;
  code: string;
  order_id: number;
  event_id: number;
  candidate_id: number | null;
  used_at: string | null;
}
