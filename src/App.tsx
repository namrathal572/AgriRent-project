import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import { 
  Tractor, 
  Construction, 
  Wheat, 
  Pickaxe, 
  Settings, 
  Search, 
  Bell, 
  MapPin, 
  ChevronRight, 
  ArrowLeft, 
  Phone, 
  Calendar, 
  Clock, 
  CreditCard, 
  CheckCircle2, 
  LogOut, 
  Menu, 
  Plus, 
  Star, 
  Sparkles,
  User as UserIcon, 
  Wallet, 
  X 
} from 'lucide-react';
import { User, Vehicle, Booking, OwnerStats, Role } from './types';
import { db, auth } from './firebase';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  where, 
  orderBy,
  Timestamp
} from 'firebase/firestore';

// --- Error Handling ---
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: any;
}

const handleFirestoreError = (error: unknown, operationType: OperationType, path: string | null, toastHandler?: (msg: string) => void) => {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  if (toastHandler) {
    if (errInfo.error.includes('permission-denied')) {
      toastHandler('❌ Permission Denied. Please check your account.');
    } else {
      toastHandler('❌ Database error. Please try again.');
    }
  }
};

// --- Components ---

const Toast = ({ message, onClose }: { message: string, onClose: () => void }) => (
  <motion.div 
    initial={{ y: 100, x: '-50%', opacity: 0 }}
    animate={{ y: 0, x: '-50%', opacity: 1 }}
    exit={{ y: 100, x: '-50%', opacity: 0 }}
    className="fixed bottom-20 left-1/2 z-[9999] bg-zinc-900 text-white px-6 py-3 rounded-xl font-semibold shadow-2xl whitespace-nowrap pointer-events-none"
  >
    {message}
  </motion.div>
);

