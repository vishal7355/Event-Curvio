
export type UserRole = 'admin' | 'host' | 'user';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isApproved: boolean;
  companyName?: string;
  logoUrl?: string;
}

export interface Event {
  id: string;
  userId: string;
  title: string;
  description: string;
  date: string;
  location: string;
  ticketPrice: number; // 0 for free
  totalCapacity: number;
  bannerUrl: string;
  createdAt: string;
  // Email Customization
  emailSubject?: string;
  emailBody?: string;
  emailFooter?: string;
}

export interface Ticket {
  id: string;
  eventId: string;
  userId: string;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone: string;
  isCheckedIn: boolean;
  paymentId?: string;
  qrCode: string;
}

export interface AppState {
  currentUser: User | null;
  users: User[];
  events: Event[];
  tickets: Ticket[];
}
