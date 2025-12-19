
import React, { useState } from 'react';
import { User, AppState } from '../types';
import { User as UserIcon, Mail, Building, Camera, Check, Shield, Lock } from 'lucide-react';

interface ProfileSettingsProps {
  currentUser: User;
  updateState: (updater: (prev: AppState) => AppState) => void;
}

const ProfileSettings: React.FC<ProfileSettingsProps> = ({ currentUser, updateState }) => {
  const [formData, setFormData] = useState({
    name: currentUser.name,
    email: currentUser.email,
    companyName: currentUser.companyName || '',
    logoUrl: currentUser.logoUrl || `https://picsum.photos/200/200?u=${currentUser.id}`
  });
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateState(prev => ({
      ...prev,
      currentUser: prev.currentUser ? { ...prev.currentUser, ...formData } : null,
      users: prev.users.map(u => u.id === currentUser.id ? { ...u, ...formData } : u)
    }));
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Account Settings</h1>
          <p className="text-slate-500">Manage your profile and platform preferences.</p>
        </div>
        {currentUser.role === 'admin' && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-purple-50 text-purple-700 rounded-full text-xs font-bold uppercase tracking-wider">
            <Shield className="w-4 h-4" />
            Admin Account
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-6">
           <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl text-center">
              <div className="relative w-32 h-32 mx-auto mb-4 group cursor-pointer">
                <img 
                  src={formData.logoUrl} 
                  alt="Profile" 
                  className="w-full h-full object-cover rounded-full border-4 border-slate-50 group-hover:opacity-70 transition-all"
                />
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera className="w-8 h-8 text-indigo-600 bg-white p-2 rounded-full" />
                </div>
              </div>
              <h3 className="font-bold text-xl text-slate-900">{formData.name}</h3>
              <p className="text-sm text-slate-500 mb-6">{formData.email}</p>
              
              <div className="pt-6 border-t border-slate-50 text-left space-y-4">
                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <Shield className="w-4 h-4 text-indigo-600" />
                  <span>Verified Host: <b>{currentUser.isApproved ? 'Yes' : 'No'}</b></span>
                </div>
                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <Lock className="w-4 h-4 text-indigo-600" />
                  <span>Two-Factor Auth: <b>Enabled</b></span>
                </div>
              </div>
           </div>
        </div>

        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-slate-100 shadow-xl p-8 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Full Name</label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={formData.name}
                    onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Email Address</label>
                <div className="relative opacity-70">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    readOnly
                    type="email" 
                    value={formData.email}
                    className="w-full pl-10 pr-4 py-3 bg-slate-100 border border-slate-200 rounded-xl outline-none cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Organization</label>
                <div className="relative">
                  <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Company or Brand Name"
                    value={formData.companyName}
                    onChange={e => setFormData(p => ({ ...p, companyName: e.target.value }))}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
              <div className="text-sm text-slate-500">
                Last updated: {new Date().toLocaleDateString()}
              </div>
              <button
                type="submit"
                className="bg-indigo-600 text-white px-8 py-3 rounded-2xl font-bold hover:bg-indigo-700 shadow-lg flex items-center gap-2 transition-all active:scale-[0.98]"
              >
                {saved ? <><Check className="w-5 h-5" /> Saved!</> : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfileSettings;