const ConnectionGuide = ({ serverInfo, onClose }: { serverInfo: any, onClose: () => void }) => {
  const isCloud = serverInfo?.isCloud || window.location.hostname.includes('.run.app');
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[10000] flex items-center justify-center p-6 text-center">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl"
      >
        <div className="bg-[#1a4a1a] p-6 text-white">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-xl font-bold">Phone Access Guide</h3>
            <button onClick={onClose}><X size={24} /></button>
          </div>
          <p className="text-sm opacity-80">Access AgriRent on your mobile device.</p>
        </div>
        <div className="p-6 space-y-4 text-left">
          {isCloud ? (
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-[#e8f5e8] text-[#2d6e2d] flex items-center justify-center font-bold shrink-0">1</div>
                <div>
                  <p className="text-sm text-[#3d5030] font-bold">Scan or Type the URL</p>
                  <p className="text-xs text-[#7a9470] mt-1">Open this link in your phone's browser:</p>
                  <div className="bg-zinc-100 p-3 rounded-xl mt-2 font-mono text-[10px] break-all border border-zinc-200 select-all">
                    {window.location.href}
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-zinc-400 bg-zinc-50 p-3 rounded-lg border border-zinc-100 italic">
                Note: "Localhost" access only works when running the code on your physical machine.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-[#e8f5e8] text-[#2d6e2d] flex items-center justify-center font-bold shrink-0">1</div>
                <p className="text-sm text-[#3d5030]">Connect phone to <b>SAME Wi-Fi</b> as your computer.</p>
              </div>
              <div className="flex gap-4">
                <div className="w-8 h-8 rounded-full bg-[#e8f5e8] text-[#2d6e2d] flex items-center justify-center font-bold shrink-0">2</div>
                <div>
                  <p className="text-sm text-[#3d5030]">Open browser and type:</p>
                  <div className="bg-zinc-100 p-3 rounded-xl mt-2 font-mono text-sm break-all border border-zinc-200 select-all">
                    {serverInfo?.url || 'http://localhost:3000'}
                  </div>
                </div>
              </div>
            </div>
          )}
          <button 
            onClick={onClose}
            className="w-full bg-[#2d6e2d] text-white py-4 rounded-2xl font-bold shadow-lg mt-4"
          >
            Connected!
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const DebugInfo = ({ vehicles, user, serverInfo }: { vehicles: any[], user: any, serverInfo: any }) => (
  <div className="fixed top-20 left-4 right-4 bg-zinc-900 text-white p-6 rounded-2xl z-[10000] text-xs font-mono shadow-2xl border border-zinc-700">
    <h3 className="text-sm font-bold mb-3 text-orange-400">🛠️ Debug Information</h3>
    <div className="space-y-2 text-left">
      <p><span className="text-zinc-500">User:</span> {user ? `${user.name} (${user.role})` : 'Not logged in'}</p>
      <p><span className="text-zinc-500">Vehicles:</span> {vehicles.length}</p>
      <p><span className="text-zinc-500">Server:</span> {serverInfo?.url || 'Cloud'}</p>
      <p><span className="text-zinc-500">Firebase:</span> {db ? 'Initialized' : 'Error'}</p>
    </div>
    <div className="mt-4 pt-4 border-t border-zinc-800">
      <p className="text-zinc-500 mb-1">Vehicle IDs:</p>
      <div className="flex flex-wrap gap-1">
        {vehicles.map(v => <span key={v.id} className="bg-zinc-800 px-1.5 py-0.5 rounded text-[10px]">{v.id}</span>)}
      </div>
    </div>
  </div>
);

export default function App() {
  const [screen, setScreen] = useState<string>('splash');
  const [user, setUser] = useState<User | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [ownerStats, setOwnerStats] = useState<OwnerStats | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [bookingData, setBookingData] = useState({ date: '', hours: 4, loc: 'Village Farm, Punjab' });
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [authData, setAuthData] = useState({ phone: '', password: '', fullName: '', role: 'farmer' as Role });
  const [paymentData, setPaymentData] = useState({ upiId: '', cardNumber: '', method: 'upi' });
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);
  const [bookingFilter, setBookingFilter] = useState('upcoming');
  const [requestFilter, setRequestFilter] = useState('pending');
  const [newVehicleData, setNewVehicleData] = useState({ name: '', type: 'Tractors', rate: '', loc: '', desc: '' });
  const [serverInfo, setServerInfo] = useState<{ localIp: string, url: string, isCloud: boolean } | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const validatePassword = (pass: string) => {
    if (pass.length < 6) return "Password must be at least 6 characters";
    if (!/[0-9]/.test(pass)) return "Password must contain at least one digit";
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(pass)) return "Password must contain at least one special symbol";
    return null;
  };

  const validatePhone = (phone: string) => {
    return /^[0-9]{10}$/.test(phone);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  };

  useEffect(() => {
    // Fetch server info for phone access
    fetch('/api/info')
      .then(res => res.json())
      .then(data => setServerInfo(data))
      .catch(() => console.log('Running in cloud mode'));

    const savedUser = localStorage.getItem('agrirent_user');
    if (savedUser) {
      const u = JSON.parse(savedUser);
      setUser(u);
      setScreen(u.role === 'owner' ? 'owner-home' : 'home');
    }

    // Real-time vehicles
    const unsubscribeVehicles = onSnapshot(collection(db, 'vehicles'), (snapshot) => {
      const vList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setVehicles(vList);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'vehicles', showToast));

    return () => unsubscribeVehicles();
  }, []);

  useEffect(() => {
    if (!user) return;

    // Real-time bookings
    const q = query(
      collection(db, 'bookings'), 
      where(user.role === 'farmer' ? 'farmerPhone' : 'ownerPhone', '==', user.phone)
    );
    
    const unsubscribeBookings = onSnapshot(q, (snapshot) => {
      const bList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      setBookings(bList);
      if (user.role === 'owner') calculateOwnerStats(bList);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'bookings', showToast));

    return () => unsubscribeBookings();
  }, [user]);

  const calculateOwnerStats = (ownerBookings: Booking[]) => {
    if (!user) return;
    const ownerVehiclesCount = vehicles.filter(v => v.ownerPhone === user.phone).length;
    const totalEarnings = ownerBookings
      .filter(b => ['accepted', 'upcoming', 'completed'].includes(b.status))
      .reduce((acc, b) => acc + b.amount, 0);
    
    setOwnerStats({
      vehicles: ownerVehiclesCount,
      bookings: ownerBookings.length,
      rating: 4.9,
      totalEarnings
    });
  };

  const seedDatabase = async () => {
    setLoading(true);
    try {
      const sampleVehicles = [
        {
          name: 'Mahindra Arjun 555',
          cat: 'Tractors',
          price: 500,
          rate: '₹500/hr',
          loc: 'Ludhiana, Punjab',
          desc: 'Powerful 50HP tractor suitable for all types of farming operations.',
          owner: 'Admin',
          ownerPhone: '9999999999',
          stars: '⭐⭐⭐⭐⭐',
          emoji: '🚜',
          img: 'https://images.unsplash.com/photo-1530267981375-f0de937f5f13?w=800&q=80',
          specs: ['50 HP', 'Power Steering', 'Dual Clutch']
        },
        {
          name: 'John Deere 5310',
          cat: 'Tractors',
          price: 600,
          rate: '₹600/hr',
          loc: 'Amritsar, Punjab',
          desc: 'High-performance tractor with advanced technology for precision farming.',
          owner: 'Admin',
          ownerPhone: '9999999999',
          stars: '⭐⭐⭐⭐⭐',
          emoji: '🚜',
          img: 'https://images.unsplash.com/photo-1594398044700-ad44851b82c9?w=800&q=80',
          specs: ['55 HP', 'Oil Immersed Brakes', '8 Forward Gears']
        },
        {
          name: 'JCB 3DX Eco',
          cat: 'JCBs',
          price: 1200,
          rate: '₹1200/hr',
          loc: 'Jalandhar, Punjab',
          desc: 'Versatile backhoe loader for construction and heavy farm work.',
          owner: 'Admin',
          ownerPhone: '9999999999',
          stars: '⭐⭐⭐⭐',
          emoji: '🏗️',
          img: 'https://images.unsplash.com/photo-1579412691525-2d7f944f631b?w=800&q=80',
          specs: ['76 HP', 'Max Depth 4.77m', 'Eco Mode']
        },
        {
          name: 'Sonalika Tiger DI 65',
          cat: 'Tractors',
          price: 550,
          rate: '₹550/hr',
          loc: 'Patiala, Punjab',
          desc: 'Modern tractor with high torque and fuel efficiency.',
          owner: 'Admin',
          ownerPhone: '9999999999',
          stars: '⭐⭐⭐⭐⭐',
          emoji: '🚜',
          img: 'https://images.unsplash.com/photo-1592919016381-f07517a4793b?w=800&q=80',
          specs: ['65 HP', '4WD', 'High Lift Capacity']
        },
        {
          name: 'Kubota MU4501',
          cat: 'Tractors',
          price: 450,
          rate: '₹450/hr',
          loc: 'Bathinda, Punjab',
          desc: 'Japanese technology tractor known for its durability and smooth operation.',
          owner: 'Admin',
          ownerPhone: '9999999999',
          stars: '⭐⭐⭐⭐⭐',
          emoji: '🚜',
          img: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&q=80',
          specs: ['45 HP', 'Liquid Cooled', 'Synchromesh Transmission']
        },
        {
          name: 'Case IH Combine',
          cat: 'Harvesters',
          price: 2500,
          rate: '₹2500/hr',
          loc: 'Moga, Punjab',
          desc: 'Heavy duty combine harvester for efficient crop harvesting.',
          owner: 'Admin',
          ownerPhone: '9999999999',
          stars: '⭐⭐⭐⭐⭐',
          emoji: '🌾',
          img: 'https://images.unsplash.com/photo-1595246140625-573b715d11dc?w=800&q=80',
          specs: ['Large Capacity', 'GPS Guided', 'Low Grain Loss']
        }
      ];

      for (const v of sampleVehicles) {
        const vId = v.name.toLowerCase().replace(/\s+/g, '-');
        await setDoc(doc(db, 'vehicles', vId), v);
      }
      showToast('✅ Sample database populated!');
    } catch (e) {
      console.error('Seed error:', e);
      showToast('❌ Failed to seed database');
    } finally {
      setLoading(false);
    }
  };

  const saveLocation = async () => {
    if (!user || !user.loc) return;
    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', user.phone), { loc: user.loc });
      localStorage.setItem('agrirent_user', JSON.stringify(user));
      showToast('✅ Location saved to profile');
      setScreen('home');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${user.phone}`, showToast);
    } finally {
      setLoading(false);
    }
  };

  const generateAiDescription = async () => {
    if (!newVehicleData.name || !newVehicleData.type) {
      showToast('⚠️ Enter vehicle name and type first');
      return;
    }
    
    // Check for API Key properly
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      showToast('❌ AI Error: API Key missing. Please configure GEMINI_API_KEY.');
      return;
    }

    setAiLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Write a short, professional, and catchy rental description (max 200 characters) for an agricultural vehicle named "${newVehicleData.name}" of type "${newVehicleData.type}". Target audience: Indian farmers. Use simple language.`;
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      const text = response.text;
      if (text) {
        setNewVehicleData({ ...newVehicleData, desc: text.trim() });
        showToast('✨ AI Description generated!');
      } else {
        showToast('❌ AI Error: Empty response');
      }
    } catch (e: any) {
      console.error('AI Error:', e);
      showToast('❌ AI Error: ' + (e.message || 'Failed to generate'));
    } finally {
      setAiLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!validatePhone(authData.phone)) {
      showToast('⚠️ Invalid phone number');
      return;
    }
    const passError = validatePassword(authData.password);
    if (passError) {
      showToast('⚠️ ' + passError);
      return;
    }

    setLoading(true);
    try {
      console.log('Attempting login for:', authData.phone);
      const userDoc = await getDoc(doc(db, 'users', authData.phone));
      if (userDoc.exists()) {
        const userData = userDoc.data() as any;
        if (userData.password === authData.password && userData.role === authData.role) {
          setUser(userData);
          localStorage.setItem('agrirent_user', JSON.stringify(userData));
          setScreen(userData.role === 'owner' ? 'owner-home' : 'home');
          showToast('✅ Login successful!');
        } else {
          showToast('❌ Invalid credentials or role');
        }
      } else {
        showToast('❌ User not found');
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, `users/${authData.phone}`, showToast);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!authData.fullName) {
      showToast('⚠️ Enter your full name');
      return;
    }
    if (!validatePhone(authData.phone)) {
      showToast('⚠️ Invalid phone number');
      return;
    }
    const passError = validatePassword(authData.password);
    if (passError) {
      showToast('⚠️ ' + passError);
      return;
    }

    setLoading(true);
    try {
      console.log('Attempting registration for:', authData.phone);
      const userRef = doc(db, 'users', authData.phone);
      const userDoc = await getDoc(userRef);
      if (userDoc.exists()) {
        showToast('❌ User already exists');
        setLoading(false);
        return;
      }

      const newUser = { 
        name: authData.fullName, 
        phone: authData.phone, 
        password: authData.password, 
        role: authData.role,
        loc: 'Punjab, India'
      };
      await setDoc(userRef, newUser);
      setUser(newUser);
      localStorage.setItem('agrirent_user', JSON.stringify(newUser));
      setScreen(newUser.role === 'owner' ? 'owner-home' : 'home');
      showToast('✅ Account created!');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${authData.phone}`, showToast);
    } finally {
      setLoading(false);
    }
  };

  const handleAddVehicle = async () => {
    if (!user || !newVehicleData.name || !newVehicleData.rate) {
      showToast('⚠️ Please fill all required fields');
      return;
    }
    setLoading(true);
    try {
      const vehicleId = Date.now().toString();
      const newVehicle = {
        name: newVehicleData.name,
        cat: newVehicleData.type,
        price: parseInt(newVehicleData.rate),
        rate: `₹${newVehicleData.rate}/hr`,
        loc: newVehicleData.loc || 'Punjab, India',
        desc: newVehicleData.desc,
        owner: user.name,
        ownerPhone: user.phone,
        stars: '⭐⭐⭐⭐',
        emoji: '🚜',
        img: 'https://images.unsplash.com/photo-1530267981375-f0de937f5f13?w=800&q=80',
        specs: ['Standard Specs']
      };
      await setDoc(doc(db, 'vehicles', vehicleId), newVehicle);
      showToast('✅ Vehicle added successfully!');
      setIsAddVehicleOpen(false);
      setNewVehicleData({ name: '', type: 'Tractors', rate: '', loc: '', desc: '' });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'vehicles', showToast);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteVehicle = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'vehicles', id));
      showToast('✅ Vehicle deleted');
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `vehicles/${id}`, showToast);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setBookings([]);
    setVehicles([]);
    setOwnerStats(null);
    localStorage.removeItem('agrirent_user');
    setScreen('splash');
    showToast('👋 Logged out!');
    // Force reset any other UI states
    setIsMenuOpen(false);
    setIsAddVehicleOpen(false);
    setSearchQuery('');
    setSelectedVehicle(null);
    setBookingData({ date: '', hours: 1, loc: '' });
    setPaymentData({ upiId: '', cardNumber: '', method: 'upi' });
  };

  const handleBooking = async () => {
    if (!user || !selectedVehicle) return;

    if (!bookingData.date) {
      showToast('⚠️ Please select a date');
      return;
    }

    const selectedDate = new Date(bookingData.date);
    const today = new Date();
    today.setHours(0,0,0,0);
    if (selectedDate < today) {
      showToast('⚠️ Cannot book for a past date');
      return;
    }

    if (paymentData.method === 'upi' && !paymentData.upiId.includes('@')) {
      showToast('⚠️ Invalid UPI ID');
      return;
    }
    if (paymentData.method === 'card' && paymentData.cardNumber.length < 16) {
      showToast('⚠️ Invalid Card Number');
      return;
    }

    setLoading(true);
    try {
      const bookingId = 'AGR' + Math.floor(10000 + Math.random() * 90000);
      const newBooking = {
        vehicle: selectedVehicle.name,
        img: selectedVehicle.img,
        emoji: selectedVehicle.emoji,
        date: bookingData.date,
        hours: bookingData.hours,
        amount: selectedVehicle.price * bookingData.hours,
        loc: bookingData.loc,
        farmerPhone: user.phone,
        farmerName: user.name,
        ownerPhone: selectedVehicle.ownerPhone,
        status: 'pending',
        createdAt: Timestamp.now()
      };
      await setDoc(doc(db, 'bookings', bookingId), newBooking);
      setScreen('confirm');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'bookings', showToast);
    } finally {
      setLoading(false);
    }
  };

  const updateBookingStatus = async (id: string, status: string) => {
    console.log('Updating booking:', id, 'to', status);
    try {
      await updateDoc(doc(db, 'bookings', id), { status });
      showToast(`✅ Request ${status}`);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `bookings/${id}`, showToast);
    }
  };

  // --- Render Helpers ---

  const categories = ['All', 'Tractors', 'JCBs', 'Harvesters', 'Borewell'];

  const Sidebar = () => (
    <motion.div 
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      className="fixed inset-0 z-[100] flex flex-row-reverse"
    >
      <div className="w-64 bg-[#1a4a1a] text-white p-6 shadow-2xl flex flex-col">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 rounded-xl bg-[#f0a050] flex items-center justify-center text-xl">🚜</div>
          <span className="font-display text-xl font-bold">AgriRent</span>
        </div>
        
        <div className="space-y-2 flex-1">
          <button onClick={() => { setScreen(user?.role === 'owner' ? 'owner-home' : 'home'); setIsMenuOpen(false); }} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/10 transition-colors">
            <Tractor size={20} /> Dashboard
          </button>
          <button onClick={() => { setScreen(user?.role === 'owner' ? 'owner-requests' : 'farmer-bookings'); setIsMenuOpen(false); }} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/10 transition-colors">
            <Calendar size={20} /> Bookings
          </button>
          {user?.role === 'owner' && (
            <button onClick={() => { setScreen('owner-vehicles'); setIsMenuOpen(false); }} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/10 transition-colors">
              <Plus size={20} /> My Vehicles
            </button>
          )}
          <button onClick={() => { setScreen('location'); setIsMenuOpen(false); }} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/10 transition-colors">
            <MapPin size={20} /> My Location
          </button>
          <button onClick={() => { setScreen(user?.role === 'owner' ? 'owner-profile' : 'farmer-bookings'); setIsMenuOpen(false); }} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/10 transition-colors">
            <UserIcon size={20} /> Profile
          </button>
          {serverInfo && (
            <button onClick={() => { setShowGuide(true); setIsMenuOpen(false); }} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/10 transition-colors text-orange-300">
              <Phone size={20} /> Phone Access
            </button>
          )}
          <button onClick={() => { setShowDebug(!showDebug); setIsMenuOpen(false); }} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/10 transition-colors text-zinc-400">
            <Settings size={20} /> Debug Info
          </button>
        </div>

        <button 
          onClick={handleLogout}
          className="w-full flex items-center gap-3 p-3 rounded-xl text-red-400 hover:bg-red-400/10 transition-colors mt-auto"
        >
          <LogOut size={20} /> Logout
        </button>
      </div>
      <div className="flex-1 bg-black/50 backdrop-blur-sm" onClick={() => setIsMenuOpen(false)} />
    </motion.div>
  );

  const filteredVehicles = vehicles.filter(v => {
    const matchesCategory = selectedCategory === 'All' || v.cat === selectedCategory;
    const query = searchQuery.toLowerCase().trim();
    
    // Forgiving search: check name, category, and handle common plurals (like "jcbs")
    const matchesSearch = !query || 
      v.name.toLowerCase().includes(query) || 
      v.cat.toLowerCase().includes(query) ||
      (query.endsWith('s') && v.cat.toLowerCase().includes(query.slice(0, -1))) ||
      (v.cat.toLowerCase().endsWith('s') && query.includes(v.cat.toLowerCase().slice(0, -1)));
      
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#f0f4ed] font-sans text-[#1a2410] overflow-x-hidden flex flex-col items-center">
      <div className="w-full max-w-5xl min-h-screen relative flex flex-col bg-white md:shadow-2xl md:my-4 md:rounded-3xl md:min-h-[90vh] md:overflow-hidden">
        <AnimatePresence>
          {isMenuOpen && <Sidebar />}
        </AnimatePresence>

        <AnimatePresence mode="wait">
        {screen === 'splash' && (
          <motion.div 
            key="splash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#1a4a1a] to-[#2d6e2d] z-50 p-8 text-center"
          >
            <div className="absolute inset-0 splash-bg opacity-30" />
            <div className="relative z-10">
              <motion.span 
                animate={{ y: [0, -10, 0], rotate: [-1, 1, -1] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="text-7xl block mb-4"
              >🚜</motion.span>
              <h1 className="font-display text-7xl text-white font-black tracking-tighter leading-none mb-2">
                Agri<span className="text-[#f0a050]">Rent</span>
              </h1>
              <p className="text-white/70 text-lg font-light mb-12">Book Farming Vehicles — Anytime, Anywhere</p>
              <button 
                onClick={() => setScreen('register')}
                className="w-full bg-[#4fac4f] text-white py-4 rounded-2xl font-bold text-lg shadow-xl mb-4 hover:translate-y-[-2px] transition-transform"
              >
                Get Started
              </button>
              <button 
                onClick={() => setScreen('login')}
                className="w-full bg-[#e07a1e] text-white py-4 rounded-2xl font-bold text-lg shadow-xl hover:translate-y-[-2px] transition-transform"
              >
                Login
              </button>
            </div>
          </motion.div>
        )}

        {(screen === 'login' || screen === 'register') && (
          <motion.div 
            key="auth"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            className="min-h-screen bg-[#faf8f2]"
          >
            <div className="bg-gradient-to-br from-[#1a4a1a] to-[#2d6e2d] px-8 pt-16 pb-20 text-center relative overflow-hidden">
              <div className="relative z-10">
                <h1 className="font-display text-3xl text-white font-bold">
                  {screen === 'login' ? 'Welcome ' : 'Join '}
                  <span className="text-[#f0a050]">{screen === 'login' ? 'Back!' : 'AgriRent!'}</span>
                </h1>
                <p className="text-white/70 mt-2 text-sm">
                  {screen === 'login' ? 'Login to manage your account' : "India's #1 Agricultural Vehicle Marketplace"}
                </p>
              </div>
              <div className="absolute bottom-[-24px] left-0 right-0 h-12 bg-[#faf8f2] rounded-t-[50%]" />
            </div>

            <div className="px-8 py-10 max-w-4xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
                <div className="hidden md:block">
                  <div className="bg-[#e8f5e8] p-10 rounded-3xl border-2 border-[#d4e6cc] text-center">
                    <span className="text-8xl block mb-6">🚜</span>
                    <h2 className="font-display text-3xl font-bold text-[#1a4a1a] mb-4">The Future of Farming</h2>
                    <p className="text-[#3d5030] leading-relaxed">Join thousands of farmers and equipment owners across India in the most trusted agricultural marketplace.</p>
                  </div>
                </div>

                <div>
                  <button 
                    onClick={() => {
                      setAuthData({ ...authData, phone: '9876543210', password: 'Pass123!', role: 'farmer' });
                      showToast('🔄 Demo credentials filled');
                    }}
                    className="flex items-center justify-center gap-3 w-full p-4 rounded-xl border-2 border-[#d4e6cc] bg-white font-medium shadow-sm hover:shadow-md transition-all mb-4"
                  >
                    <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" referrerPolicy="no-referrer" />
                    Continue with Google
                  </button>

                  <div className="flex items-center gap-3 my-6">
                    <div className="flex-1 h-[1px] bg-[#d4e6cc]" />
                    <span className="text-[#7a9470] text-xs uppercase tracking-wider">Or {screen} with phone</span>
                    <div className="flex-1 h-[1px] bg-[#d4e6cc]" />
                  </div>

                  <div className="space-y-4">
                    {screen === 'register' && (
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[#3d5030] uppercase tracking-wider">Full Name</label>
                        <input 
                          type="text" 
                          placeholder="Enter your full name" 
                          className="w-full p-4 rounded-xl border-2 border-[#d4e6cc] outline-none focus:border-[#4fac4f] transition-all"
                          value={authData.fullName}
                          onChange={(e) => setAuthData({ ...authData, fullName: e.target.value })}
                        />
                      </div>
                    )}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#3d5030] uppercase tracking-wider">Phone Number</label>
                      <input 
                        type="tel" 
                        placeholder="9876543210" 
                        className="w-full p-4 rounded-xl border-2 border-[#d4e6cc] outline-none focus:border-[#4fac4f] transition-all"
                        value={authData.phone}
                        onChange={(e) => setAuthData({ ...authData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#3d5030] uppercase tracking-wider">Password</label>
                      <input 
                        type="password" 
                        placeholder="Max 8 chars, 1 digit, 1 symbol" 
                        className="w-full p-4 rounded-xl border-2 border-[#d4e6cc] outline-none focus:border-[#4fac4f] transition-all"
                        value={authData.password}
                        onChange={(e) => setAuthData({ ...authData, password: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-[#3d5030] uppercase tracking-wider">I am a...</p>
                      <div className="grid grid-cols-2 gap-3">
                        <button 
                          onClick={() => setAuthData({ ...authData, role: 'farmer' })}
                          className={`flex flex-col items-center gap-1 p-4 rounded-xl border-2 transition-all ${authData.role === 'farmer' ? 'border-[#2d6e2d] bg-[#e8f5e8]' : 'border-[#d4e6cc] bg-white'}`}
                        >
                          <span className="text-3xl">👨‍🌾</span>
                          <span className="font-bold text-sm">Farmer</span>
                        </button>
                        <button 
                          onClick={() => setAuthData({ ...authData, role: 'owner' })}
                          className={`flex flex-col items-center gap-1 p-4 rounded-xl border-2 transition-all ${authData.role === 'owner' ? 'border-[#2d6e2d] bg-[#e8f5e8]' : 'border-[#d4e6cc] bg-white'}`}
                        >
                          <span className="text-3xl">🏭</span>
                          <span className="font-bold text-sm">Owner</span>
                        </button>
                      </div>
                    </div>

                    <button 
                      onClick={screen === 'login' ? handleLogin : handleRegister}
                      disabled={loading}
                      className={`w-full bg-[#4fac4f] text-white py-4 rounded-xl font-bold text-lg shadow-lg mt-4 transition-all ${loading ? 'opacity-70 cursor-not-allowed' : 'hover:bg-[#3d8c3d]'}`}
                    >
                      {loading ? (
                        <span className="flex items-center justify-center gap-2">
                          <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Processing...
                        </span>
                      ) : (
                        screen === 'login' ? 'Login' : 'Create Account'
                      )}
                    </button>

                    <p className="text-center mt-6 text-sm text-[#7a9470]">
                      {screen === 'login' ? "Don't have an account? " : "Already have an account? "}
                      <button 
                        onClick={() => setScreen(screen === 'login' ? 'register' : 'login')}
                        className="text-[#2d6e2d] font-bold"
                      >
                        {screen === 'login' ? 'Sign Up' : 'Login'}
                      </button>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {screen === 'home' && (
          <motion.div 
            key="home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="pb-24"
          >
            <div className="bg-[#1a4a1a] text-white h-14 px-4 flex items-center justify-between sticky top-0 z-40 shadow-lg">
              <div className="flex gap-1">
                <button className="p-2"><Bell size={20} /></button>
                {serverInfo && (
                  <button onClick={() => setShowGuide(true)} className="p-2"><Phone size={20} /></button>
                )}
              </div>
              <span className="font-bold text-lg">🌱 AgriRent</span>
              <button onClick={() => setIsMenuOpen(true)} className="p-2"><Menu size={20} /></button>
            </div>

            <div className="p-4 max-w-4xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
                <div className="bg-gradient-to-br from-[#1a4a1a] to-[#2d6e2d] rounded-2xl p-6 relative overflow-hidden flex flex-col justify-center min-h-[160px]">
                  <div className="relative z-10">
                    <h2 className="font-display text-2xl font-bold text-white">Good Morning, {user?.name.split(' ')[0]}! 👋</h2>
                    <p className="text-white/70 text-sm mt-1">Find the right vehicle for your farm today</p>
                    <button className="flex items-center gap-1 bg-white/15 px-3 py-1.5 rounded-full text-xs text-white/90 mt-3">
                      <MapPin size={14} /> {user?.loc} <ChevronRight size={14} />
                    </button>
                  </div>
                  <Wheat size={120} className="absolute right-[-10px] top-[-10px] text-white/15" />
                </div>

                <div className="flex flex-col gap-3 justify-center">
                  <div className="flex items-center gap-3 bg-white border-2 border-[#d4e6cc] rounded-2xl px-4 py-4 shadow-sm">
                    <Search size={20} className="text-[#7a9470]" />
                    <input 
                      type="text" 
                      placeholder="Search tractors, JCBs, harvesters..." 
                      className="flex-1 outline-none text-sm"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {categories.map(cat => (
                      <button 
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-5 py-2 rounded-full border-2 text-sm font-bold whitespace-nowrap transition-all ${
                          selectedCategory === cat ? 'bg-[#2d6e2d] text-white border-[#2d6e2d] shadow-md' : 'bg-white border-[#d4e6cc] text-[#3d5030]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <h3 className="font-display text-xl font-bold mb-4">Available Vehicles Near You</h3>
              
              {filteredVehicles.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {filteredVehicles.map((v, i) => (
                    <motion.div 
                      key={v.id}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => { setSelectedVehicle(v); setScreen('detail'); }}
                      className={`bg-white rounded-2xl overflow-hidden shadow-custom border border-[#d4e6cc] cursor-pointer ${i === 2 && filteredVehicles.length === 3 ? 'col-span-2 flex' : ''}`}
                    >
                      <img src={v.img} className={`${i === 2 && filteredVehicles.length === 3 ? 'w-40 h-32' : 'w-full h-32'} object-cover bg-[#e8f5e8]`} alt={v.name} referrerPolicy="no-referrer" />
                      <div className="p-3 flex-1">
                        <div className="font-bold text-sm">{v.name}</div>
                        <div className="text-[#2d6e2d] font-bold text-base">{v.rate}</div>
                        <div className="text-[#e07a1e] text-[10px] mt-1">{v.stars}</div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-3xl p-8 text-center border-2 border-dashed border-[#d4e6cc]">
                  <div className="text-4xl mb-4">🚜</div>
                  <h4 className="font-bold text-lg mb-2">No vehicles found</h4>
                  <p className="text-sm text-[#7a9470] mb-6">
                    {vehicles.length === 0 
                      ? "Your database is empty. Add some sample vehicles to get started!" 
                      : "Try a different search term or category."}
                  </p>
                  {vehicles.length === 0 && (
                    <button 
                      onClick={seedDatabase}
                      disabled={loading}
                      className="bg-[#2d6e2d] text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:shadow-xl transition-all disabled:opacity-50"
                    >
                      {loading ? 'Adding...' : 'Populate Sample Vehicles'}
                    </button>
                  )}
                  {searchQuery && (
                    <button 
                      onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }}
                      className="text-[#2d6e2d] font-bold text-sm underline"
                    >
                      Clear search
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {screen === 'detail' && selectedVehicle && (
          <motion.div 
            key="detail"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="min-h-screen bg-[#faf8f2] pb-24"
          >
            <div className="relative">
              <img src={selectedVehicle.img} className="w-full h-64 object-cover" alt={selectedVehicle.name} referrerPolicy="no-referrer" />
              <button 
                onClick={() => setScreen('home')}
                className="absolute top-4 left-4 w-10 h-10 bg-white/90 rounded-full flex items-center justify-center shadow-lg backdrop-blur-sm"
              >
                <ArrowLeft size={20} />
              </button>
            </div>

            <div className="p-5 max-w-4xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="md:order-2">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h1 className="font-display text-2xl font-bold">{selectedVehicle.name}</h1>
                      <div className="text-[#e07a1e] text-sm mt-1">{selectedVehicle.stars} (124 reviews)</div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-[#2d6e2d]">{selectedVehicle.rate}<small className="text-xs text-[#7a9470] font-normal">/hr</small></div>
                      <div className="text-xs text-[#4fac4f] font-bold">✓ Available</div>
                    </div>
                  </div>

                  <div className="flex gap-2 flex-wrap mb-5">
                    {selectedVehicle.specs.map(spec => (
                      <div key={spec} className="bg-[#e8f5e8] text-[#1a4a1a] px-3 py-1.5 rounded-full text-xs font-bold">✓ {spec}</div>
                    ))}
                  </div>

                  <p className="text-[#3d5030] text-sm leading-relaxed mb-6">{selectedVehicle.desc}</p>

                  <div className="bg-white border border-[#d4e6cc] rounded-2xl p-4 flex items-center gap-3 mb-6 shadow-sm">
                    <div className="w-12 h-12 rounded-full bg-[#e8f5e8] flex items-center justify-center text-xl">👨‍🌾</div>
                    <div className="flex-1">
                      <div className="font-bold text-sm">{selectedVehicle.owner}</div>
                      <div className="text-[#7a9470] text-xs">Vehicle Owner · ⭐ 4.9 rating</div>
                    </div>
                  </div>

                  <button 
                    onClick={() => setScreen('booking')}
                    className="w-full bg-[#4fac4f] text-white py-4 rounded-2xl font-bold text-lg shadow-xl"
                  >
                    Book Now 🚜
                  </button>
                </div>
                <div className="md:order-1">
                  <img src={selectedVehicle.img} className="w-full h-64 md:h-full object-cover rounded-2xl shadow-lg" alt={selectedVehicle.name} referrerPolicy="no-referrer" />
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {screen === 'booking' && selectedVehicle && (
          <motion.div 
            key="booking"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="min-h-screen bg-[#faf8f2] pb-24"
          >
            <div className="bg-[#1a4a1a] text-white h-14 px-4 flex items-center justify-between sticky top-0 z-40 shadow-lg">
              <button onClick={() => setScreen('detail')} className="p-2"><ArrowLeft size={20} /></button>
              <span className="font-bold text-lg">📅 Book Vehicle</span>
              <div className="w-10" />
            </div>

            <div className="p-5 max-w-4xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h2 className="font-display text-2xl font-bold mb-5">Booking Details</h2>
                  
                  <div className="bg-white rounded-2xl p-5 border border-[#d4e6cc] shadow-custom mb-4">
                    <h3 className="font-bold text-base mb-4 flex items-center gap-2"><Calendar size={18} /> Select Date</h3>
                    <input 
                      type="date" 
                      className="w-full p-4 border-2 border-[#d4e6cc] rounded-xl outline-none focus:border-[#4fac4f]"
                      value={bookingData.date}
                      onChange={(e) => setBookingData({ ...bookingData, date: e.target.value })}
                    />
                  </div>

                  <div className="bg-white rounded-2xl p-5 border border-[#d4e6cc] shadow-custom mb-4">
                    <h3 className="font-bold text-base mb-4 flex items-center gap-2"><Clock size={18} /> Duration</h3>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">Hours Required</span>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => setBookingData({ ...bookingData, hours: Math.max(1, bookingData.hours - 1) })}
                          className="w-9 h-9 rounded-full bg-[#e8f5e8] text-[#1a4a1a] flex items-center justify-center font-bold"
                        >−</button>
                        <span className="font-bold text-lg min-w-[20px] text-center">{bookingData.hours}</span>
                        <button 
                          onClick={() => setBookingData({ ...bookingData, hours: Math.min(24, bookingData.hours + 1) })}
                          className="w-9 h-9 rounded-full bg-[#2d6e2d] text-white flex items-center justify-center font-bold"
                        >+</button>
                        <span className="text-[#7a9470] text-sm">hrs</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="bg-white rounded-2xl p-5 border border-[#d4e6cc] shadow-custom mb-4">
                    <h3 className="font-bold text-base mb-4 flex items-center gap-2"><MapPin size={18} /> Delivery Address</h3>
                    <input 
                      type="text" 
                      className="w-full p-4 border-2 border-[#d4e6cc] rounded-xl outline-none focus:border-[#4fac4f]"
                      value={bookingData.loc}
                      onChange={(e) => setBookingData({ ...bookingData, loc: e.target.value })}
                    />
                  </div>

                  <div className="bg-white rounded-2xl p-6 border border-[#d4e6cc] shadow-custom mt-4">
                    <div className="flex justify-between items-center mb-6">
                      <span className="font-bold text-lg">Total Cost</span>
                      <span className="font-display text-2xl font-bold text-[#2d6e2d]">₹{(selectedVehicle.price * bookingData.hours).toLocaleString('en-IN')}</span>
                    </div>

                    <button 
                      onClick={() => setScreen('payment')}
                      className="w-full bg-[#4fac4f] text-white py-4 rounded-2xl font-bold text-lg shadow-xl"
                    >
                      Proceed to Payment →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {screen === 'payment' && selectedVehicle && (
          <motion.div 
            key="payment"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="min-h-screen bg-[#faf8f2] pb-24"
          >
            <div className="bg-[#1a4a1a] text-white h-14 px-4 flex items-center justify-between sticky top-0 z-40 shadow-lg">
              <button onClick={() => setScreen('booking')} className="p-2"><ArrowLeft size={20} /></button>
              <span className="font-bold text-lg">💳 Payment</span>
              <div className="w-10" />
            </div>

            <div className="p-5 max-w-lg mx-auto">
              <h2 className="font-display text-2xl font-bold mb-5">Secure Payment 🔒</h2>
              
              <div className="grid grid-cols-2 gap-3 mb-5">
                <button 
                  onClick={() => setPaymentData({ ...paymentData, method: 'upi' })}
                  className={`flex items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all ${paymentData.method === 'upi' ? 'border-[#2d6e2d] bg-[#e8f5e8] text-[#1a4a1a]' : 'border-[#d4e6cc] bg-white text-[#7a9470]'} font-bold`}
                >📱 UPI</button>
                <button 
                  onClick={() => setPaymentData({ ...paymentData, method: 'card' })}
                  className={`flex items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all ${paymentData.method === 'card' ? 'border-[#2d6e2d] bg-[#e8f5e8] text-[#1a4a1a]' : 'border-[#d4e6cc] bg-white text-[#7a9470]'} font-bold`}
                >💳 Card</button>
              </div>

              {paymentData.method === 'upi' ? (
                <div className="bg-white rounded-2xl p-5 border border-[#d4e6cc] shadow-custom mb-5">
                  <h3 className="font-bold text-sm mb-3">UPI ID</h3>
                  <input 
                    type="text" 
                    placeholder="yourname@upi" 
                    className="w-full p-4 border-2 border-[#d4e6cc] rounded-xl outline-none focus:border-[#4fac4f]"
                    value={paymentData.upiId}
                    onChange={(e) => setPaymentData({ ...paymentData, upiId: e.target.value })}
                  />
                </div>
              ) : (
                <div className="bg-white rounded-2xl p-5 border border-[#d4e6cc] shadow-custom mb-5">
                  <h3 className="font-bold text-sm mb-3">Card Details</h3>
                  <input 
                    type="text" 
                    placeholder="1234 5678 1234 5678" 
                    className="w-full p-4 border-2 border-[#d4e6cc] rounded-xl outline-none focus:border-[#4fac4f] mb-3"
                    value={paymentData.cardNumber}
                    onChange={(e) => setPaymentData({ ...paymentData, cardNumber: e.target.value.replace(/\D/g, '').slice(0, 16) })}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input type="text" placeholder="MM/YY" className="w-full p-4 border-2 border-[#d4e6cc] rounded-xl outline-none focus:border-[#4fac4f]" />
                    <input type="text" placeholder="CVV" className="w-full p-4 border-2 border-[#d4e6cc] rounded-xl outline-none focus:border-[#4fac4f]" />
                  </div>
                </div>
              )}

              <div className="bg-white rounded-2xl p-5 border border-[#d4e6cc] shadow-custom mb-6">
                <h3 className="font-bold text-sm mb-4">Order Summary</h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm"><span>Vehicle</span><span className="font-bold">{selectedVehicle.name}</span></div>
                  <div className="flex justify-between text-sm"><span>Duration</span><span className="font-bold">{bookingData.hours} Hours</span></div>
                  <div className="flex justify-between text-sm"><span>Rate</span><span className="font-bold">{selectedVehicle.rate}</span></div>
                  <div className="flex justify-between text-base border-t border-[#d4e6cc] pt-3">
                    <span className="font-bold">Total</span>
                    <span className="font-bold text-[#2d6e2d]">₹{(selectedVehicle.price * bookingData.hours).toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              <button 
                onClick={handleBooking}
                disabled={loading}
                className="w-full bg-[#4fac4f] text-white py-4 rounded-2xl font-bold text-lg shadow-xl disabled:opacity-50"
              >
                {loading ? 'Processing...' : 'Pay Now 🔒'}
              </button>
            </div>
          </motion.div>
        )}

        {screen === 'confirm' && (
          <motion.div 
            key="confirm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="min-h-screen bg-[#faf8f2] flex flex-col"
          >
            <div className="bg-[#1a4a1a] text-white h-14 px-4 flex items-center justify-between sticky top-0 z-40">
              <button onClick={() => setScreen('home')} className="p-2"><X size={20} /></button>
              <span className="font-bold text-lg">✅ Confirmed</span>
              <div className="w-10" />
            </div>

            <div className="p-8 text-center flex-1">
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="text-8xl mb-4"
              >✅</motion.div>
              <h2 className="font-display text-3xl font-bold text-[#1a4a1a] mb-2">Booking Confirmed!</h2>
              <p className="text-[#7a9470] text-sm mb-8">Owner will contact you shortly.</p>

              <div className="bg-white rounded-2xl p-5 border border-[#d4e6cc] shadow-custom text-left space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#e8f5e8] flex items-center justify-center text-sm">🎫</div>
                  <div>
                    <div className="text-[10px] text-[#7a9470]">Booking ID</div>
                    <div className="font-bold text-sm bg-[#e8f5e8] px-2 py-0.5 rounded text-[#1a4a1a] font-mono">AGR{Math.floor(Math.random()*90000)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#e8f5e8] flex items-center justify-center text-sm">🚜</div>
                  <div>
                    <div className="text-[10px] text-[#7a9470]">Vehicle</div>
                    <div className="font-bold text-sm">{selectedVehicle?.name}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#e8f5e8] flex items-center justify-center text-sm">📅</div>
                  <div>
                    <div className="text-[10px] text-[#7a9470]">Date</div>
                    <div className="font-bold text-sm">{bookingData.date}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#e8f5e8] flex items-center justify-center text-sm">💰</div>
                  <div>
                    <div className="text-[10px] text-[#7a9470]">Amount Paid</div>
                    <div className="font-bold text-lg text-[#2d6e2d]">₹{(selectedVehicle!.price * bookingData.hours).toLocaleString('en-IN')}</div>
                  </div>
                </div>
              </div>

              <div className="mt-10 space-y-3">
                <button 
                  onClick={() => setScreen('farmer-bookings')}
                  className="w-full bg-[#4fac4f] text-white py-4 rounded-2xl font-bold text-lg shadow-xl"
                >
                  View My Bookings
                </button>
                <button 
                  onClick={() => setScreen('home')}
                  className="w-full bg-transparent text-[#2d6e2d] py-4 rounded-2xl font-bold text-lg border-2 border-[#2d6e2d]"
                >
                  Back to Home
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {screen === 'farmer-bookings' && (
          <motion.div 
            key="farmer-bookings"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="pb-24"
          >
            <div className="bg-[#1a4a1a] text-white h-14 px-4 flex items-center justify-between sticky top-0 z-40 shadow-lg">
              <button className="p-2"><Bell size={20} /></button>
              <span className="font-bold text-lg">📋 My Bookings</span>
              <button onClick={() => setIsMenuOpen(true)} className="p-2"><Menu size={20} /></button>
            </div>

            <div className="p-4 max-w-lg mx-auto">
              <div className="bg-gradient-to-br from-[#1a4a1a] to-[#2d6e2d] rounded-2xl p-6 text-center text-white mb-6">
                <div className="text-5xl mb-2">👨‍🌾</div>
                <h2 className="font-display text-xl font-bold">{user?.name}</h2>
                <p className="text-white/70 text-xs">{user?.phone} · Farmer</p>
              </div>

              <div className="flex bg-white rounded-xl p-1 gap-1 border border-[#d4e6cc] mb-6">
                <button 
                  onClick={() => setBookingFilter('upcoming')}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${bookingFilter === 'upcoming' ? 'bg-[#2d6e2d] text-white' : 'text-[#7a9470]'}`}
                >Upcoming</button>
                <button 
                  onClick={() => setBookingFilter('history')}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${bookingFilter === 'history' ? 'bg-[#2d6e2d] text-white' : 'text-[#7a9470]'}`}
                >History</button>
                <button 
                  onClick={() => setBookingFilter('spent')}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${bookingFilter === 'spent' ? 'bg-[#2d6e2d] text-white' : 'text-[#7a9470]'}`}
                >Spent</button>
              </div>

              <div className="space-y-3">
                {bookingFilter === 'spent' ? (
                  <div className="bg-white rounded-2xl p-6 border border-[#d4e6cc] shadow-sm text-center">
                    <div className="text-sm text-[#7a9470] mb-1">Total Amount Spent</div>
                    <div className="text-4xl font-display font-bold text-[#1a4a1a]">₹{bookings.reduce((acc, b) => acc + b.amount, 0).toLocaleString('en-IN')}</div>
                    <div className="w-full h-2 bg-zinc-100 rounded-full mt-6 overflow-hidden">
                      <div className="h-full bg-[#4fac4f] w-[65%]" />
                    </div>
                    <div className="flex justify-between mt-2 text-[10px] font-bold text-[#7a9470]">
                      <span>JAN</span>
                      <span>FEB</span>
                      <span>MAR</span>
                      <span>APR</span>
                    </div>
                  </div>
                ) : (
                  bookings
                    .filter(b => {
                      if (bookingFilter === 'upcoming') return b.status === 'upcoming' || b.status === 'pending';
                      if (bookingFilter === 'history') return b.status === 'accepted' || b.status === 'declined';
                      return true;
                    })
                    .map(b => (
                      <div key={b.id} className="bg-white rounded-2xl p-4 flex gap-3 items-center border border-[#d4e6cc] shadow-sm">
                        <img src={b.img} className="w-14 h-14 rounded-xl object-cover bg-[#e8f5e8]" alt={b.vehicle} referrerPolicy="no-referrer" />
                        <div className="flex-1">
                          <div className="font-bold text-sm">{b.vehicle}</div>
                          <div className="text-xs text-[#7a9470]">{b.hours} hrs · {b.loc}</div>
                          <span className={`inline-block text-[10px] px-2 py-0.5 rounded font-bold mt-1 uppercase tracking-wider ${
                            b.status === 'accepted' ? 'bg-[#e8f5e8] text-[#1a4a1a]' : 
                            b.status === 'declined' ? 'bg-red-50 text-red-600' : 
                            'bg-zinc-100 text-zinc-600'
                          }`}>{b.status}</span>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-sm text-[#1a4a1a]">₹{b.amount.toLocaleString('en-IN')}</div>
                          <div className="text-[10px] text-[#7a9470]">{b.date}</div>
                        </div>
                      </div>
                    ))
                )}
                {bookings.length === 0 && bookingFilter !== 'spent' && (
                  <div className="text-center py-10 text-[#7a9470]">No bookings found</div>
                )}
              </div>

              <button className="w-full mt-8 p-4 rounded-xl border-2 border-[#d4e6cc] bg-white flex items-center gap-3 font-bold text-sm shadow-sm">
                <UserIcon size={18} /> Edit Profile
              </button>
              <button 
                onClick={handleLogout}
                className="w-full mt-3 p-4 rounded-xl border-2 border-[#d4e6cc] bg-white flex items-center gap-3 font-bold text-sm text-[#e07a1e] shadow-sm"
              >
                <LogOut size={18} /> Logout
              </button>

              {vehicles.length === 0 && (
                <div className="mt-8 p-6 bg-[#e8f5e8] border-2 border-dashed border-[#4fac4f] rounded-2xl text-center">
                  <h4 className="font-bold text-[#1a4a1a] mb-2">Database is Empty</h4>
                  <p className="text-sm text-[#3d5030] mb-4">Click below to add sample tractors and equipment to your app.</p>
                  <button 
                    onClick={seedDatabase}
                    disabled={loading}
                    className="bg-[#4fac4f] text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:bg-[#3d8c3d] transition-all disabled:opacity-50"
                  >
                    {loading ? 'Adding...' : 'Populate Sample Vehicles 🚜'}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {screen === 'owner-home' && (
          <motion.div 
            key="owner-home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="pb-24 bg-[#fdfaf7] min-h-screen"
          >
            <div className="bg-[#1a4a1a] text-white h-16 px-4 flex items-center justify-between sticky top-0 z-40 shadow-md">
              <div className="flex items-center gap-2">
                <button className="p-2 relative hover:bg-white/10 rounded-full transition-colors">
                  <Bell size={20} />
                  <span className="absolute top-2 right-2 w-2 h-2 bg-orange-500 rounded-full border-2 border-[#1a4a1a]" />
                </button>
                {serverInfo && (
                  <button onClick={() => setShowGuide(true)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                    <Phone size={20} />
                  </button>
                )}
              </div>
              <span className="font-display font-bold text-lg tracking-tight">Owner Dashboard</span>
              <button onClick={() => setIsMenuOpen(true)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <Menu size={20} />
              </button>
            </div>

            <div className="bg-gradient-to-br from-[#1a4a1a] to-[#2d6e2d] px-6 pt-10 pb-16 text-center relative overflow-hidden">
              <div className="relative z-10">
                <div className="w-24 h-24 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-4xl mx-auto mb-4 shadow-2xl rotate-3">
                  <span className="-rotate-3">🏭</span>
                </div>
                <h2 className="font-display text-2xl font-extrabold text-white tracking-tight">{user?.name}</h2>
                <p className="text-white/70 text-sm font-medium mt-1">{user?.phone} · Equipment Partner</p>
                <div className="flex justify-center gap-2 mt-4">
                  <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-[10px] text-white font-bold uppercase tracking-wider border border-white/10">⭐ 4.9 Rating</span>
                  <span className="bg-orange-500/80 backdrop-blur-md px-3 py-1 rounded-full text-[10px] text-white font-bold uppercase tracking-wider border border-white/10">Verified</span>
                </div>
              </div>
              <Tractor size={160} className="absolute -right-10 -bottom-10 text-white/5 rotate-12" />
              <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10" />
            </div>

            <div className="px-5 -mt-8 max-w-4xl mx-auto relative z-20">
              <div className="grid grid-cols-3 gap-3 mb-8">
                <div className="bg-white rounded-2xl p-4 flex flex-col items-center justify-center border border-[#d4e6cc] shadow-sm">
                  <div className="font-display text-2xl font-black text-[#1a4a1a] leading-none">{ownerStats?.vehicles || 0}</div>
                  <div className="text-[9px] text-[#7a9470] font-black uppercase tracking-widest mt-2">Vehicles</div>
                </div>
                <div className="bg-white rounded-2xl p-4 flex flex-col items-center justify-center border border-[#d4e6cc] shadow-sm">
                  <div className="font-display text-2xl font-black text-[#e07a1e] leading-none">{ownerStats?.bookings || 0}</div>
                  <div className="text-[9px] text-[#7a9470] font-black uppercase tracking-widest mt-2">Bookings</div>
                </div>
                <div className="bg-white rounded-2xl p-4 flex flex-col items-center justify-center border border-[#d4e6cc] shadow-sm">
                  <div className="font-display text-2xl font-black text-[#1a4a1a] leading-none">{ownerStats?.rating || 4.9}</div>
                  <div className="text-[9px] text-[#7a9470] font-black uppercase tracking-widest mt-2">Avg Rating</div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <div className="bg-zinc-900 rounded-3xl p-6 text-white shadow-2xl relative overflow-hidden">
                  <div className="relative z-10">
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="font-display text-sm font-bold text-zinc-400 uppercase tracking-widest">Total Earnings</h3>
                      <span className="bg-green-500/20 text-green-400 text-[10px] font-bold px-2 py-1 rounded-lg">+12.5%</span>
                    </div>
                    <div className="font-display text-4xl font-black text-white tracking-tighter">₹{(ownerStats?.totalEarnings || 0).toLocaleString('en-IN')}</div>
                    <p className="text-[10px] text-zinc-500 mt-2 font-medium">Earnings for April 2024 · Updated just now</p>
                    
                    <div className="grid grid-cols-2 gap-3 mt-6">
                      <div className="bg-white/5 rounded-2xl p-3 border border-white/5">
                        <div className="text-xs text-zinc-400 mb-1">Weekly</div>
                        <div className="text-lg font-bold">₹18,200</div>
                      </div>
                      <div className="bg-white/5 rounded-2xl p-3 border border-white/5">
                        <div className="text-xs text-zinc-400 mb-1">Today</div>
                        <div className="text-lg font-bold text-orange-400">₹6,400</div>
                      </div>
                    </div>
                  </div>
                  <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-orange-500/10 rounded-full blur-3xl" />
                </div>

                <div className="flex flex-col gap-3">
                  <button 
                    onClick={() => { setScreen('owner-vehicles'); setIsAddVehicleOpen(true); }}
                    className="flex-1 p-5 rounded-2xl border-2 border-dashed border-[#d4e6cc] bg-white text-[#1a4a1a] font-bold flex items-center justify-center gap-3 shadow-sm hover:border-[#1a4a1a] transition-all group"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#e8f5e8] flex items-center justify-center text-[#2d6e2d] group-hover:scale-110 transition-transform">
                      <Plus size={20} />
                    </div>
                    <div className="text-left">
                      <div className="text-sm">Add New Vehicle</div>
                      <div className="text-[10px] text-[#7a9470] font-normal">List your equipment</div>
                    </div>
                  </button>
                  <button 
                    onClick={() => setScreen('owner-requests')}
                    className="flex-1 p-5 rounded-2xl bg-[#1a4a1a] text-white font-bold flex items-center justify-center gap-3 shadow-xl hover:bg-[#2d6e2d] transition-all"
                  >
                    <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                      <Calendar size={20} />
                    </div>
                    <div className="text-left">
                      <div className="text-sm">Manage Requests</div>
                      <div className="text-[10px] text-white/60 font-normal">Check pending bookings</div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-end mb-4 px-1">
                <div>
                  <h3 className="font-display text-xl font-black text-[#1a4a1a]">Recent Requests</h3>
                  <p className="text-[10px] text-[#7a9470] font-bold uppercase tracking-widest">Pending Confirmation</p>
                </div>
                <button onClick={() => setScreen('owner-requests')} className="text-[#e07a1e] text-xs font-bold hover:underline">View All</button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {bookings.filter(b => b.status === 'pending').slice(0, 4).map(b => (
                  <div key={b.id} className="bg-white rounded-3xl p-5 border border-[#d4e6cc] shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 rounded-2xl bg-[#fdfaf7] border border-[#d4e6cc] flex items-center justify-center text-2xl shadow-inner">👨‍🌾</div>
                      <div className="flex-1">
                        <div className="font-bold text-sm text-[#1a4a1a]">{b.farmerName}</div>
                        <div className="text-[10px] text-[#7a9470] font-medium flex items-center gap-1">
                          <Clock size={10} /> Just now
                        </div>
                      </div>
                      <div className="px-3 py-1 rounded-full bg-orange-100 text-orange-600 text-[9px] font-black uppercase tracking-wider">Pending</div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 mb-5">
                      <div className="bg-[#fdfaf7] p-2 rounded-xl border border-[#d4e6cc]/50">
                        <div className="text-[8px] text-[#7a9470] font-bold uppercase mb-0.5">Vehicle</div>
                        <div className="text-[10px] font-bold text-[#1a4a1a] truncate">🚜 {b.vehicle}</div>
                      </div>
                      <div className="bg-[#fdfaf7] p-2 rounded-xl border border-[#d4e6cc]/50">
                        <div className="text-[8px] text-[#7a9470] font-bold uppercase mb-0.5">Date</div>
                        <div className="text-[10px] font-bold text-[#1a4a1a]">📅 {b.date}</div>
                      </div>
                      <div className="bg-[#fdfaf7] p-2 rounded-xl border border-[#d4e6cc]/50">
                        <div className="text-[8px] text-[#7a9470] font-bold uppercase mb-0.5">Duration</div>
                        <div className="text-[10px] font-bold text-[#1a4a1a]">⏱ {b.hours} Hours</div>
                      </div>
                      <div className="bg-[#fdfaf7] p-2 rounded-xl border border-[#d4e6cc]/50">
                        <div className="text-[8px] text-[#7a9470] font-bold uppercase mb-0.5">Amount</div>
                        <div className="text-[10px] font-bold text-[#e07a1e]">₹{b.amount.toLocaleString('en-IN')}</div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button 
                        onClick={() => updateBookingStatus(b.id, 'accepted')}
                        className="flex-1 bg-[#2d6e2d] text-white py-3 rounded-2xl text-xs font-bold shadow-lg shadow-green-900/10 active:scale-95 transition-transform"
                      >Accept</button>
                      <button 
                        onClick={() => updateBookingStatus(b.id, 'declined')}
                        className="flex-1 bg-white border border-red-100 text-red-500 py-3 rounded-2xl text-xs font-bold active:scale-95 transition-transform"
                      >Decline</button>
                    </div>
                  </div>
                ))}
                {bookings.filter(b => b.status === 'pending').length === 0 && (
                  <div className="col-span-full bg-white rounded-3xl p-10 text-center border-2 border-dashed border-[#d4e6cc]">
                    <div className="w-16 h-16 bg-[#fdfaf7] rounded-full flex items-center justify-center text-3xl mx-auto mb-4">😴</div>
                    <h4 className="font-bold text-[#1a4a1a]">No pending requests</h4>
                    <p className="text-xs text-[#7a9470] mt-1">New requests will appear here as they come in.</p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {screen === 'owner-requests' && (
          <motion.div 
            key="owner-requests"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="min-h-screen bg-[#f5ede4] pb-24"
          >
            <div className="bg-gradient-to-br from-[#b35a00] to-[#e07a1e] text-white h-14 px-4 flex items-center justify-between sticky top-0 z-40 shadow-lg">
              <button onClick={() => setScreen('owner-home')} className="p-2"><ArrowLeft size={20} /></button>
              <span className="font-bold text-lg">📥 Booking Requests</span>
              <div className="w-10" />
            </div>

            <div className="p-5 max-w-lg mx-auto">
              <div className="flex bg-white rounded-xl p-1 gap-1 border border-[#d4e6cc] mb-6 shadow-sm">
                <button 
                  onClick={() => setRequestFilter('pending')}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${requestFilter === 'pending' ? 'bg-[#e07a1e] text-white' : 'text-[#7a9470]'}`}
                >Pending</button>
                <button 
                  onClick={() => setRequestFilter('accepted')}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${requestFilter === 'accepted' ? 'bg-[#e07a1e] text-white' : 'text-[#7a9470]'}`}
                >Accepted</button>
                <button 
                  onClick={() => setRequestFilter('declined')}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${requestFilter === 'declined' ? 'bg-[#e07a1e] text-white' : 'text-[#7a9470]'}`}
                >Declined</button>
              </div>

              <div className="space-y-4">
                {bookings
                  .filter(b => b.status === requestFilter)
                  .map(b => (
                    <div key={b.id} className="bg-white rounded-2xl p-4 border border-[#d4e6cc] shadow-sm">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-full bg-[#e8f5e8] flex items-center justify-center text-lg">👨‍🌾</div>
                      <div className="flex-1">
                        <div className="font-bold text-sm">{b.farmerName}</div>
                        <div className="text-[10px] text-[#7a9470]">2 hours ago</div>
                      </div>
                      <span className={`text-[10px] font-bold px-3 py-1 rounded-full ${
                        b.status === 'accepted' ? 'bg-[#e8f5e8] text-[#1a4a1a]' : 
                        b.status === 'declined' ? 'bg-red-50 text-red-600' : 
                        'bg-[#fff3e8] text-[#e07a1e]'
                      }`}>
                        {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
                      </span>
                    </div>
                    <div className="flex gap-2 flex-wrap mb-4">
                      <span className="bg-zinc-100 px-2.5 py-1 rounded-lg text-[10px] font-medium">🚜 {b.vehicle}</span>
                      <span className="bg-zinc-100 px-2.5 py-1 rounded-lg text-[10px] font-medium">📅 {b.date}</span>
                      <span className="bg-zinc-100 px-2.5 py-1 rounded-lg text-[10px] font-medium">⏱ {b.hours} hrs</span>
                      <span className="bg-zinc-100 px-2.5 py-1 rounded-lg text-[10px] font-medium">💰 ₹{b.amount.toLocaleString('en-IN')}</span>
                      <span className="bg-zinc-100 px-2.5 py-1 rounded-lg text-[10px] font-medium">📍 {b.loc}</span>
                    </div>
                    {b.status === 'pending' && (
                      <div className="flex gap-2">
                        <button 
                          onClick={() => updateBookingStatus(b.id, 'accepted')}
                          className="flex-1 bg-[#4fac4f] text-white py-2.5 rounded-xl text-xs font-bold"
                        >✅ Accept</button>
                        <button 
                          onClick={() => updateBookingStatus(b.id, 'declined')}
                          className="flex-1 bg-white border border-red-200 text-red-600 py-2.5 rounded-xl text-xs font-bold"
                        >❌ Decline</button>
                      </div>
                    )}
                  </div>
                ))}
                {bookings.filter(b => b.status === requestFilter).length === 0 && (
                  <div className="text-center py-10 text-[#7a9470] text-sm">No {requestFilter} requests</div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {screen === 'location' && (
          <motion.div 
            key="location"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="min-h-screen bg-[#faf8f2] pb-24"
          >
            <div className="bg-[#1a4a1a] text-white h-14 px-4 flex items-center justify-between sticky top-0 z-40 shadow-lg">
              <button onClick={() => setScreen('home')} className="p-2"><ArrowLeft size={20} /></button>
              <span className="font-bold text-lg">📍 Location</span>
              <div className="w-10" />
            </div>
            <div className="p-5 max-w-lg mx-auto">
              <h2 className="font-display text-2xl font-bold mb-5">Set Your Location</h2>
              <div className="bg-gradient-to-br from-[#d4edda] to-[#a8d5b5] rounded-2xl h-52 flex flex-col items-center justify-center relative overflow-hidden mb-6 border border-[#d4e6cc]">
                <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 1, repeat: Infinity }} className="text-5xl">📍</motion.div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 translate-y-8 bg-white px-3 py-1 rounded-lg text-xs font-bold shadow-md">Your Farm</div>
              </div>
              <div className="space-y-3">
                <button 
                  onClick={() => {
                    if (navigator.geolocation) {
                      showToast('🛰️ Fetching location...');
                      navigator.geolocation.getCurrentPosition(
                        (pos) => {
                          const { latitude, longitude } = pos.coords;
                          const locStr = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
                          setUser(user ? { ...user, loc: locStr } : null);
                          showToast('📍 Location updated!');
                        },
                        (err) => {
                          showToast('❌ Location access denied');
                        }
                      );
                    } else {
                      showToast('❌ Geolocation not supported');
                    }
                  }}
                  className="w-full p-4 bg-[#e8f5e8] border-2 border-[#2d6e2d] rounded-xl flex items-center gap-3 text-left"
                >
                  <div className="w-3 h-3 rounded-full bg-[#2d6e2d]" />
                  <div className="flex-1">
                    <div className="font-bold text-sm">Use Current Location</div>
                    <div className="text-[10px] text-[#7a9470]">Using GPS automatically</div>
                  </div>
                  <ChevronRight size={16} className="text-[#7a9470]" />
                </button>
                <div className="w-full p-4 bg-white border-2 border-[#d4e6cc] rounded-xl flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-[#e07a1e]" />
                  <input 
                    type="text" 
                    placeholder="Type your location..." 
                    className="flex-1 outline-none text-sm font-medium"
                    value={user?.loc}
                    onChange={(e) => setUser(user ? { ...user, loc: e.target.value } : null)}
                  />
                  <ChevronRight size={16} className="text-[#7a9470]" />
                </div>
              </div>
              <button 
                onClick={saveLocation} 
                disabled={loading}
                className="w-full bg-[#4fac4f] text-white py-4 rounded-2xl font-bold text-lg shadow-xl mt-8 disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Confirm Location'}
              </button>
            </div>
          </motion.div>
        )}

        {screen === 'owner-vehicles' && (
          <motion.div 
            key="owner-vehicles"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="min-h-screen bg-[#f5ede4] pb-24"
          >
            <div className="bg-gradient-to-br from-[#b35a00] to-[#e07a1e] text-white h-14 px-4 flex items-center justify-between sticky top-0 z-40 shadow-lg">
              <button onClick={() => setScreen('owner-home')} className="p-2"><ArrowLeft size={20} /></button>
              <span className="font-bold text-lg">🚜 My Vehicles</span>
              <div className="w-10" />
            </div>
            <div className="p-5 max-w-lg mx-auto">
              <button 
                onClick={() => setIsAddVehicleOpen(true)}
                className="w-full p-4 rounded-xl border-2 border-dashed border-[#4fac4f] bg-[#e8f5e8] text-[#2d6e2d] font-bold flex items-center justify-center gap-2 mb-6"
              >
                <Plus size={20} /> Add New Vehicle
              </button>
              
              <AnimatePresence>
                {isAddVehicleOpen && (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    className="bg-white rounded-2xl p-6 border-2 border-[#4fac4f] mb-6 shadow-xl"
                  >
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="font-bold text-lg">Add New Vehicle</h3>
                      <button onClick={() => setIsAddVehicleOpen(false)} className="text-[#7a9470]"><X size={20} /></button>
                    </div>
                    <div className="space-y-4">
                      <input 
                        type="text" 
                        placeholder="Vehicle Name (e.g. Mahindra 45HP)" 
                        className="w-full p-3 rounded-xl border border-[#d4e6cc] outline-none focus:border-[#4fac4f]"
                        value={newVehicleData.name}
                        onChange={(e) => setNewVehicleData({ ...newVehicleData, name: e.target.value })}
                      />
                      <select 
                        className="w-full p-3 rounded-xl border border-[#d4e6cc] outline-none focus:border-[#4fac4f]"
                        value={newVehicleData.type}
                        onChange={(e) => setNewVehicleData({ ...newVehicleData, type: e.target.value })}
                      >
                        {categories.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <input 
                        type="number" 
                        placeholder="Rate per hour (₹)" 
                        className="w-full p-3 rounded-xl border border-[#d4e6cc] outline-none focus:border-[#4fac4f]"
                        value={newVehicleData.rate}
                        onChange={(e) => setNewVehicleData({ ...newVehicleData, rate: e.target.value })}
                      />
                      <input 
                        type="text" 
                        placeholder="Location" 
                        className="w-full p-3 rounded-xl border border-[#d4e6cc] outline-none focus:border-[#4fac4f]"
                        value={newVehicleData.loc}
                        onChange={(e) => setNewVehicleData({ ...newVehicleData, loc: e.target.value })}
                      />
                      <div className="relative">
                        <textarea 
                          placeholder="Description" 
                          className="w-full p-3 pr-10 rounded-xl border border-[#d4e6cc] outline-none focus:border-[#4fac4f] h-24"
                          value={newVehicleData.desc}
                          onChange={(e) => setNewVehicleData({ ...newVehicleData, desc: e.target.value })}
                        />
                        <button 
                          onClick={generateAiDescription}
                          disabled={aiLoading}
                          className="absolute right-3 top-3 p-1.5 rounded-lg bg-orange-100 text-orange-600 hover:bg-orange-200 transition-colors disabled:opacity-50"
                          title="Generate description with AI"
                        >
                          <Sparkles size={16} className={aiLoading ? "animate-pulse" : ""} />
                        </button>
                      </div>
                      <button 
                        onClick={handleAddVehicle}
                        disabled={loading}
                        className="w-full bg-[#4fac4f] text-white py-4 rounded-xl font-bold shadow-lg disabled:opacity-50"
                      >
                        {loading ? 'Adding...' : 'Add Vehicle'}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="space-y-4">
                {vehicles.filter(v => v.ownerPhone === user?.phone).map(v => (
                  <div key={v.id} className="bg-white rounded-2xl p-4 flex gap-3 items-center border border-[#d4e6cc] shadow-sm">
                    <img src={v.img} className="w-16 h-16 rounded-xl object-cover bg-[#e8f5e8]" alt={v.name} referrerPolicy="no-referrer" />
                    <div className="flex-1">
                      <div className="font-bold text-sm">{v.name}</div>
                      <div className="text-[#2d6e2d] font-bold text-base">{v.rate}</div>
                      <div className="text-[10px] text-[#7a9470] mt-1">📍 {v.loc}</div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <button className="bg-[#e8f5e8] text-[#1a4a1a] px-3 py-1.5 rounded-lg text-[10px] font-bold">Edit</button>
                      <button 
                        onClick={() => handleDeleteVehicle(v.id)}
                        className="bg-red-50 text-red-600 px-3 py-1.5 rounded-lg text-[10px] font-bold"
                      >Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {screen === 'owner-earnings' && (
          <motion.div 
            key="owner-earnings"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="min-h-screen bg-[#f5ede4] pb-24"
          >
            <div className="bg-gradient-to-br from-[#b35a00] to-[#e07a1e] text-white h-14 px-4 flex items-center justify-between sticky top-0 z-40 shadow-lg">
              <button onClick={() => setScreen('owner-home')} className="p-2"><ArrowLeft size={20} /></button>
              <span className="font-bold text-lg">💰 Earnings</span>
              <div className="w-10" />
            </div>
            <div className="p-5 max-w-lg mx-auto">
              <div className="bg-gradient-to-br from-[#7a3a00] to-[#e07a1e] rounded-2xl p-6 text-white mb-6 shadow-xl">
                <h3 className="font-display text-xl opacity-90">Total Earnings</h3>
                <div className="font-display text-4xl font-bold my-2">₹{(ownerStats?.totalEarnings || 0).toLocaleString('en-IN')}</div>
                <p className="text-xs opacity-75">All time earnings</p>
                <div className="grid grid-cols-2 gap-3 mt-5">
                  <div className="bg-white/15 rounded-xl p-3 text-center">
                    <div className="text-lg font-bold">₹18,200</div>
                    <div className="text-[10px] opacity-80 mt-1">This Week</div>
                  </div>
                  <div className="bg-white/15 rounded-xl p-3 text-center">
                    <div className="text-lg font-bold">₹6,400</div>
                    <div className="text-[10px] opacity-80 mt-1">Today</div>
                  </div>
                </div>
              </div>
              <h3 className="font-display text-lg font-bold mb-4">Transaction History</h3>
              <div className="space-y-3">
                {bookings.filter(b => b.status === 'accepted' || b.status === 'completed').map(b => (
                  <div key={b.id} className="bg-white rounded-2xl p-4 flex gap-3 items-center border border-[#d4e6cc] shadow-sm">
                    <div className="w-12 h-12 rounded-xl bg-[#fff3e8] flex items-center justify-center text-2xl">💰</div>
                    <div className="flex-1">
                      <div className="font-bold text-sm">{b.vehicle}</div>
                      <div className="text-xs text-[#7a9470]">{b.farmerName} · {b.hours} hrs</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-sm text-[#e07a1e]">+₹{b.amount.toLocaleString('en-IN')}</div>
                      <div className="text-[10px] text-[#7a9470]">{b.date}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {screen === 'owner-profile' && (
          <motion.div 
            key="owner-profile"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="min-h-screen bg-[#fdfaf7] pb-24"
          >
            <div className="bg-[#1a4a1a] text-white h-16 px-4 flex items-center justify-between sticky top-0 z-40 shadow-md">
              <button onClick={() => setScreen('owner-home')} className="p-2 hover:bg-white/10 rounded-full transition-colors"><ArrowLeft size={20} /></button>
              <span className="font-display font-bold text-lg tracking-tight">My Profile</span>
              <div className="w-10" />
            </div>
            
            <div className="p-5 max-w-lg mx-auto">
              <div className="bg-gradient-to-br from-[#1a4a1a] to-[#2d6e2d] rounded-3xl p-8 text-center text-white mb-8 shadow-xl relative overflow-hidden">
                <div className="relative z-10">
                  <div className="w-24 h-24 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-5xl mx-auto mb-4 shadow-2xl">🏭</div>
                  <h2 className="font-display text-2xl font-black tracking-tight">{user?.name}</h2>
                  <p className="text-white/70 text-sm font-medium mt-1">{user?.phone} · Partner</p>
                  
                  <div className="flex justify-center items-center gap-6 mt-8 pt-6 border-t border-white/10">
                    <div className="text-center">
                      <div className="font-display text-xl font-black">{ownerStats?.vehicles || 0}</div>
                      <div className="text-[9px] opacity-60 font-bold uppercase tracking-widest mt-1">Vehicles</div>
                    </div>
                    <div className="w-[1px] h-8 bg-white/10" />
                    <div className="text-center">
                      <div className="font-display text-xl font-black">{ownerStats?.bookings || 0}</div>
                      <div className="text-[9px] opacity-60 font-bold uppercase tracking-widest mt-1">Bookings</div>
                    </div>
                    <div className="w-[1px] h-8 bg-white/10" />
                    <div className="text-center">
                      <div className="font-display text-xl font-black">4.9⭐</div>
                      <div className="text-[9px] opacity-60 font-bold uppercase tracking-widest mt-1">Rating</div>
                    </div>
                  </div>
                </div>
                <Tractor size={140} className="absolute -right-10 -bottom-10 text-white/5 rotate-12" />
              </div>

              <div className="mb-8">
                <h3 className="font-display text-sm font-black text-[#1a4a1a] uppercase tracking-widest mb-4 px-1">Business Settings</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-5 bg-white rounded-2xl border border-[#d4e6cc] shadow-sm">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[#e8f5e8] flex items-center justify-center text-[#2d6e2d]">
                        <CheckCircle2 size={20} />
                      </div>
                      <div>
                        <div className="font-bold text-sm text-[#1a4a1a]">Availability Status</div>
                        <div className="text-[10px] text-[#7a9470] font-medium">Accepting new bookings</div>
                      </div>
                    </div>
                    <div className="w-12 h-6 bg-[#2d6e2d] rounded-full relative shadow-inner">
                      <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm" />
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between p-5 bg-white rounded-2xl border border-[#d4e6cc] shadow-sm">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center text-zinc-400">
                        <Clock size={20} />
                      </div>
                      <div>
                        <div className="font-bold text-sm text-[#1a4a1a]">Instant Booking</div>
                        <div className="text-[10px] text-[#7a9470] font-medium">Auto-accept requests</div>
                      </div>
                    </div>
                    <div className="w-12 h-6 bg-zinc-200 rounded-full relative shadow-inner">
                      <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <button className="w-full p-5 rounded-2xl bg-white border border-[#d4e6cc] flex items-center justify-between font-bold text-sm text-[#1a4a1a] shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3">
                    <UserIcon size={18} className="text-[#7a9470]" />
                    <span>Edit Profile Details</span>
                  </div>
                  <ChevronRight size={18} className="text-[#d4e6cc]" />
                </button>
                
                <button 
                  onClick={handleLogout}
                  className="w-full p-5 rounded-2xl bg-white border border-[#d4e6cc] flex items-center justify-between font-bold text-sm text-red-500 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center gap-3">
                    <LogOut size={18} />
                    <span>Logout from Account</span>
                  </div>
                  <ChevronRight size={18} className="text-[#d4e6cc]" />
                </button>
              </div>

              {vehicles.length === 0 && (
                <div className="mt-10 p-8 bg-[#fdfaf7] border-2 border-dashed border-[#d4e6cc] rounded-3xl text-center">
                  <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-3xl mx-auto mb-4 shadow-sm">🚜</div>
                  <h4 className="font-bold text-[#1a4a1a] mb-2">No Vehicles Listed</h4>
                  <p className="text-xs text-[#7a9470] mb-6 leading-relaxed">Your equipment list is currently empty. Add sample data to see how it looks!</p>
                  <button 
                    onClick={seedDatabase}
                    disabled={loading}
                    className="w-full bg-[#1a4a1a] text-white py-4 rounded-2xl font-bold shadow-xl hover:bg-[#2d6e2d] transition-all disabled:opacity-50"
                  >
                    {loading ? 'Adding...' : 'Populate Sample Vehicles'}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- Bottom Nav --- */}
      {user && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#d4e6cc] h-16 px-2 flex items-center justify-around z-40 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
          {user.role === 'farmer' ? (
            <>
              <button onClick={() => setScreen('home')} className={`flex flex-col items-center gap-0.5 p-2 rounded-xl transition-all ${screen === 'home' ? 'text-[#2d6e2d]' : 'text-[#7a9470]'}`}>
                <div className="text-xl">🏠</div>
                <span className="text-[10px] font-bold">Home</span>
              </button>
              <button onClick={() => setScreen('home')} className={`flex flex-col items-center gap-0.5 p-2 rounded-xl transition-all ${screen === 'search' ? 'text-[#2d6e2d]' : 'text-[#7a9470]'}`}>
                <div className="text-xl">🔍</div>
                <span className="text-[10px] font-bold">Search</span>
              </button>
              <button onClick={() => setScreen('location')} className={`flex flex-col items-center gap-0.5 p-2 rounded-xl transition-all ${screen === 'location' ? 'text-[#2d6e2d]' : 'text-[#7a9470]'}`}>
                <div className="text-xl">📍</div>
                <span className="text-[10px] font-bold">Location</span>
              </button>
              <button onClick={() => setScreen('farmer-bookings')} className={`flex flex-col items-center gap-0.5 p-2 rounded-xl transition-all ${screen === 'farmer-bookings' ? 'text-[#2d6e2d]' : 'text-[#7a9470]'}`}>
                <div className="text-xl">📋</div>
                <span className="text-[10px] font-bold">Bookings</span>
              </button>
            </>
          ) : (
            <>
              <button onClick={() => setScreen('owner-home')} className={`flex flex-col items-center gap-0.5 p-2 rounded-xl transition-all ${screen === 'owner-home' ? 'text-[#e07a1e]' : 'text-[#7a9470]'}`}>
                <div className="text-xl">🏠</div>
                <span className="text-[10px] font-bold">Dashboard</span>
              </button>
              <button onClick={() => setScreen('owner-vehicles')} className={`flex flex-col items-center gap-0.5 p-2 rounded-xl transition-all ${screen === 'owner-vehicles' ? 'text-[#e07a1e]' : 'text-[#7a9470]'}`}>
                <div className="text-xl">🚜</div>
                <span className="text-[10px] font-bold">Vehicles</span>
              </button>
              <button onClick={() => setScreen('owner-requests')} className={`flex flex-col items-center gap-0.5 p-2 rounded-xl transition-all ${screen === 'owner-requests' ? 'text-[#e07a1e]' : 'text-[#7a9470]'}`}>
                <div className="text-xl">📥</div>
                <span className="text-[10px] font-bold">Requests</span>
              </button>
              <button onClick={() => setScreen('owner-earnings')} className={`flex flex-col items-center gap-0.5 p-2 rounded-xl transition-all ${screen === 'owner-earnings' ? 'text-[#e07a1e]' : 'text-[#7a9470]'}`}>
                <div className="text-xl">💰</div>
                <span className="text-[10px] font-bold">Earnings</span>
              </button>
              <button onClick={() => setScreen('owner-profile')} className={`flex flex-col items-center gap-0.5 p-2 rounded-xl transition-all ${screen === 'owner-profile' ? 'text-[#e07a1e]' : 'text-[#7a9470]'}`}>
                <div className="text-xl">👤</div>
                <span className="text-[10px] font-bold">Profile</span>
              </button>
            </>
          )}
        </nav>
      )}

      {/* --- Toast --- */}
      <AnimatePresence>
        {toast && <Toast message={toast} onClose={() => setToast(null)} />}
        {showGuide && <ConnectionGuide serverInfo={serverInfo} onClose={() => setShowGuide(false)} />}
        {showDebug && <DebugInfo vehicles={vehicles} user={user} serverInfo={serverInfo} />}
      </AnimatePresence>
      </div>
    </div>
  );
}
