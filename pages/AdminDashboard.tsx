
import React, { useState } from 'react';
import { Users, Calendar, CheckCircle, Clock, Search, Shield, XCircle, MoreVertical, Download, Plus, LayoutGrid, List, Copy, ExternalLink, QrCode, Ticket, Check, MapPin, Loader2 } from 'lucide-react';
import { AppState, User, Event } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Link } from 'react-router-dom';
import { dbService } from '../firebase';

interface AdminDashboardProps {
  appState: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ appState, updateState }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'events'>('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const pendingApprovals = appState.users.filter(u => !u.isApproved && u.role !== 'admin');
  const totalCheckins = appState.tickets.filter(t => t.isCheckedIn).length;

  const handleApprove = async (userId: string) => {
    setUpdatingId(userId);
    try {
      await dbService.updateUser(userId, { isApproved: true, role: 'host' });
      
      updateState(prev => ({
        ...prev,
        users: prev.users.map(u => u.id === userId ? { ...u, isApproved: true, role: 'host' } : u)
      }));
    } catch (err) {
      alert("Cloud sync failed.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRevoke = async (userId: string) => {
    setUpdatingId(userId);
    try {
      await dbService.updateUser(userId, { isApproved: false });
      
      updateState(prev => ({
        ...prev,
        users: prev.users.map(u => u.id === userId ? { ...u, isApproved: false } : u)
      }));
    } catch (err) {
      alert("Cloud sync failed.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCopyLink = (eventId: string) => {
    const url = `${window.location.origin}${window.location.pathname}#/event/${eventId}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(eventId);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const stats = [
    { label: 'Total Users', value: appState.users.length, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Pending Approvals', value: pendingApprovals.length, icon: Clock, color: 'text-orange-600', bg: 'bg-orange-50' },
    { label: 'Total Events', value: appState.events.length, icon: Calendar, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { label: 'Total Check-ins', value: totalCheckins, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50' },
  ];

  const chartData = appState.events.slice(0, 5).map(e => ({
    name: e.title.substring(0, 10),
    registrations: appState.tickets.filter(t => t.eventId === e.id).length
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">System Admin</h1>
          <p className="text-slate-500 font-medium">Real-time platform monitoring and host verification.</p>
        </div>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 px-6 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-black uppercase tracking-widest text-slate-600 hover:bg-slate-50 shadow-sm transition-all">
            <Download className="w-4 h-4" /> Export DB
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex items-center gap-5 hover:shadow-md transition-all group">
            <div className={`p-4 rounded-[1.5rem] transition-all group-hover:scale-110 ${stat.bg} ${stat.color}`}>
              <stat.icon className="w-7 h-7" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
              <p className="text-3xl font-black text-slate-900">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 p-1.5 bg-white border border-slate-100 rounded-[1.5rem] w-fit shadow-sm">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-8 py-3 text-xs font-black uppercase tracking-widest rounded-2xl transition-all ${activeTab === 'overview' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50/50'}`}
        >
          Overview
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-8 py-3 text-xs font-black uppercase tracking-widest rounded-2xl transition-all ${activeTab === 'users' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50/50'}`}
        >
          Approvals {pendingApprovals.length > 0 && <span className="ml-2 bg-white text-indigo-600 px-2 rounded-full">{pendingApprovals.length}</span>}
        </button>
        <button
          onClick={() => setActiveTab('events')}
          className={`px-8 py-3 text-xs font-black uppercase tracking-widest rounded-2xl transition-all ${activeTab === 'events' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50/50'}`}
        >
          Monitoring
        </button>
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-500">
          <div className="lg:col-span-2 bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
            <h3 className="text-xl font-black mb-8 tracking-tight">Platform Growth</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} />
                  <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }} />
                  <Bar dataKey="registrations" fill="#4f46e5" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
            <h3 className="text-xl font-black mb-8 tracking-tight">Queue</h3>
            <div className="space-y-4">
              {pendingApprovals.slice(0, 5).map(u => (
                <div key={u.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl group hover:bg-indigo-50/50 transition-all">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-white border border-slate-100 flex items-center justify-center text-indigo-600 font-black text-sm uppercase shadow-sm">
                      {u.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-800">{u.name}</p>
                      <p className="text-[10px] font-bold text-slate-400">{u.email}</p>
                    </div>
                  </div>
                  <button 
                    disabled={updatingId === u.id}
                    onClick={() => handleApprove(u.id)}
                    className="p-2.5 bg-white text-green-500 rounded-xl shadow-sm hover:scale-110 transition-all disabled:opacity-50"
                  >
                    {updatingId === u.id ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                  </button>
                </div>
              ))}
              {pendingApprovals.length === 0 && (
                <div className="text-center py-10 space-y-3">
                  <CheckCircle className="w-10 h-10 text-green-200 mx-auto" />
                  <p className="text-slate-300 font-black uppercase tracking-widest text-[10px]">All requests cleared</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden animate-in fade-in duration-500">
          <div className="p-6 border-b border-slate-100 flex items-center gap-4 bg-slate-50/30">
            <div className="relative flex-grow max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
              <input
                type="text"
                placeholder="Find a member..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-6 py-3.5 bg-white border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all font-bold text-sm shadow-sm"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50 text-slate-400 text-[10px] font-black uppercase tracking-[0.2em]">
                  <th className="px-10 py-6">Member Profile</th>
                  <th className="px-10 py-6">Tier</th>
                  <th className="px-10 py-6">Status</th>
                  <th className="px-10 py-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {appState.users.filter(u => u.name.toLowerCase().includes(searchTerm.toLowerCase()) || u.email.toLowerCase().includes(searchTerm.toLowerCase())).map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/30 transition-all group">
                    <td className="px-10 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-slate-100 overflow-hidden shadow-sm border border-white">
                          <img src={`https://picsum.photos/80/80?u=${user.id}`} alt="" />
                        </div>
                        <div>
                          <p className="font-black text-slate-900 group-hover:text-indigo-600 transition-colors">{user.name}</p>
                          <p className="text-xs font-bold text-slate-400">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-10 py-6">
                      <span className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        user.role === 'admin' ? 'bg-purple-50 text-purple-700 border border-purple-100' : 
                        user.role === 'host' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' : 'bg-slate-50 text-slate-400 border border-slate-100'
                      }`}>
                        {user.role === 'admin' && <Shield className="w-3 h-3" />}
                        {user.role}
                      </span>
                    </td>
                    <td className="px-10 py-6">
                      {user.role === 'admin' ? (
                        <span className="text-[10px] font-black text-slate-200 uppercase tracking-widest">Permanent</span>
                      ) : (
                        <span className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                          user.isApproved ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-orange-50 text-orange-700 border border-orange-100'
                        }`}>
                          <div className={`w-1.5 h-1.5 rounded-full ${user.isApproved ? 'bg-green-500' : 'bg-orange-500 animate-pulse'}`} />
                          {user.isApproved ? 'Verified' : 'Review'}
                        </span>
                      )}
                    </td>
                    <td className="px-10 py-6 text-right">
                      <div className="flex justify-end gap-3">
                        {!user.isApproved && user.role !== 'admin' && (
                          <button 
                            disabled={updatingId === user.id}
                            onClick={() => handleApprove(user.id)}
                            className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all active:scale-95 flex items-center gap-2"
                          >
                            {updatingId === user.id ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Grant Access'}
                          </button>
                        )}
                        {user.isApproved && user.role !== 'admin' && (
                          <button 
                            disabled={updatingId === user.id}
                            onClick={() => handleRevoke(user.id)}
                            className="text-red-500 hover:bg-red-50 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest border border-red-50 transition-all flex items-center gap-2"
                          >
                            {updatingId === user.id ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Revoke'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'events' && (
        <div className="space-y-8 animate-in fade-in duration-500">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-indigo-600 text-white rounded-2xl shadow-xl shadow-indigo-100">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">Active Registrations</h2>
              <p className="text-sm font-bold text-slate-400">Total volume across the platform.</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 gap-6">
            {appState.events.map(event => {
              const registrations = appState.tickets.filter(t => t.eventId === event.id).length;
              const checkins = appState.tickets.filter(t => t.eventId === event.id && t.isCheckedIn).length;
              const host = appState.users.find(u => u.id === event.userId);
              
              return (
                <div key={event.id} className="bg-white border border-slate-50 rounded-[2.5rem] p-10 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-8 hover:shadow-xl transition-all group">
                  <div className="flex-grow space-y-4">
                    <h3 className="text-2xl font-black text-slate-900 leading-none group-hover:text-indigo-600 transition-colors">{event.title}</h3>
                    <div className="flex flex-wrap gap-x-8 gap-y-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-indigo-400" />
                        {new Date(event.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-indigo-400" />
                        {event.location}
                      </div>
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-indigo-400" />
                        Host: <span className="text-slate-900">{host?.name || 'External'}</span>
                      </div>
                    </div>
                    <div className="flex gap-8 pt-2">
                      <div className="text-sm font-black text-slate-900">
                        {registrations} <span className="text-slate-300 ml-1">Sold</span>
                      </div>
                      <div className="text-sm font-black text-green-600">
                        {checkins} <span className="text-green-200 ml-1">In Gate</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-3 md:border-l-2 md:pl-10 border-slate-50">
                    <button 
                      onClick={() => handleCopyLink(event.id)}
                      className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border-2 ${copiedId === event.id ? 'bg-green-50 border-green-200 text-green-600' : 'bg-slate-50 border-slate-50 text-slate-400 hover:text-indigo-600 hover:border-indigo-100 hover:bg-indigo-50/50'}`}
                    >
                      {copiedId === event.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      {copiedId === event.id ? 'Copied' : 'Link'}
                    </button>
                    <Link 
                      to={`/event/${event.id}`}
                      className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl active:scale-95"
                    >
                      <ExternalLink className="w-4 h-4" />
                      View
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
