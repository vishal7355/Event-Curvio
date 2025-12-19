
import React from 'react';
import { Link } from 'react-router-dom';
import { Ticket, ShieldCheck, Zap, ArrowRight, Calendar, MapPin } from 'lucide-react';
import { Event } from '../types';

interface LandingProps {
  events: Event[];
}

const Landing: React.FC<LandingProps> = ({ events }) => {
  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-white py-24 sm:py-32">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 blur-3xl opacity-20 pointer-events-none">
          <div className="aspect-[1155/678] w-[72.1875rem] bg-gradient-to-tr from-[#ff80b5] to-[#9089fc]"></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-6xl mb-6">
            Create. Manage. Scale.<br />
            <span className="text-indigo-600">Events reimagined.</span>
          </h1>
          <p className="text-lg leading-8 text-slate-600 max-w-2xl mx-auto mb-10">
            Professional event management with integrated Razorpay payments, Resend email automation, and real-time QR check-ins.
          </p>
          <div className="flex items-center justify-center gap-x-6">
            <Link
              to="/auth"
              className="rounded-full bg-indigo-600 px-8 py-4 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 flex items-center gap-2 group transition-all"
            >
              Get Started
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <a href="#events" className="text-sm font-semibold leading-6 text-slate-900 hover:text-indigo-600 transition-colors">
              Browse Events <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col items-center text-center p-6 rounded-2xl bg-white shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
            <div className="mb-4 p-3 bg-indigo-50 rounded-xl text-indigo-600">
              <Zap className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Instant Setup</h3>
            <p className="text-slate-500">Go from idea to live registration in minutes. Easy-to-use dashboard for hosts.</p>
          </div>
          <div className="flex flex-col items-center text-center p-6 rounded-2xl bg-white shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
            <div className="mb-4 p-3 bg-indigo-50 rounded-xl text-indigo-600">
              <Ticket className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Secure Payments</h3>
            <p className="text-slate-500">Integrated Razorpay gateway for seamless ticket sales and automatic payouts.</p>
          </div>
          <div className="flex flex-col items-center text-center p-6 rounded-2xl bg-white shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
            <div className="mb-4 p-3 bg-indigo-50 rounded-xl text-indigo-600">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-semibold mb-2">QR Check-ins</h3>
            <p className="text-slate-500">Scan tickets at the door with our built-in QR scanner. Fast, secure, and reliable.</p>
          </div>
        </div>
      </section>

      {/* Events List */}
      <section id="events" className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">Upcoming Events</h2>
            <p className="text-slate-500 mt-2">Discover and join exciting events around you.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {events.length > 0 ? (
            events.map((event) => (
              <Link 
                key={event.id} 
                to={`/event/${event.id}`}
                className="group flex flex-col bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl transition-all hover:-translate-y-1"
              >
                <div className="h-48 overflow-hidden relative">
                  <img 
                    src={event.bannerUrl} 
                    alt={event.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-indigo-600 font-bold shadow-sm">
                    {event.ticketPrice > 0 ? `₹${event.ticketPrice}` : 'FREE'}
                  </div>
                </div>
                <div className="p-6 flex flex-col flex-grow">
                  <h3 className="text-xl font-bold mb-2 group-hover:text-indigo-600 transition-colors">{event.title}</h3>
                  <div className="flex flex-col gap-2 text-sm text-slate-500">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      {new Date(event.date).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                      })}
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      {event.location}
                    </div>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between">
                    <span className="text-sm font-medium text-indigo-600">Register Now</span>
                    <ArrowRight className="w-4 h-4 text-indigo-600 group-hover:translate-x-2 transition-transform" />
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <div className="col-span-full py-20 text-center bg-white rounded-3xl border-2 border-dashed border-slate-200">
              <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 text-lg">No upcoming events found. Check back later!</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Landing;
