export type Role = 'farmer' | 'owner' | '';

export interface User {
  name: string;
  phone: string;
  role: Role;
  loc: string;
}

export interface Vehicle {
  id: string;
  name: string;
  price: number;
  rate: string;
  cat: string;
  stars: string;
  emoji: string;
  img: string;
  owner: string;
  ownerPhone: string;
  desc: string;
  specs: string[];
}

export interface Booking {
  id: string;
  vehicle: string;
  img: string;
  emoji: string;
  date: string;
  hours: number;
  amount: number;
  loc: string;
  farmerPhone: string;
  farmerName: string;
  ownerPhone: string;
  status: 'pending' | 'accepted' | 'declined' | 'upcoming' | 'completed';
}

export interface OwnerStats {
  vehicles: number;
  bookings: number;
  rating: number;
  totalEarnings: number;
}
