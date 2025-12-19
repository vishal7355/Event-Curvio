
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Ticket, Users, Image as ImageIcon, ArrowLeft, Loader2, Save, Mail, Code } from 'lucide-react';
import { AppState, Event } from '../types';
import { dbService } from '../firebase';

interface CreateEventProps {
  appState: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
}

const CreateEvent: React.FC<CreateEventProps> = ({ appState, updateState }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [activeSection, setActiveSection] = useState<'details' | 'email'>('details');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    location: '',
    ticketPrice: 0,
    totalCapacity: 100,
    bannerUrl: 'https://picsum.photos/1200/600?random=' + Math.floor(Math.random() * 1000),
    emailSubject: 'Ticket Confirmed: {{event_title}}',
    emailBody: 'Hi {{attendee_name}},\n\nYou are all set! Your registration for {{event_title}} is confirmed. We look forward to seeing you at {{event_location}} on {{event_date}}.\n\nYour Ticket ID: {{ticket_id}}',
    emailFooter: 'Best regards,\nThe {{event_title}} Team',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const newEvent: Event = {
        id: `ev-${Date.now()}`,
        userId: appState.currentUser?.id || '',
        ...formData,
        createdAt: new Date().toISOString(),
      };

      // Save to Firestore
      await dbService.saveEvent(newEvent);

      updateState(prev => ({ ...prev, events: [newEvent, ...prev.events] }));
      navigate('/dashboard');
    } catch (err) {
      alert('Failed to create event. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <button 
        onClick={() => navigate('/dashboard')}
        className="flex items-center gap-2 text-slate-500 hover:text-indigo-600 transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </button>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden">
        <div className="h-48 bg-slate-100 relative group overflow-hidden">
          <img 
            src={formData.bannerUrl} 
            alt="Event Banner Preview" 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-slate-900/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <button 
              type="button"
              onClick={() => setFormData(p => ({ ...p, bannerUrl: `https://picsum.photos/1200/600?random=${Math.random()}` }))}
              className="bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-bold flex items-center gap-2 shadow-lg"
            >
              <ImageIcon className="w-4 h-4" />
              Generate New Banner
            </button>
          </div>
        </div>

        <div className="flex border-b border-slate-100">
          <button 
            type="button"
            onClick={() => setActiveSection('details')}
            className={`flex-1 py-4 text-sm font-bold border-b-2 transition-all ${activeSection === 'details' ? 'border-indigo-600 text-indigo-600 bg-indigo-50/30' : 'border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50/50'}`}
          >
            1. Event Details
          </button>
          <button 
            type="button"
            onClick={() => setActiveSection('email')}
            className={`flex-1 py-4 text-sm font-bold border-b-2 transition-all ${activeSection === 'email' ? 'border-indigo-600 text-indigo-600 bg-indigo-50/30' : 'border-transparent text-slate-400 hover:text-slate-600 hover:bg-slate-50/50'}`}
          >
            2. Email Customization
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8 animate-in fade-in duration-500">
          {activeSection === 'details' ? (
            <>
              <div>
                <h2 className="text-2xl font-bold text-slate-900 mb-2 tracking-tight">Launch Your Event</h2>
                <p className="text-slate-500 text-sm font-medium">Describe your vision and reach your audience globally.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Event Title</label>
                  <input 
                    required
                    type="text" 
                    value={formData.title}
                    onChange={e => setFormData(p => ({ ...p, title: e.target.value }))}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-semibold"
                    placeholder="e.g. Annual Tech Conference 2024"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Description</label>
                  <textarea 
                    required
                    rows={4}
                    value={formData.description}
                    onChange={e => setFormData(p => ({ ...p, description: e.target.value }))}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none font-medium text-slate-600"
                    placeholder="What's the agenda? Who are the speakers? Give people a reason to attend..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Date & Time</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      required
                      type="datetime-local" 
                      value={formData.date}
                      onChange={e => setFormData(p => ({ ...p, date: e.target.value }))}
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Location</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      required
                      type="text" 
                      value={formData.location}
                      onChange={e => setFormData(p => ({ ...p, location: e.target.value }))}
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium"
                      placeholder="Venue Name or Online Link"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Ticket Price (₹)</label>
                  <div className="relative">
                    <Ticket className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      required
                      type="number" 
                      min="0"
                      value={formData.ticketPrice}
                      onChange={e => setFormData(p => ({ ...p, ticketPrice: parseInt(e.target.value) || 0 }))}
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold"
                      placeholder="0 for Free"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Total Capacity</label>
                  <div className="relative">
                    <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      required
                      type="number" 
                      min="1"
                      value={formData.totalCapacity}
                      onChange={e => setFormData(p => ({ ...p, totalCapacity: parseInt(e.target.value) || 100 }))}
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold"
                      placeholder="Max Attendees"
                    />
                  </div>
                </div>
              </div>
              <div className="flex justify-end pt-4">
                <button 
                  type="button"
                  onClick={() => setActiveSection('email')}
                  className="bg-slate-900 text-white px-8 py-3.5 rounded-xl font-bold hover:bg-slate-800 transition-all shadow-lg active:scale-95"
                >
                  Next: Email Setup
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1">
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Confirmations & Communication</h2>
                <p className="text-slate-500 text-sm font-medium">Design the experience your attendees get right after registration.</p>
              </div>

              <div className="grid grid-cols-1 gap-6">
                <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 uppercase tracking-widest">
                    <Code className="w-4 h-4" />
                    Smart Placeholders
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['attendee_name', 'event_title', 'ticket_id'].map(p => (
                      <span key={p} className="bg-white px-2 py-0.5 rounded-md text-[10px] font-mono border border-indigo-100 text-indigo-500 shadow-sm">
                        {"{{" + p + "}}"}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Email Subject Line</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      required
                      type="text" 
                      value={formData.emailSubject}
                      onChange={e => setFormData(p => ({ ...p, emailSubject: e.target.value }))}
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Confirmation Message</label>
                  <textarea 
                    required
                    rows={6}
                    value={formData.emailBody}
                    onChange={e => setFormData(p => ({ ...p, emailBody: e.target.value }))}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none font-medium text-slate-600 leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Footer / Signature</label>
                  <input 
                    type="text" 
                    value={formData.emailFooter}
                    onChange={e => setFormData(p => ({ ...p, emailFooter: e.target.value }))}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium"
                    placeholder="e.g. Terms & Conditions apply"
                  />
                </div>
              </div>

              <div className="flex justify-between items-center pt-8 border-t border-slate-100">
                <button 
                  type="button"
                  onClick={() => setActiveSection('details')}
                  className="text-slate-400 font-bold hover:text-slate-600 transition-colors"
                >
                  Edit Details
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-2 px-12 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-indigo-700 shadow-xl disabled:opacity-70 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Save className="w-5 h-5" /> Live Now</>}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};

export default CreateEvent;
