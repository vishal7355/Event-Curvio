
import { initializeApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  getDocs, 
  setDoc, 
  doc, 
  updateDoc, 
  query, 
  where,
  Timestamp 
} from "firebase/firestore";
import { User, Event, Ticket } from "./types";

// NOTE: Replace these with your actual Firebase configuration from the Firebase Console
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "your-sender-id",
  appId: "your-app-id"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// Service functions for Firestore
export const dbService = {
  // Fetch all initial data
  async getInitialState() {
    try {
      const usersSnap = await getDocs(collection(db, "users"));
      const eventsSnap = await getDocs(collection(db, "events"));
      const ticketsSnap = await getDocs(collection(db, "tickets"));

      return {
        users: usersSnap.docs.map(d => d.data() as User),
        events: eventsSnap.docs.map(d => d.data() as Event),
        tickets: ticketsSnap.docs.map(d => d.data() as Ticket)
      };
    } catch (error) {
      console.error("Error fetching initial state from Firestore:", error);
      return null;
    }
  },

  // Users
  async saveUser(user: User) {
    await setDoc(doc(db, "users", user.id), user);
  },

  async updateUser(userId: string, updates: Partial<User>) {
    await updateDoc(doc(db, "users", userId), updates);
  },

  // Events
  async saveEvent(event: Event) {
    await setDoc(doc(db, "events", event.id), event);
  },

  async updateEvent(eventId: string, updates: Partial<Event>) {
    await updateDoc(doc(db, "events", eventId), updates);
  },

  // Tickets
  async saveTicket(ticket: Ticket) {
    await setDoc(doc(db, "tickets", ticket.id), ticket);
  },

  async updateTicket(ticketId: string, updates: Partial<Ticket>) {
    await updateDoc(doc(db, "tickets", ticketId), updates);
  }
};
