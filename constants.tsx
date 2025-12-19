
import { Event, User, Ticket } from './types';

export const MOCK_USERS: User[] = [
  {
    id: 'admin-1',
    email: 'rajuril.you@gmail.com',
    name: 'Main Admin',
    role: 'admin',
    isApproved: true,
  },
  {
    id: 'host-1',
    email: 'vishalsingh30184@gmail.com',
    name: 'Vishal Singh',
    role: 'host',
    isApproved: true,
  }
];

export const MOCK_EVENTS: Event[] = [
  {
    id: 'event-1',
    userId: 'host-1',
    title: 'Tech Summit 2024',
    description: 'The largest technology gathering in the valley.',
    date: '2024-12-25T10:00:00Z',
    location: 'Silicon Valley Convention Center',
    ticketPrice: 99,
    totalCapacity: 500,
    bannerUrl: 'https://picsum.photos/800/400?random=1',
    createdAt: new Date().toISOString(),
    emailSubject: 'Your Ticket for {{event_title}}',
    emailBody: 'Hi {{attendee_name}},\n\nThanks for registering for {{event_title}}! We are excited to see you on {{event_date}} at {{event_location}}.\n\nYour Ticket ID is: {{ticket_id}}',
    emailFooter: 'Sent via Eventify Pro. Contact support if you have questions.'
  }
];

export const MOCK_TICKETS: Ticket[] = [
  {
    id: 'ticket-1',
    eventId: 'event-1',
    userId: 'user-99',
    attendeeName: 'John Doe',
    attendeeEmail: 'john@example.com',
    attendeePhone: '1234567890',
    isCheckedIn: false,
    qrCode: 'TICKET-EVENT-1-ADMIN-1',
  }
];
