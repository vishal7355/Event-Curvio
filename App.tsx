
import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, LogOut, PlusCircle, Settings, Users, Calendar, Home as HomeIcon, LogIn, Menu, X, ShieldCheck, Loader2 } from 'lucide-react';
import { User, Event, Ticket, AppState } from './types';
import { MOCK_USERS, MOCK_EVENTS, MOCK_TICKETS } from './constants';
import { dbService } from './firebase';

// Pages
import Auth from './pages/Auth';
import Landing from './pages/Landing';
import AdminDashboard from './pages/AdminDashboard';
import HostDashboard from './pages/HostDashboard';
import CreateEvent from './pages/CreateEvent';
import EventPage from './pages/EventPage';
import ProfileSettings from './pages/Settings';

const App: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [appState, setAppState] = useState<AppState>({
    currentUser: null,
    users: [],
    events: [],
    tickets: [],
  });

  // Load initial data from Firebase
  useEffect(() => {
    const initData = async () => {
      const cloudData = await dbService.getInitialState();
      
      if (cloudData && (cloudData.users.length > 0 || cloudData.events.length > 0)) {
        // Hydrate from Cloud
        setAppState(prev => ({
          ...prev,
          users: cloudData.users,
          events: cloudData.events,
          tickets: cloudData.tickets
        }));
      } else {
        // First time setup - push MOCK data to Cloud if empty
        // This is just for your initial demonstration
        for (const u of MOCK_USERS) await dbService.saveUser(u);
        for (const e of MOCK_EVENTS) await dbService.saveEvent(e);
        for (const t of MOCK_TICKETS) await dbService.saveTicket(t);
        
        setAppState(prev => ({
          ...prev,
          users: MOCK_USERS,
          events: MOCK_EVENTS,
          tickets: MOCK_TICKETS
        }));
      }
      
      // Check for remembered user in session
      const savedUser = localStorage.getItem('eventify_user');
      if (savedUser) {
        const parsedUser = JSON.parse(savedUser);
        setAppState(prev => ({ ...prev, currentUser: parsedUser }));
      }
      
      setLoading(false);
    };

    initData();
  }, []);

  const login = (user: User) => {
    localStorage.setItem('eventify_user', JSON.stringify(user));
    setAppState(prev => ({ ...prev, currentUser: user }));
  };

  const logout = () => {
    localStorage.removeItem('eventify_user');
    setAppState(prev => ({ ...prev, currentUser: null }));
  };

  const updateState = (updater: (prev: AppState) => AppState) => {
    setAppState(updater);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mx-auto mb-4" />
          <p className="text-slate-500 font-medium">Connecting to Cloud Database...</p>
        </div>
      </div>
    );
  }

  return (
    <HashRouter>
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar currentUser={appState.currentUser} logout={logout} />
        
        <main className="flex-grow">
          <Routes>
            <Route path="/" element={<Landing events={appState.events} />} />
            <Route 
              path="/auth" 
              element={appState.currentUser ? <Navigate to={appState.currentUser.role === 'admin' ? '/admin' : '/dashboard'} /> : <Auth users={appState.users} login={login} updateState={updateState} />} 
            />
            
            {/* Protected Routes */}
            <Route 
              path="/admin" 
              element={appState.currentUser?.role === 'admin' ? <AdminDashboard appState={appState} updateState={updateState} /> : <Navigate to="/auth" />} 
            />
            <Route 
              path="/dashboard" 
              element={appState.currentUser ? <HostDashboard appState={appState} updateState={updateState} /> : <Navigate to="/auth" />} 
            />
            <Route 
              path="/create-event" 
              element={appState.currentUser?.isApproved ? <CreateEvent appState={appState} updateState={updateState} /> : <Navigate to="/dashboard" />} 
            />
            <Route 
              path="/settings" 
              element={appState.currentUser ? <ProfileSettings currentUser={appState.currentUser} updateState={updateState} /> : <Navigate to="/auth" />} 
            />
            
            {/* Public Event Page */}
            <Route 
              path="/event/:id" 
              element={<EventPage appState={appState} updateState={updateState} />} 
            />
            
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>

        <footer className="bg-white border-t py-8 text-center text-slate-500 text-sm">
          <p>&copy; {new Date().getFullYear()} Eventify Pro. All rights reserved.</p>
        </footer>
      </div>
    </HashRouter>
  );
};

const Navbar: React.FC<{ currentUser: User | null; logout: () => void }> = ({ currentUser, logout }) => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const navLinks = currentUser ? [
    ...(currentUser.role === 'admin' ? [{ label: 'Admin', path: '/admin', icon: ShieldCheck }] : []),
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    ...(currentUser.isApproved ? [{ label: 'Create', path: '/create-event', icon: PlusCircle }] : []),
    { label: 'Settings', path: '/settings', icon: Settings },
  ] : [
    { label: 'Home', path: '/', icon: HomeIcon },
    { label: 'Events', path: '/#events', icon: Calendar },
  ];

  return (
    <nav className="bg-white border-b sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 font-bold text-indigo-600 text-xl">
              <Calendar className="w-8 h-8" />
              <span>Eventify Pro</span>
            </Link>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center space-x-4">
            {navLinks.map(link => (
              <Link
                key={link.path}
                to={link.path}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  location.pathname === link.path ? 'bg-indigo-50 text-indigo-600' : 'text-slate-600 hover:text-indigo-600 hover:bg-indigo-50/50'
                }`}
              >
                <link.icon className="w-4 h-4" />
                {link.label}
              </Link>
            ))}
            {currentUser ? (
              <button
                onClick={logout}
                className="flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            ) : (
              <Link
                to="/auth"
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                Login / Sign Up
              </Link>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex items-center md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-slate-600 hover:text-indigo-600 p-2"
            >
              {isOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      {isOpen && (
        <div className="md:hidden bg-white border-b px-2 pt-2 pb-3 space-y-1">
          {navLinks.map(link => (
            <Link
              key={link.path}
              to={link.path}
              onClick={() => setIsOpen(false)}
              className="block px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-indigo-600 hover:bg-indigo-50"
            >
              {link.label}
            </Link>
          ))}
          {currentUser ? (
            <button
              onClick={() => { logout(); setIsOpen(false); }}
              className="w-full text-left block px-3 py-2 rounded-md text-base font-medium text-red-600 hover:bg-red-50"
            >
              Logout
            </button>
          ) : (
            <Link
              to="/auth"
              onClick={() => setIsOpen(false)}
              className="block px-3 py-2 rounded-md text-base font-medium text-indigo-600 hover:bg-indigo-50"
            >
              Login / Sign Up
            </Link>
          )}
        </div>
      )}
    </nav>
  );
};

export default App;
