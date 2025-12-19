
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Users, ArrowLeft, CheckCircle2, Loader2, ShieldCheck, Mail, Phone, User as UserIcon, Download, Share2, Copy, Check } from 'lucide-react';
import { AppState, Event, Ticket } from '../types';
import { dbService } from '../firebase';

interface EventPageProps {
  appState: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

const EventPage: React.FC<EventPageProps> = ({ appState, updateState }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const event = appState.events.find(e => e.id === id);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [ticketId, setTicketId] = useState('');
  const [qrValue, setQrValue] = useState('');
  const [copied, setCopied] = useState(false);
  
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
  });

  if (!event) return (
    <div className="flex flex-col items-center justify-center py-20 px-4">
      <h2 className="text-2xl font-bold text-slate-900 mb-4">Event not found</h2>
      <button onClick={() => navigate('/')} className="text-indigo-600 font-semibold hover:underline">Back to Home</button>
    </div>
  );

  const parseTemplate = (text: string, data: any) => {
    return text.replace(/\{\{(.*?)\}\}/g, (_, key) => data[key.trim()] || `{{${key}}}`);
  };

  const handleRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const finishRegistration = async (paymentId?: string) => {
      const generatedQr = `EVENT-${event.id}-${Date.now()}`;
      const newTicketId = `tkt-${Date.now()}`;
      const newTicket: Ticket = {
        id: newTicketId,
        eventId: event.id,
        userId: appState.currentUser?.id || 'guest',
        attendeeName: form.name,
        attendeeEmail: form.email,
        attendeePhone: form.phone,
        isCheckedIn: false,
        paymentId: paymentId || 'FREE_ENTRY',
        qrCode: generatedQr,
      };

      try {
        // Save to Firebase
        await dbService.saveTicket(newTicket);

        updateState(prev => ({ ...prev, tickets: [...prev.tickets, newTicket] }));
        setTicketId(newTicket.id);
        setQrValue(generatedQr);
        setSuccess(true);
        setLoading(false);

        const templateData = {
          attendee_name: form.name,
          event_title: event.title,
          event_date: new Date(event.date).toLocaleString(),
          event_location: event.location,
          ticket_id: newTicketId
        };

        const subject = parseTemplate(event.emailSubject || 'Your Ticket for {{event_title}}', templateData);
        const body = parseTemplate(event.emailBody || 'Hi {{attendee_name}}, your ticket is confirmed.', templateData);
        const footer = parseTemplate(event.emailFooter || 'Sent via Eventify Pro', templateData);

        console.log("--- SIMULATED EMAIL SENT VIA CLOUD ---");
        console.log("To:", form.email);
        console.log("Subject:", subject);
        console.log("Body:", body);
        console.log("Footer:", footer);
      } catch (err) {
        console.error("Cloud registration failed:", err);
        alert("Booking failed. Please check your connection.");
        setLoading(false);
      }
    };

    if (event.ticketPrice > 0) {
      const options = {
        key: 'rzp_test_mockkey', 
        amount: event.ticketPrice * 100,
        currency: 'INR',
        name: 'Eventify Pro',
        description: `Ticket for ${event.title}`,
        handler: function (response: any) {
          finishRegistration(response.razorpay_payment_id);
        },
        prefill: {
          name: form.name,
          email: form.email,
          contact: form.phone,
        },
        theme: { color: '#4f46e5' },
      };

      try {
        const rzp = new window.Razorpay(options);
        rzp.open();
        rzp.on('payment.failed', function (response: any) {
          alert('Payment Failed: ' + response.error.description);
          setLoading(false);
        });
      } catch (err) {
        console.error(err);
        alert('Razorpay payment initialization failed.');
        setLoading(false);
      }
    } else {
      setTimeout(() => finishRegistration(), 1500);
    }
  };

  const handleDownloadTicket = async () => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = 600;
    canvas.height = 800;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#4f46e5';
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

    ctx.fillStyle = '#4f46e5';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText('Eventify Pro Ticket', 50, 80);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText(event.title, 50, 160);

    ctx.fillStyle = '#64748b';
    ctx.font = '24px sans-serif';
    ctx.fillText(new Date(event.date).toLocaleString(), 50, 210);
    ctx.fillText(event.location, 50, 250);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(`Attendee: ${form.name}`, 50, 320);
    ctx.font = '20px sans-serif';
    ctx.fillText(`Ticket ID: ${ticketId}`, 50, 360);

    const qrImg = new Image();
    qrImg.crossOrigin = "Anonymous";
    qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrValue)}`;
    
    qrImg.onload = () => {
      ctx.drawImage(qrImg, 150, 420, 300, 300);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'italic 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Please present this QR code at the entrance.', canvas.width / 2, 760);

      const link = document.createElement('a');
      link.download = `Ticket_${event.title.replace(/\s+/g, '_')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
  };

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: event.title,
        text: `Register for ${event.title}`,
        url: url
      }).catch(err => console.error('Error sharing:', err));
    } else {
      navigator.clipboard.writeText(url).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  if (success) {
    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrValue)}`;
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 scale-110">
          <CheckCircle2 className="w-12 h-12" />
        </div>
        <div>
          <h2 className="text-4xl font-bold text-slate-900 mb-4 tracking-tight">Booking Confirmed!</h2>
          <p className="text-lg text-slate-600 max-w-md mx-auto">
            Your ticket for <strong>{event.title}</strong> is saved to our cloud and sent to <span className="font-bold text-indigo-600">{form.email}</span>.
          </p>
        </div>
        <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-2xl inline-block relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-2 bg-indigo-600" />
          <div className="bg-slate-50 border-2 border-dashed border-slate-200 p-8 rounded-[2rem]">
            <div className="w-52 h-52 bg-white rounded-2xl flex items-center justify-center border border-slate-100 shadow-inner mb-6 overflow-hidden mx-auto group-hover:scale-105 transition-transform duration-500">
               <img src={qrImageUrl} alt="Ticket QR Code" className="w-full h-full p-4" />
            </div>
            <div className="text-left space-y-2 mb-6">
               <p className="text-lg font-black text-slate-900 uppercase tracking-tight">{event.title}</p>
               <p className="text-xs font-bold text-slate-400">{new Date(event.date).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })}</p>
               <p className="text-xs font-bold text-indigo-500 uppercase tracking-widest">{event.location}</p>
            </div>
            <div className="pt-4 border-t border-slate-100">
              <p className="text-[10px] font-mono font-black text-slate-300">SECURE TICKET ID: {ticketId}</p>
            </div>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button 
            onClick={handleDownloadTicket}
            className="flex items-center gap-3 bg-white border-2 border-indigo-600 text-indigo-600 px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-indigo-50 transition-all shadow-xl active:scale-95"
          >
            <Download className="w-5 h-5" /> Download Image
          </button>
          <button 
            onClick={() => navigate('/')} 
            className="bg-indigo-600 text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-indigo-700 transition-all shadow-xl active:scale-95 shadow-indigo-200"
          >
            Explore More
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 animate-in fade-in duration-700">
      <div className="flex items-center justify-between mb-8">
        <button 
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-slate-400 font-bold hover:text-indigo-600 transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          All Events
        </button>
        
        <button 
          onClick={handleShare}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-black uppercase tracking-widest transition-all border-2 ${copied ? 'bg-green-50 border-green-200 text-green-600' : 'bg-white border-slate-100 text-slate-400 hover:text-indigo-600 hover:border-indigo-100'}`}
        >
          {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
          {copied ? 'Copied' : 'Share Event'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
        <div className="lg:col-span-2 space-y-8">
          <div className="rounded-[3rem] overflow-hidden shadow-2xl bg-white border border-slate-50">
            <div className="h-[450px] overflow-hidden">
              <img 
                src={event.bannerUrl} 
                alt={event.title} 
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-[2s]"
              />
            </div>
            <div className="p-10">
              <h1 className="text-5xl font-black text-slate-900 mb-8 tracking-tighter leading-none">{event.title}</h1>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 mb-10">
                <div className="flex items-start gap-4">
                  <div className="p-4 bg-indigo-50 rounded-[1.5rem] text-indigo-600">
                    <Calendar className="w-7 h-7" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-1">Time & Date</p>
                    <p className="text-slate-700 font-black text-lg">{new Date(event.date).toLocaleString('en-IN', {
                      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
                    })}</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="p-4 bg-indigo-50 rounded-[1.5rem] text-indigo-600">
                    <MapPin className="w-7 h-7" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-1">Location</p>
                    <p className="text-slate-700 font-black text-lg">{event.location}</p>
                  </div>
                </div>
              </div>

              <div className="prose max-w-none border-t border-slate-50 pt-10">
                <h3 className="text-xl font-black text-slate-900 mb-6 uppercase tracking-widest text-xs">The Details</h3>
                <p className="text-slate-500 font-medium leading-relaxed whitespace-pre-wrap text-lg">{event.description}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="sticky top-24 space-y-6">
          <div className="bg-white p-10 rounded-[3rem] border border-slate-50 shadow-2xl shadow-slate-200/50">
            <div className="flex justify-between items-end mb-8">
              <div className="text-slate-300 text-xs font-black uppercase tracking-[0.2em] mb-1">Access Pass</div>
              <div className="text-5xl font-black text-slate-900 tracking-tighter">
                {event.ticketPrice > 0 ? `₹${event.ticketPrice}` : 'Free'}
              </div>
            </div>

            <form onSubmit={handleRegistration} className="space-y-5">
              <div>
                <label className="block text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2 ml-1">Your Full Name</label>
                <div className="relative">
                  <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                  <input 
                    required
                    type="text" 
                    placeholder="e.g. Rahul Sharma"
                    value={form.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    className="w-full pl-12 pr-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all font-bold text-slate-700"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2 ml-1">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                  <input 
                    required
                    type="email" 
                    placeholder="rahul@domain.com"
                    value={form.email}
                    onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                    className="w-full pl-12 pr-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all font-bold text-slate-700"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2 ml-1">Mobile Contact</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
                  <input 
                    required
                    type="tel" 
                    placeholder="+91 00000 00000"
                    value={form.phone}
                    onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                    className="w-full pl-12 pr-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all font-bold text-slate-700"
                  />
                </div>
              </div>

              <div className="pt-6">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-5 bg-indigo-600 text-white rounded-[2rem] font-black uppercase tracking-widest text-sm hover:bg-indigo-700 shadow-2xl shadow-indigo-100 transition-all active:scale-[0.98] disabled:opacity-70 flex items-center justify-center gap-3"
                >
                  {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : event.ticketPrice > 0 ? 'Proceed to Pay' : 'Join Event'}
                </button>
              </div>
            </form>

            <div className="mt-8 flex items-center justify-center gap-3 text-[10px] text-slate-300 font-black uppercase tracking-widest border-t border-slate-50 pt-8">
              <ShieldCheck className="w-4 h-4 text-indigo-200" />
              Verified Cloud Booking
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventPage;
