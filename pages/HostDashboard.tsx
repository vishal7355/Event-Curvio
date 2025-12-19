
import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Calendar, MapPin, Users, Ticket as TicketIcon, Scan, ChevronRight, Search, X, Download, CheckCircle2, AlertCircle, QrCode, Copy, Check, Mail, Code, User, Phone } from 'lucide-react';
import { AppState, Event, Ticket } from '../types';
import { dbService } from '../firebase';

interface HostDashboardProps {
  appState: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
}

declare const Html5Qrcode: any;

const HostDashboard: React.FC<HostDashboardProps> = ({ appState, updateState }) => {
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [editingTemplateEventId, setEditingTemplateEventId] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [scanResult, setScanResult] = useState<{ success: boolean; message: string; ticket?: Ticket } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scannerRef = useRef<any>(null);
  const qrRegionId = "qr-reader";

  // Template editing local state
  const [templateForm, setTemplateForm] = useState({
    subject: '',
    body: '',
    footer: ''
  });

  const userEvents = appState.events.filter(e => e.userId === appState.currentUser?.id);
  const selectedEvent = appState.events.find(e => e.id === selectedEventId);
  const attendees = appState.tickets.filter(t => t.eventId === selectedEventId);

  const totalRegistrations = appState.tickets.filter(t => userEvents.some(e => e.id === t.eventId)).length;
  const totalCheckins = appState.tickets.filter(t => userEvents.some(e => e.id === t.eventId) && t.isCheckedIn).length;

  const startScanner = async () => {
    try {
      const html5QrCode = new Html5Qrcode(qrRegionId);
      scannerRef.current = html5QrCode;
      const config = { fps: 15, qrbox: { width: 250, height: 250 } };
      await html5QrCode.start({ facingMode: "environment" }, config, handleScanSuccess, () => {});
    } catch (err) {
      console.error("Scanner failed to start:", err);
    }
  };

  useEffect(() => {
    if (showScanner && !scanResult) {
      startScanner();
    }
    return () => { 
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, [showScanner, scanResult]);

  const handleScanSuccess = async (decodedText: string) => {
    const ticket = appState.tickets.find(t => t.qrCode === decodedText);
    
    if (ticket) {
      if (ticket.isCheckedIn) {
        setScanResult({ success: false, message: `Already checked in`, ticket });
      } else {
        // Update Firebase
        try {
          await dbService.updateTicket(ticket.id, { isCheckedIn: true });
          
          updateState(prev => ({
            ...prev,
            tickets: prev.tickets.map(t => t.qrCode === decodedText ? { ...t, isCheckedIn: true } : t)
          }));
          setScanResult({ success: true, message: `Check-in Successful`, ticket: { ...ticket, isCheckedIn: true } });
        } catch (err) {
          console.error("Check-in failed:", err);
          setScanResult({ success: false, message: "Database Sync Failed" });
        }
      }
    } else {
      setScanResult({ success: false, message: "Invalid Ticket QR Code" });
    }

    // Stop scanner to show the results card
    if (scannerRef.current) {
      scannerRef.current.stop().catch(console.error);
    }
  };

  const handleNextScan = () => {
    setScanResult(null);
  };

  const handleDoneScanning = () => {
    if (scannerRef.current?.isScanning) {
      scannerRef.current.stop().then(() => {
        setShowScanner(false);
        setScanResult(null);
      }).catch(() => {
        setShowScanner(false);
        setScanResult(null);
      });
    } else {
      setShowScanner(false);
      setScanResult(null);
    }
  };

  const handleCopyLink = (eventId: string) => {
    const url = `${window.location.origin}${window.location.pathname}#/event/${eventId}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(eventId);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleOpenTemplateEditor = (event: Event) => {
    setTemplateForm({
      subject: event.emailSubject || 'Ticket Confirmed: {{event_title}}',
      body: event.emailBody || 'Hi {{attendee_name}},\n\nYour registration for {{event_title}} is confirmed.',
      footer: event.emailFooter || 'Sent via Eventify Pro'
    });
    setEditingTemplateEventId(event.id);
  };

  const handleSaveTemplate = async () => {
    if (!editingTemplateEventId) return;

    try {
      await dbService.updateEvent(editingTemplateEventId, {
        emailSubject: templateForm.subject,
        emailBody: templateForm.body,
        emailFooter: templateForm.footer
      });

      updateState(prev => ({
        ...prev,
        events: prev.events.map(e => e.id === editingTemplateEventId ? {
          ...e,
          emailSubject: templateForm.subject,
          emailBody: templateForm.body,
          emailFooter: templateForm.footer
        } : e)
      }));
      setEditingTemplateEventId(null);
    } catch (err) {
      alert("Failed to update template in cloud.");
    }
  };

  const handleDownloadCSV = () => {
    if (!attendees.length) return;
    const headers = ['Name', 'Email', 'Phone', 'Status', 'QR Code'];
    const rows = attendees.map(t => [t.attendeeName, t.attendeeEmail, t.attendeePhone, t.isCheckedIn ? 'Checked-In' : 'Registered', t.qrCode]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${selectedEvent?.title || 'attendees'}.csv`);
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadAttendeeQr = async (ticket: Ticket) => {
    try {
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(ticket.qrCode)}`;
      const response = await fetch(qrUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `QR_${ticket.attendeeName.replace(/\s+/g, '_')}_${ticket.id}.png`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      alert("Failed to download QR code.");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-700">
      <style>{`
        #qr-reader { border: none !important; }
        #qr-reader video { width: 100% !important; height: 100% !important; object-fit: cover !important; border-radius: 1.5rem !important; }
        #qr-reader__dashboard, #qr-reader__header_message { display: none !important; }
      `}</style>
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Host Hub</h1>
          <p className="text-slate-500 font-medium">Hello, {appState.currentUser?.name}! Your events are looking great.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowScanner(true)} className="flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 hover:bg-slate-50 shadow-sm transition-all active:scale-95">
            <Scan className="w-5 h-5 text-indigo-600" /> Live Scan
          </button>
          <Link to="/create-event" className="flex items-center gap-2 px-8 py-3 bg-indigo-600 text-white rounded-2xl text-sm font-bold hover:bg-indigo-700 shadow-xl shadow-indigo-100 active:scale-95 transition-all">
            <Plus className="w-5 h-5" /> Launch Event
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow group">
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">My Live Events</p>
          <p className="text-4xl font-black text-slate-900 group-hover:text-indigo-600 transition-colors">{userEvents.length}</p>
        </div>
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow group">
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Total Registrations</p>
          <p className="text-4xl font-black text-indigo-600">{totalRegistrations}</p>
        </div>
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow group">
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Success (Check-ins)</p>
          <p className="text-4xl font-black text-green-600">{totalCheckins}</p>
        </div>
      </div>

      <div className="space-y-6">
        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Management Suite</h2>
        {userEvents.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {userEvents.map(event => {
              const eventRegistrations = appState.tickets.filter(t => t.eventId === event.id);
              return (
                <div key={event.id} className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col md:flex-row hover:shadow-xl transition-all group">
                  <div className="w-full md:w-56 h-56 relative overflow-hidden">
                    <img src={event.bannerUrl} alt={event.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 to-transparent" />
                  </div>
                  <div className="flex-grow p-8 flex flex-col justify-between">
                    <div>
                      <h3 className="text-xl font-black text-slate-900 leading-tight mb-4 group-hover:text-indigo-600 transition-colors">{event.title}</h3>
                      <div className="space-y-2 mb-6">
                        <p className="text-xs font-bold text-slate-500 flex items-center gap-2"><Calendar className="w-4 h-4 text-indigo-500" /> {new Date(event.date).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                        <p className="text-xs font-bold text-slate-500 flex items-center gap-2"><MapPin className="w-4 h-4 text-indigo-500" /> {event.location}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between pt-6 border-t border-slate-50 gap-4">
                      <button onClick={() => setSelectedEventId(event.id)} className="text-indigo-600 font-black text-sm hover:translate-x-1 transition-transform flex items-center gap-2">
                        <Users className="w-4 h-4" /> {eventRegistrations.length} Joined
                      </button>
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleOpenTemplateEditor(event)} title="Edit Confirmation Email" className="p-2.5 rounded-xl bg-slate-50 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all">
                          <Mail className="w-5 h-5" />
                        </button>
                        <button onClick={() => handleCopyLink(event.id)} className={`p-2.5 rounded-xl transition-all ${copiedId === event.id ? 'bg-green-50 text-green-600' : 'bg-slate-50 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'}`}>
                          {copiedId === event.id ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                        </button>
                        <Link to={`/event/${event.id}`} className="p-2.5 bg-slate-50 rounded-xl hover:bg-slate-900 hover:text-white transition-all">
                          <ChevronRight className="w-5 h-5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-24 text-center bg-white rounded-[3rem] border-2 border-dashed border-slate-100 shadow-inner">
            <div className="p-6 bg-slate-50 rounded-full w-fit mx-auto mb-6">
              <TicketIcon className="w-12 h-12 text-slate-200" />
            </div>
            <p className="text-slate-400 font-bold text-lg mb-8">No events hosted yet.</p>
            <Link to="/create-event" className="bg-indigo-600 text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95">Launch First Event</Link>
          </div>
        )}
      </div>

      {/* Email Template Modal */}
      {editingTemplateEventId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xl z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[3rem] w-full max-w-xl p-10 space-y-8 shadow-2xl animate-in fade-in zoom-in duration-300">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">Email Experience</h3>
                <p className="text-sm text-slate-400 font-medium">Customize the confirmation flow</p>
              </div>
              <button onClick={() => setEditingTemplateEventId(null)} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><X className="w-6 h-6 text-slate-400" /></button>
            </div>
            <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100 flex flex-wrap gap-2">
              {['attendee_name', 'event_title', 'ticket_id'].map(p => (
                <span key={p} className="bg-white px-3 py-1 rounded-lg text-[10px] font-mono border border-indigo-100 shadow-sm text-indigo-600">{"{{" + p + "}}"}</span>
              ))}
            </div>
            <div className="space-y-6">
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Subject</label>
                <input value={templateForm.subject} onChange={e => setTemplateForm(p => ({ ...p, subject: e.target.value }))} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all font-bold text-slate-700" />
              </div>
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Body Content</label>
                <textarea rows={6} value={templateForm.body} onChange={e => setTemplateForm(p => ({ ...p, body: e.target.value }))} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all resize-none font-medium text-slate-600 leading-relaxed" />
              </div>
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Footer / Brand</label>
                <input value={templateForm.footer} onChange={e => setTemplateForm(p => ({ ...p, footer: e.target.value }))} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all font-bold text-slate-700" />
              </div>
            </div>
            <div className="pt-4 flex gap-4">
              <button onClick={() => setEditingTemplateEventId(null)} className="flex-1 py-4 border-2 border-slate-100 rounded-2xl font-black uppercase tracking-widest text-xs text-slate-400 hover:bg-slate-50 transition-all">Cancel</button>
              <button onClick={handleSaveTemplate} className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all">Save To Cloud</button>
            </div>
          </div>
        </div>
      )}

      {/* Attendee Details Modal */}
      {selectedEventId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xl z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[3rem] w-full max-w-5xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl animate-in fade-in zoom-in duration-300">
            <div className="p-8 border-b border-slate-50 flex items-center justify-between bg-slate-50/30">
              <div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">Attendee Roster</h3>
                <p className="text-sm text-slate-400 font-bold">{selectedEvent?.title}</p>
              </div>
              <div className="flex items-center gap-4">
                <button onClick={handleDownloadCSV} className="flex items-center gap-2 px-6 py-2.5 text-xs font-black uppercase tracking-widest text-indigo-600 bg-white border-2 border-indigo-50 rounded-xl hover:bg-indigo-50 transition-all">
                  <Download className="w-4 h-4" /> Export CSV
                </button>
                <button onClick={() => setSelectedEventId(null)} className="p-2.5 hover:bg-slate-100 rounded-full transition-all text-slate-400 hover:rotate-90"><X className="w-7 h-7" /></button>
              </div>
            </div>
            <div className="flex-grow overflow-y-auto p-2">
              <table className="w-full text-left">
                <thead className="sticky top-0 bg-white/80 backdrop-blur-md z-10">
                  <tr className="text-[10px] uppercase font-black text-slate-400 tracking-[0.2em]">
                    <th className="px-8 py-6">Attendee</th>
                    <th className="px-8 py-6">Communication</th>
                    <th className="px-8 py-6">Gate Status</th>
                    <th className="px-8 py-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {attendees.map(t => (
                    <tr key={t.id} className="hover:bg-slate-50/50 transition-all group">
                      <td className="px-8 py-6 font-black text-slate-900">{t.attendeeName}</td>
                      <td className="px-8 py-6">
                        <div className="text-sm font-bold text-slate-700">{t.attendeeEmail}</div>
                        <div className="text-xs font-medium text-slate-400">{t.attendeePhone}</div>
                      </td>
                      <td className="px-8 py-6">
                        <span className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${t.isCheckedIn ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-orange-50 text-orange-700 border border-orange-100'}`}>
                          <div className={`w-1.5 h-1.5 rounded-full ${t.isCheckedIn ? 'bg-green-500' : 'bg-orange-500 animate-pulse'}`} />
                          {t.isCheckedIn ? 'Admitted' : 'Registered'}
                        </span>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <button onClick={() => downloadAttendeeQr(t)} className="p-3 bg-white border border-slate-100 text-indigo-600 rounded-xl shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all">
                          <QrCode className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {attendees.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-8 py-20 text-center text-slate-300 font-bold italic">No attendees registered yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Redesigned QR Scanner Modal */}
      {showScanner && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-2xl z-[100] flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-[3.5rem] p-10 space-y-8 text-center shadow-2xl relative overflow-hidden animate-in fade-in zoom-in duration-500">
            <div className="flex justify-between items-center">
              <h3 className="text-2xl font-black text-slate-900 tracking-tight">Gate Entry</h3>
              <button onClick={handleDoneScanning} className="p-2 hover:bg-slate-100 rounded-full transition-all text-slate-400"><X className="w-7 h-7" /></button>
            </div>
            
            <div className="relative min-h-[350px] flex items-center justify-center">
              {!scanResult ? (
                <div id={qrRegionId} className="w-full rounded-[2.5rem] overflow-hidden border-[6px] border-indigo-50 bg-slate-50 aspect-square shadow-2xl"></div>
              ) : (
                <div className={`w-full flex flex-col items-center justify-center p-10 rounded-[2.5rem] transition-all shadow-2xl space-y-8 border-t-8 ${scanResult.success ? 'bg-green-50/50 border-green-500' : 'bg-red-50/50 border-red-500'}`}>
                   <div className={`p-6 rounded-full ${scanResult.success ? 'bg-green-500 text-white shadow-xl shadow-green-100' : 'bg-red-500 text-white shadow-xl shadow-red-100'}`}>
                      {scanResult.success ? <CheckCircle2 className="w-16 h-16" /> : <AlertCircle className="w-16 h-16" />}
                   </div>
                   
                   <div className="space-y-2">
                      <p className={`font-black text-3xl uppercase tracking-tighter ${scanResult.success ? 'text-green-700' : 'text-red-700'}`}>{scanResult.message}</p>
                      <p className="text-slate-400 font-bold text-sm tracking-wide">Verification Complete</p>
                   </div>

                   {scanResult.ticket && (
                     <div className="w-full bg-white rounded-3xl p-8 shadow-sm text-left border border-slate-100 space-y-6">
                        <div className="flex items-center gap-4">
                          <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-600">
                            <User className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] mb-1">Guest Name</p>
                            <p className="font-black text-slate-900 text-lg">{scanResult.ticket.attendeeName}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Email</p>
                            <p className="text-xs font-bold text-slate-600 truncate">{scanResult.ticket.attendeeEmail}</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Mobile</p>
                            <p className="text-xs font-bold text-slate-600">{scanResult.ticket.attendeePhone}</p>
                          </div>
                        </div>
                     </div>
                   )}

                   <div className="w-full flex flex-col gap-3">
                      <button 
                        onClick={handleNextScan}
                        className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-indigo-700 shadow-2xl shadow-indigo-200 transition-all flex items-center justify-center gap-3 active:scale-[0.98]"
                      >
                        <Scan className="w-5 h-5" /> Next Guest
                      </button>
                      <button 
                        onClick={handleDoneScanning}
                        className="w-full py-5 bg-white border-2 border-slate-100 text-slate-400 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-50 transition-all"
                      >
                        Finish Session
                      </button>
                   </div>
                </div>
              )}
            </div>
            
            {!scanResult && (
              <>
                <div className="bg-slate-50 p-6 rounded-3xl text-left border border-slate-100 space-y-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Live Guidance</p>
                  <div className="flex items-start gap-4">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs font-black">1</div>
                    <p className="text-sm font-bold text-slate-500 leading-relaxed">Position the QR code within the highlighted frame.</p>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs font-black">2</div>
                    <p className="text-sm font-bold text-slate-500 leading-relaxed">The system will chime and display guest details instantly.</p>
                  </div>
                </div>
                
                <button 
                  onClick={handleDoneScanning}
                  className="w-full py-4 text-slate-400 font-black uppercase tracking-widest text-[10px] hover:text-slate-600 transition-colors"
                >
                  Exit Camera
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default HostDashboard;
