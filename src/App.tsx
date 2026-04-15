import React, { useState, useEffect, useMemo, Component, ErrorInfo, ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { 
  ShoppingBasket, 
  User, 
  Plus, 
  Search, 
  ShoppingCart, 
  LogOut, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  CreditCard, 
  Truck, 
  Package, 
  TrendingUp, 
  Wallet, 
  ArrowRight, 
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Store,
  ChevronDown,
  Menu,
  X,
  Copy,
  Mail,
  Lock,
  User as UserIcon,
  Clock,
  Calendar,
  MapPin,
  Phone,
  Smartphone,
  Building2,
  AlertTriangle
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Helper for Tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let message = this.state.error?.message || "Something went wrong. Please try again later.";
      try {
        if (this.state.error?.message) {
          const parsed = JSON.parse(this.state.error.message);
          if (parsed.error) {
            message = parsed.error;
          }
        }
      } catch (e) {
        // Not a JSON error
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-red-50 p-4">
          <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-xl border border-red-100 text-center">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <XCircle className="h-8 w-8" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Application Error</h2>
            <p className="text-slate-600 mb-8">{message}</p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: 'farmer' | 'customer';
  password?: string; // Added for demo auth purposes
  bankDetails?: {
    upiId?: string;
    accountHolder?: string;
    accountNumber?: string;
    ifscCode?: string;
    bankName?: string;
  };
  createdAt: any;
}

interface Product {
  id: string;
  name: string;
  pricePerKg: number;
  imageUrl: string;
  farmerId: string;
  farmerName: string;
  category: string;
  createdAt: any;
}

interface CartItem extends Product {
  quantity: number;
}

interface Order {
  id: string;
  customerId: string;
  items: CartItem[];
  totalAmount: number;
  paymentMethod: string;
  status: 'pending' | 'paid' | 'packed' | 'shipped' | 'delivered' | 'cancelled';
  deliveryDetails?: {
    fullName: string;
    phone: string;
    address: string;
    pincode: string;
    landmark?: string;
  };
  deliveryDate?: any;
  createdAt: any;
}

interface Payout {
  id: string;
  farmerId: string;
  amount: number;
  status: 'pending' | 'completed';
  transactionId: string;
  createdAt: any;
}

interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'order_placed' | 'status_update' | 'system';
  orderId?: string;
  read: boolean;
  createdAt: string;
}

// Local Storage Database Service
const localDb = {
  readAll() {
    const data = localStorage.getItem('farmfresh_db');
    return data ? JSON.parse(data) : { users: [], products: [], orders: [], notifications: [] };
  },
  saveAll(db: any) {
    localStorage.setItem('farmfresh_db', JSON.stringify(db));
  },
  read(collection: string) {
    const db = this.readAll();
    return db[collection] || [];
  },
  update(collection: string, data: any) {
    const db = this.readAll();
    db[collection] = data;
    this.saveAll(db);
  }
};

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleSelection, setRoleSelection] = useState<'farmer' | 'customer' | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [status, setStatus] = useState<'success' | 'canceled' | null>(null);
  const [isCodSuccess, setIsCodSuccess] = useState(false);
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);

  // Sync with Local DB
  const syncDb = () => {
    try {
      const data = localDb.readAll();
      setProducts(data.products || []);
      setOrders(data.orders || []);
      setNotifications(data.notifications || []);
      setUsers(data.users || []);
      
      const demoUserId = localStorage.getItem('demo_user_id');
      if (demoUserId) {
        const foundUser = (data.users || []).find((u: any) => u.uid === demoUserId);
        if (foundUser) {
          setUser(foundUser);
        }
      }
    } catch (err) {
      console.error("Failed to sync with Local DB:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    syncDb();
    
    const queryParams = new URLSearchParams(window.location.search);
    if (queryParams.get('success')) {
      setStatus('success');
      if (queryParams.get('cod')) setIsCodSuccess(true);
    }
    if (queryParams.get('canceled')) setStatus('canceled');

    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const updateDbCollection = async (collectionName: string, data: any) => {
    localDb.update(collectionName, data);
    syncDb();
  };

  const handleUpdateUser = async (updatedUser: UserProfile) => {
    const allUsers = localDb.read('users');
    const updatedUsers = allUsers.map((u: any) => u.uid === updatedUser.uid ? updatedUser : u);
    await updateDbCollection('users', updatedUsers);
    setUser(updatedUser);
  };

  const createNotification = async (userId: string, title: string, message: string, type: Notification['type'], orderId?: string) => {
    const allNotifications = localDb.read('notifications');
    const newNotification: Notification = {
      id: `notif-${Math.random().toString(36).substr(2, 9)}`,
      userId,
      title,
      message,
      type,
      orderId,
      read: false,
      createdAt: new Date().toISOString(),
    };
    await updateDbCollection('notifications', [newNotification, ...allNotifications]);
  };

  const markNotificationAsRead = async (notificationId: string) => {
    const updatedNotifications = notifications.map(n => 
      n.id === notificationId ? { ...n, read: true } : n
    );
    await updateDbCollection('notifications', updatedNotifications);
  };

  const markAllNotificationsAsRead = async () => {
    const updatedNotifications = notifications.map(n => ({ ...n, read: true }));
    await updateDbCollection('notifications', updatedNotifications);
  };

  // Handle post-payment order creation for online payments
  useEffect(() => {
    if (status === 'success' && user) {
      const pendingOrder = localStorage.getItem('pending_order');
      if (pendingOrder) {
        const orderData = JSON.parse(pendingOrder);
        const createOrder = async () => {
          try {
            // Calculate estimated delivery date (1 day from now)
            const deliveryDate = new Date();
            deliveryDate.setDate(deliveryDate.getDate() + 1);

            const newOrder = {
              id: `order-${Math.random().toString(36).substr(2, 9)}`,
              ...orderData,
              customerId: user.uid,
              status: 'paid',
              deliveryDate: deliveryDate.toISOString(),
              createdAt: new Date().toISOString(),
            };

            await updateDbCollection('orders', [...orders, newOrder]);
            
            // Notify customer
            await createNotification(
              user.uid,
              'Order Placed Successfully!',
              `Your order #${newOrder.id.slice(-4)} for ₹${newOrder.totalAmount.toFixed(2)} has been placed.`,
              'order_placed',
              newOrder.id
            );

            // Notify farmers
            const farmerIds = new Set((newOrder.items as any[]).map(item => item.farmerId));
            for (const farmerId of farmerIds) {
              await createNotification(
                farmerId as string,
                'New Order Received!',
                `You have a new order for ${(newOrder.items as any[]).filter(i => i.farmerId === farmerId).length} items.`,
                'order_placed',
                newOrder.id
              );
            }

            localStorage.removeItem('pending_order');
            setCart([]); // Clear cart after successful order creation
            // Clean URL
            window.history.replaceState({}, document.title, "/");
          } catch (err) {
            console.error("Error creating order:", err);
          }
        };
        createOrder();
      }
    }
  }, [status, user]);

  const handleGoogleLogin = async (role: 'farmer' | 'customer'): Promise<string | null> => {
    try {
      // Mock Login for basic frontend project
      const mockUid = `demo-${Math.random().toString(36).substr(2, 9)}`;
      const mockUser: UserProfile = {
        uid: mockUid,
        email: 'demo@example.com',
        name: 'Demo User',
        role: role,
        createdAt: new Date().toISOString(),
      };
      
      const allUsers = localDb.read('users');
      await updateDbCollection('users', [...allUsers, mockUser]);
      setUser(mockUser);
      localStorage.setItem('demo_user_id', mockUid);
      setToast({ message: `Welcome to FarmFresh, ${mockUser.name}!`, type: 'success' });
      return null;
    } catch (error: any) {
      console.error('Login error:', error);
      return 'An error occurred during login.';
    }
  };

  const handleEmailAuth = async (role: 'farmer' | 'customer', mode: 'login' | 'signup', data: { email: string, password: string, username?: string }) => {
    try {
      const currentDb = localDb.readAll();
      const users = currentDb.users || [];

      if (mode === 'signup') {
        const existingUser = users.find((u: any) => u.email === data.email);
        if (existingUser) return 'Email already registered.';

        const newUserUid = `demo-${Math.random().toString(36).substr(2, 9)}`;
        const newUser: UserProfile = {
          uid: newUserUid,
          email: data.email,
          name: data.username || 'Anonymous',
          role: role,
          password: data.password,
          createdAt: new Date().toISOString(),
        };
        
        const updatedUsers = [...users, newUser];
        await updateDbCollection('users', updatedUsers);
        setUser(newUser);
        localStorage.setItem('demo_user_id', newUserUid);
        setToast({ message: `Account created successfully! Welcome, ${newUser.name}.`, type: 'success' });
      } else {
        const userData = users.find((u: any) => u.email === data.email && u.password === data.password);
        if (userData) {
          if (userData.role !== role) {
            return `This account is registered as a ${userData.role}. Please login with the correct role.`;
          }
          setUser(userData);
          localStorage.setItem('demo_user_id', userData.uid);
          setToast({ message: `Welcome back, ${userData.name}!`, type: 'success' });
        } else {
          return 'Invalid email or password.';
        }
      }
      return null;
    } catch (error: any) {
      console.error('Auth error:', error);
      return error.message || 'An unexpected error occurred.';
    }
  };

  const handleLogout = async () => {
    setUser(null);
    setRoleSelection(null);
    localStorage.removeItem('demo_user_id');
  };

  const handleForgotPassword = async (email: string) => {
    try {
      const users = localDb.read('users');
      const user = users.find((u: any) => u.email === email);
      if (!user) {
        return 'No user found with this email address.';
      }
      // Mock sending email
      console.log(`Password reset link sent to ${email}`);
      return null;
    } catch (error: any) {
      console.error('Forgot password error:', error);
      return 'An error occurred.';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-emerald-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <Welcome 
        onSelectRole={setRoleSelection} 
        roleSelection={roleSelection} 
        onGoogleLogin={handleGoogleLogin} 
        onEmailAuth={handleEmailAuth}
        onForgotPassword={handleForgotPassword}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar 
        user={user} 
        onLogout={handleLogout} 
        cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
        onCartClick={() => setIsCartOpen(true)}
        notifications={notifications.filter(n => n.userId === user.uid)}
        onMarkRead={markNotificationAsRead}
        onMarkAllRead={markAllNotificationsAsRead}
      />

      <main className="flex-grow container mx-auto px-4 py-8">
        {status === 'success' && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="mb-8 bg-emerald-50 border-2 border-emerald-500/20 p-6 rounded-[2rem] shadow-xl shadow-emerald-900/5 flex items-center justify-between relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Sparkles className="h-24 w-24 text-emerald-600" />
            </div>
            <div className="flex items-center space-x-6 relative z-10">
              <div className="w-16 h-16 bg-emerald-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-2xl font-display font-bold text-emerald-950">Order Successful!</h3>
                <p className="text-emerald-700/80 font-medium">
                  {isCodSuccess 
                    ? "Your order has been placed. Please keep cash ready for delivery within 24 hours." 
                    : "Payment verified! Your farm-fresh produce will be delivered within 24 hours."}
                </p>
              </div>
            </div>
            <button 
              onClick={() => {
                setStatus(null);
                setIsCodSuccess(false);
                window.history.replaceState({}, document.title, "/");
              }} 
              className="p-2 hover:bg-emerald-100 rounded-full transition-colors relative z-10"
            >
              <X className="h-6 w-6 text-emerald-600" />
            </button>
          </motion.div>
        )}
        {status === 'canceled' && (
          <div className="mb-6 bg-red-100 border border-red-200 text-red-800 px-4 py-3 rounded-xl flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <XCircle className="h-5 w-5" />
              <span>Payment canceled. Your cart is still here.</span>
            </div>
            <button onClick={() => setStatus(null)} className="text-red-600 hover:text-red-800"><X className="h-4 w-4" /></button>
          </div>
        )}

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 50, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: 20, x: '-50%' }}
              className="fixed bottom-8 left-1/2 z-[100] bg-slate-900 text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center space-x-3 border border-white/10"
            >
              <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-white" />
              </div>
              <span className="font-bold">{toast.message}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {user.role === 'farmer' ? (
          <FarmerDashboard 
            user={user} 
            products={products}
            orders={orders}
            onUpdateProducts={(data) => updateDbCollection('products', data)}
            onUpdateOrders={(data) => updateDbCollection('orders', data)}
            onUpdateUser={handleUpdateUser}
            setToast={setToast} 
            createNotification={createNotification}
          />
        ) : (
          <CustomerDashboard 
            user={user} 
            cart={cart} 
            setCart={setCart} 
            setToast={setToast}
            products={products}
            orders={orders}
            onUpdateOrders={(data) => updateDbCollection('orders', data)}
            createNotification={createNotification}
          />
        )}
      </main>

      <CartDrawer 
        isOpen={isCartOpen} 
        onClose={() => setIsCartOpen(false)} 
        cart={cart} 
        setCart={setCart}
        user={user}
        farmers={users.filter(u => u.role === 'farmer')}
        setToast={setToast}
        orders={orders}
        updateDbCollection={updateDbCollection}
        createNotification={createNotification}
      />
    </div>
  );
}

// --- Components ---

function Welcome({ onSelectRole, roleSelection, onGoogleLogin, onEmailAuth, onForgotPassword }: { 
  onSelectRole: (role: 'farmer' | 'customer') => void, 
  roleSelection: 'farmer' | 'customer' | null,
  onGoogleLogin: (role: 'farmer' | 'customer') => Promise<string | null>,
  onEmailAuth: (role: 'farmer' | 'customer', mode: 'login' | 'signup', data: { email: string, password: string, username?: string }) => Promise<string | null>,
  onForgotPassword: (email: string) => Promise<string | null>
}) {
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    
    if (authMode === 'forgot') {
      setIsSubmitting(true);
      const errorMessage = await onForgotPassword(email);
      if (errorMessage) {
        setError(errorMessage);
      } else {
        setSuccess('Password reset email sent! Please check your inbox.');
      }
      setIsSubmitting(false);
      return;
    }

    if (roleSelection) {
      setIsSubmitting(true);
      const errorMessage = await onEmailAuth(roleSelection, authMode as 'login' | 'signup', { email, password, username });
      if (errorMessage) {
        setError(errorMessage);
      }
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-emerald-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute -top-[20%] -left-[10%] w-[60%] h-[60%] bg-emerald-600/20 blur-[120px] rounded-full" />
      <div className="absolute -bottom-[20%] -right-[10%] w-[60%] h-[60%] bg-amber-600/10 blur-[120px] rounded-full" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2.5rem] p-8 sm:p-12 relative z-10"
      >
        <div className="text-center mb-12">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-widest mb-6">
            <Sparkles className="h-3 w-3" />
            <span>Direct from the Field</span>
          </div>
          <h1 className="text-4xl sm:text-6xl font-display font-bold text-white mb-6">
            Welcome to <span className="text-emerald-500">FarmFresh</span>
          </h1>
          <p className="text-emerald-100/60 text-lg max-w-xl mx-auto">
            Connecting local farmers with conscious customers. Choose your path to get started.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <button 
            onClick={() => onSelectRole('farmer')}
            className={cn(
              "group relative p-8 rounded-3xl border transition-all duration-300 text-left",
              roleSelection === 'farmer' 
                ? "bg-emerald-600 border-emerald-500 text-white shadow-2xl shadow-emerald-900/50" 
                : "bg-white/5 border-white/10 text-emerald-100 hover:bg-white/10"
            )}
          >
            <div className={cn(
              "w-14 h-14 rounded-2xl flex items-center justify-center mb-6 transition-colors",
              roleSelection === 'farmer' ? "bg-white/20" : "bg-emerald-500/20 text-emerald-400"
            )}>
              <Store className="h-7 w-7" />
            </div>
            <h3 className="text-2xl font-bold mb-2">I am a Farmer</h3>
            <p className="text-sm opacity-60">List your products, set your prices, and reach local customers directly.</p>
            <div className="mt-6 flex items-center text-sm font-bold">
              <span>Get Started</span>
              <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          <button 
            onClick={() => onSelectRole('customer')}
            className={cn(
              "group relative p-8 rounded-3xl border transition-all duration-300 text-left",
              roleSelection === 'customer' 
                ? "bg-emerald-600 border-emerald-500 text-white shadow-2xl shadow-emerald-900/50" 
                : "bg-white/5 border-white/10 text-emerald-100 hover:bg-white/10"
            )}
          >
            <div className={cn(
              "w-14 h-14 rounded-2xl flex items-center justify-center mb-6 transition-colors",
              roleSelection === 'customer' ? "bg-white/20" : "bg-emerald-500/20 text-emerald-400"
            )}>
              <ShoppingBasket className="h-7 w-7" />
            </div>
            <h3 className="text-2xl font-bold mb-2">I am a Customer</h3>
            <p className="text-sm opacity-60">Browse fresh seasonal produce, support local farms, and eat healthy.</p>
            <div className="mt-6 flex items-center text-sm font-bold">
              <span>Start Shopping</span>
              <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>
        </div>

        <AnimatePresence>
          {roleSelection && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-12 pt-12 border-t border-white/10"
            >
              <div className="max-w-md mx-auto">
                <div className="flex bg-white/5 p-1 rounded-2xl mb-8">
                  <button 
                    onClick={() => { setAuthMode('login'); setError(null); setSuccess(null); }}
                    className={cn(
                      "flex-1 py-2 rounded-xl text-sm font-bold transition-all",
                      authMode === 'login' ? "bg-white text-emerald-950" : "text-emerald-100/60 hover:text-emerald-100"
                    )}
                  >
                    Login
                  </button>
                  <button 
                    onClick={() => { setAuthMode('signup'); setError(null); setSuccess(null); }}
                    className={cn(
                      "flex-1 py-2 rounded-xl text-sm font-bold transition-all",
                      authMode === 'signup' ? "bg-white text-emerald-950" : "text-emerald-100/60 hover:text-emerald-100"
                    )}
                  >
                    Sign Up
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 mb-8">
                  {error && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-sm font-medium flex items-center space-x-3"
                    >
                      <XCircle className="h-5 w-5 shrink-0" />
                      <span>{error}</span>
                    </motion.div>
                  )}
                  {success && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-emerald-400 text-sm font-medium flex items-center space-x-3"
                    >
                      <Sparkles className="h-5 w-5 shrink-0" />
                      <span>{success}</span>
                    </motion.div>
                  )}
                  {authMode === 'signup' && (
                    <div className="relative">
                      <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-emerald-100/40" />
                      <input 
                        type="text" 
                        placeholder="Username"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-emerald-100/20 focus:outline-none focus:border-emerald-500 transition-colors"
                      />
                    </div>
                  )}
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-emerald-100/40" />
                    <input 
                      type="email" 
                      placeholder="Email Address"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-emerald-100/20 focus:outline-none focus:border-emerald-500 transition-colors"
                    />
                  </div>
                  {authMode !== 'forgot' && (
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-emerald-100/40" />
                      <input 
                        type="password" 
                        placeholder="Password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-emerald-100/20 focus:outline-none focus:border-emerald-500 transition-colors"
                      />
                    </div>
                  )}
                  
                  {authMode === 'login' && (
                    <div className="flex justify-end">
                      <button 
                        type="button"
                        onClick={() => { setAuthMode('forgot'); setError(null); setSuccess(null); }}
                        className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors font-medium"
                      >
                        Forgot Password?
                      </button>
                    </div>
                  )}

                  {authMode === 'forgot' && (
                    <div className="flex justify-end">
                      <button 
                        type="button"
                        onClick={() => { setAuthMode('login'); setError(null); setSuccess(null); }}
                        className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors font-medium"
                      >
                        Back to Login
                      </button>
                    </div>
                  )}

                  <button 
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl font-bold transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center"
                  >
                    {isSubmitting ? (
                      <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      authMode === 'login' ? 'Login' : authMode === 'signup' ? 'Create Account' : 'Reset Password'
                    )}
                  </button>
                </form>

                <div className="relative mb-8">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-white/10"></div>
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-emerald-950 px-4 text-emerald-100/40 font-bold tracking-widest">Or continue with</span>
                  </div>
                </div>

                <button 
                  onClick={async () => {
                    if (roleSelection) {
                      setError(null);
                      setIsSubmitting(true);
                      const errorMessage = await onGoogleLogin(roleSelection);
                      if (errorMessage) {
                        setError(errorMessage);
                      }
                      setIsSubmitting(false);
                    }
                  }}
                  disabled={isSubmitting}
                  className="w-full py-4 bg-white text-emerald-950 rounded-2xl font-bold hover:bg-emerald-50 transition-all flex items-center justify-center space-x-3 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <div className="w-6 h-6 border-2 border-emerald-950/30 border-t-emerald-950 rounded-full animate-spin" />
                  ) : (
                    <>
                      <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
                      <span>Google Account</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

function Navbar({ user, onLogout, cartCount, onCartClick, notifications, onMarkRead, onMarkAllRead }: { 
  user: UserProfile, 
  onLogout: () => void, 
  cartCount: number,
  onCartClick: () => void,
  notifications: Notification[],
  onMarkRead: (id: string) => void,
  onMarkAllRead: () => void
}) {
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="container mx-auto px-4 h-20 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white">
            <Store className="h-6 w-6" />
          </div>
          <span className="text-2xl font-display font-bold text-slate-900 tracking-tight">FarmFresh</span>
        </div>

        <div className="flex items-center space-x-6">
          <div className="relative">
            <button 
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="relative p-2 text-slate-600 hover:text-emerald-600 transition-colors"
            >
              <Clock className="h-6 w-6" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white">
                  {unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {isNotifOpen && (
                <>
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setIsNotifOpen(false)}
                    className="fixed inset-0 z-40"
                  />
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-2 w-80 bg-white rounded-3xl shadow-2xl border border-slate-100 z-50 overflow-hidden"
                  >
                    <div className="p-4 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
                      <h4 className="font-bold text-slate-900">Notifications</h4>
                      {unreadCount > 0 && (
                        <button 
                          onClick={onMarkAllRead}
                          className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest hover:text-emerald-700"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      {notifications.length > 0 ? (
                        notifications.map(notif => (
                          <div 
                            key={notif.id}
                            onClick={() => {
                              onMarkRead(notif.id);
                              // Maybe navigate to order?
                            }}
                            className={cn(
                              "p-4 border-b border-slate-50 cursor-pointer transition-colors hover:bg-slate-50",
                              !notif.read && "bg-emerald-50/30"
                            )}
                          >
                            <div className="flex items-start space-x-3">
                              <div className={cn(
                                "w-8 h-8 rounded-xl flex items-center justify-center shrink-0",
                                notif.type === 'order_placed' ? "bg-emerald-100 text-emerald-600" :
                                notif.type === 'status_update' ? "bg-blue-100 text-blue-600" :
                                "bg-slate-100 text-slate-600"
                              )}>
                                {notif.type === 'order_placed' ? <Package className="h-4 w-4" /> :
                                 notif.type === 'status_update' ? <Truck className="h-4 w-4" /> :
                                 <Clock className="h-4 w-4" />}
                              </div>
                              <div className="flex-grow min-w-0">
                                <p className="text-sm font-bold text-slate-900 truncate">{notif.title}</p>
                                <p className="text-xs text-slate-500 line-clamp-2">{notif.message}</p>
                                <p className="text-[10px] text-slate-400 mt-1">{new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                              </div>
                              {!notif.read && (
                                <div className="w-2 h-2 bg-emerald-500 rounded-full mt-1.5 shrink-0" />
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="p-8 text-center">
                          <Clock className="h-8 w-8 text-slate-200 mx-auto mb-2" />
                          <p className="text-sm text-slate-400 font-medium">No notifications yet</p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {user.role === 'customer' && (
            <button 
              onClick={onCartClick}
              className="relative p-2 text-slate-600 hover:text-emerald-600 transition-colors"
            >
              <ShoppingCart className="h-6 w-6" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-emerald-600 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white">
                  {cartCount}
                </span>
              )}
            </button>
          )}

          <div className="flex items-center space-x-4 pl-6 border-l border-slate-200">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold text-slate-900">{user.name}</p>
              <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">{user.role}</p>
            </div>
            <button 
              onClick={onLogout}
              className="p-2 text-slate-400 hover:text-red-600 transition-colors"
              title="Logout"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

function FarmerDashboard({ user, products, orders, onUpdateProducts, onUpdateOrders, onUpdateUser, setToast, createNotification }: { 
  user: UserProfile,
  products: Product[],
  orders: Order[],
  onUpdateProducts: (products: Product[]) => Promise<void>,
  onUpdateOrders: (orders: Order[]) => Promise<void>,
  onUpdateUser: (user: UserProfile) => Promise<void>,
  setToast: (toast: { message: string, type: 'success' | 'error' } | null) => void,
  createNotification: (userId: string, title: string, message: string, type: Notification['type'], orderId?: string) => Promise<void>
}) {
  const [activeTab, setActiveTab] = useState<'overview' | 'listings' | 'orders' | 'payouts' | 'settings'>('overview');
  const [isAdding, setIsAdding] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [newProduct, setNewProduct] = useState({ name: '', pricePerKg: '', category: '', imageUrl: '' });
  const [uploading, setUploading] = useState(false);

  const [bankDetails, setBankDetails] = useState(user.bankDetails || {
    upiId: '',
    accountHolder: '',
    accountNumber: '',
    ifscCode: '',
    bankName: ''
  });
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      await onUpdateUser({ ...user, bankDetails });
      setToast({ message: 'Payment settings updated successfully!', type: 'success' });
    } catch (err) {
      setToast({ message: 'Failed to update settings', type: 'error' });
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const reader = new FileReader();
    reader.onloadend = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.7);
        setNewProduct(prev => ({ ...prev, imageUrl: compressedDataUrl }));
        setUploading(false);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const farmerProducts = useMemo(() => products.filter(p => p.farmerId === user.uid), [products, user.uid]);
  const farmerOrders = useMemo(() => orders.filter(order => 
    order.items.some(item => item.farmerId === user.uid)
  ).sort((a, b) => {
    const dateA = new Date(a.createdAt).getTime();
    const dateB = new Date(b.createdAt).getTime();
    return dateB - dateA;
  }), [orders, user.uid]);

  const payouts = useMemo(() => {
    const list: Payout[] = [];
    farmerOrders.forEach(order => {
      if (order.status === 'paid' || order.status === 'delivered' || order.status === 'packed' || order.status === 'shipped') {
        const farmerItems = order.items.filter(i => i.farmerId === user.uid);
        if (farmerItems.length > 0) {
          const amount = farmerItems.reduce((sum, i) => sum + (i.pricePerKg * i.quantity), 0) * 0.9;
          list.push({
            id: `payout-${order.id}`,
            farmerId: user.uid,
            amount: amount,
            status: order.status === 'delivered' ? 'completed' : 'pending',
            transactionId: (order as any).transactionId || `TXN-SIM-${order.id.slice(-4)}`,
            createdAt: order.createdAt
          });
        }
      }
    });
    return list;
  }, [farmerOrders, user.uid]);

  const stats = useMemo(() => {
    let totalSales = 0;
    let pendingPayout = 0;
    
    farmerOrders.forEach(order => {
      if (order.status === 'cancelled') return;
      
      const farmerItems = order.items.filter(item => item.farmerId === user.uid);
      const orderTotalForFarmer = farmerItems.reduce((sum, i) => sum + (i.pricePerKg * i.quantity), 0);
      
      if (order.status === 'paid' || order.status === 'delivered' || order.status === 'shipped' || order.status === 'packed') {
        totalSales += orderTotalForFarmer;
      }
      
      if (order.status !== 'delivered') {
        pendingPayout += orderTotalForFarmer * 0.9; // 90% to farmer
      }
    });

    return { totalSales, pendingPayout };
  }, [farmerOrders, user.uid]);

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.pricePerKg || !newProduct.imageUrl) return;

    const product = {
      id: `prod-${Math.random().toString(36).substr(2, 9)}`,
      ...newProduct,
      pricePerKg: parseFloat(newProduct.pricePerKg),
      farmerId: user.uid,
      farmerName: user.name,
      createdAt: new Date().toISOString(),
    };

    const updatedProducts = [...products, product as Product];
    await onUpdateProducts(updatedProducts);

    setToast({ message: `Successfully listed ${newProduct.name}!`, type: 'success' });
    setNewProduct({ name: '', pricePerKg: '', category: '', imageUrl: '' });
    setIsAdding(false);
  };

  const handleDelete = async (id: string) => {
    try {
      const updatedProducts = products.filter(p => p.id !== id);
      await onUpdateProducts(updatedProducts);
      setToast({ message: 'Product removed from marketplace', type: 'success' });
    } catch (err) {
      setToast({ message: 'Failed to delete product', type: 'error' });
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: Order['status']) => {
    try {
      const updatedOrders = orders.map(o => {
        if (o.id === orderId) {
          const update: any = { ...o, status: newStatus };
          if (newStatus === 'delivered') {
            update.deliveryDate = new Date().toISOString();
          }
          return update;
        }
        return o;
      });
      await onUpdateOrders(updatedOrders as Order[]);
      
      // Notify customer
      const order = orders.find(o => o.id === orderId);
      if (order) {
        await createNotification(
          order.customerId,
          `Order Status: ${newStatus.toUpperCase()}`,
          `Your order #${orderId.slice(-4)} is now ${newStatus}.`,
          'status_update',
          orderId
        );
      }

      setToast({ message: `Order status updated to ${newStatus}`, type: 'success' });
    } catch (err) {
      console.error("Error updating order status:", err);
      setToast({ message: 'Failed to update order status', type: 'error' });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-display font-bold text-slate-900">Farmer Dashboard</h2>
          <p className="text-slate-500">Manage your seasonal produce and track your sales.</p>
        </div>
        <div className="flex items-center space-x-3">
          <button 
            onClick={() => setIsAdding(true)}
            className="px-6 py-3 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all flex items-center space-x-2 shadow-lg shadow-emerald-900/20"
          >
            <Plus className="h-5 w-5" />
            <span>List New Product</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 overflow-x-auto no-scrollbar">
        {[
          { id: 'overview', label: 'Overview', icon: TrendingUp },
          { id: 'listings', label: 'My Listings', icon: Store },
          { id: 'orders', label: 'Orders', icon: Package },
          { id: 'payouts', label: 'Payouts', icon: Wallet },
          { id: 'settings', label: 'Payment Settings', icon: CreditCard },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex items-center space-x-2 px-6 py-3 rounded-xl text-sm font-bold transition-all whitespace-nowrap",
              activeTab === tab.id 
                ? "bg-slate-900 text-white shadow-lg" 
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
            )}
          >
            <tab.icon className="h-4 w-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
                  <TrendingUp className="h-6 w-6" />
                </div>
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Total Sales</span>
              </div>
              <p className="text-3xl font-display font-bold text-slate-900">₹{stats.totalSales.toFixed(2)}</p>
              <p className="text-xs text-slate-400 mt-2">Live from your orders</p>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
                  <Wallet className="h-6 w-6" />
                </div>
                <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">Pending Payout</span>
              </div>
              <p className="text-3xl font-display font-bold text-slate-900">₹{stats.pendingPayout.toFixed(2)}</p>
              <p className="text-xs text-slate-400 mt-2">90% of sales (10% platform fee)</p>
            </div>
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
                  <Package className="h-6 w-6" />
                </div>
                <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">Active Listings</span>
              </div>
              <p className="text-3xl font-display font-bold text-slate-900">{products.length}</p>
              <p className="text-xs text-slate-400 mt-2">Live from Firestore</p>
            </div>
          </div>

          {!user.bankDetails?.upiId && (
            <div className="bg-amber-50 border border-amber-200 p-6 rounded-[2rem] flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center">
                  <AlertTriangle className="h-6 w-6 text-amber-600" />
                </div>
                <div>
                  <h4 className="font-bold text-amber-900">Missing Payment Details</h4>
                  <p className="text-sm text-amber-700">Customers won't be able to pay you directly until you set up your bank details.</p>
                </div>
              </div>
              <button 
                onClick={() => setActiveTab('settings')}
                className="px-6 py-2 bg-amber-600 text-white rounded-xl font-bold hover:bg-amber-700 transition-all text-sm"
              >
                Set Up Now
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'listings' && (
        <div className="bg-white rounded-[2rem] border border-slate-200 overflow-hidden shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="p-8 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-xl font-bold text-slate-900">Your Product Listings</h3>
            <div className="flex items-center space-x-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
              <span className="w-2 h-2 bg-emerald-500 rounded-full" />
              <span>Live on Marketplace</span>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Product</th>
                  <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Category</th>
                  <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Price / KG</th>
                  <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map(product => (
                  <tr key={product.id} className="group hover:bg-slate-50/50 transition-colors">
                    <td className="px-8 py-4">
                      <div className="flex items-center space-x-4">
                        <img src={product.imageUrl} alt={product.name} className="w-12 h-12 rounded-xl object-cover border border-slate-200" />
                        <span className="font-bold text-slate-900">{product.name}</span>
                      </div>
                    </td>
                    <td className="px-8 py-4">
                      <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-bold">{product.category}</span>
                    </td>
                    <td className="px-8 py-4 font-bold text-emerald-600">₹{product.pricePerKg}</td>
                    <td className="px-8 py-4">
                      <button 
                        onClick={() => handleDelete(product.id)}
                        className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {products.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-8 py-20 text-center text-slate-400 italic">
                      No products listed yet. Click "List New Product" to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center space-x-3">
            <Package className="h-6 w-6 text-emerald-600" />
            <h3 className="text-2xl font-display font-bold text-slate-900">Incoming Orders</h3>
          </div>

          {orders.length > 0 ? (
            <div className="bg-white rounded-[2rem] border border-slate-200 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50/50">
                      <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Order ID</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Delivery Date</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Items</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.map(order => (
                      <tr key={order.id} className="group hover:bg-slate-50/50 transition-colors">
                        <td className="px-8 py-4">
                          <span className="font-mono text-xs text-slate-500">#{order.id.slice(-8).toUpperCase()}</span>
                        </td>
                        <td className="px-8 py-4">
                          <div className="flex items-center text-emerald-600 text-sm font-medium">
                            <Truck className="h-4 w-4 mr-2 opacity-60" />
                            {order.deliveryDate ? new Date(order.deliveryDate).toLocaleDateString() : 'TBD'}
                          </div>
                        </td>
                        <td className="px-8 py-4">
                          <div className="text-xs text-slate-600">
                            {order.items.filter(i => i.farmerId === user.uid).map(i => `${i.name} (${i.quantity}kg)`).join(', ')}
                          </div>
                        </td>
                        <td className="px-8 py-4">
                          <div className="flex flex-col space-y-2">
                            <select 
                              value={order.status}
                              onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value as Order['status'])}
                              className={cn(
                                "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border-none focus:ring-2 focus:ring-emerald-500 cursor-pointer",
                                order.status === 'delivered' ? "bg-emerald-100 text-emerald-600" :
                                order.status === 'shipped' ? "bg-blue-100 text-blue-600" :
                                order.status === 'packed' ? "bg-indigo-100 text-indigo-600" :
                                order.status === 'paid' ? "bg-sky-100 text-sky-600" :
                                order.status === 'cancelled' ? "bg-red-100 text-red-600" :
                                "bg-amber-100 text-amber-600"
                              )}
                            >
                              <option value="pending">Pending</option>
                              <option value="paid">Paid</option>
                              <option value="packed">Packed</option>
                              <option value="shipped">Shipped</option>
                              <option value="delivered">Delivered</option>
                              <option value="cancelled" disabled={order.status === 'shipped' || order.status === 'delivered'}>Cancelled</option>
                            </select>
                          </div>
                        </td>
                        <td className="px-8 py-4 text-right">
                          <button 
                            onClick={() => setSelectedOrder(order)}
                            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 transition-colors uppercase tracking-widest"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="text-center py-20 bg-white rounded-[2rem] border border-dashed border-slate-200">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Package className="h-6 w-6 text-slate-300" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 mb-1">No incoming orders</h4>
              <p className="text-slate-400 text-sm">New orders will appear here once customers purchase your products.</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'payouts' && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center space-x-3">
            <Wallet className="h-6 w-6 text-emerald-600" />
            <h3 className="text-2xl font-display font-bold text-slate-900">Payout History</h3>
          </div>

          {payouts.length > 0 ? (
            <div className="bg-white rounded-[2rem] border border-slate-200 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50/50">
                      <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Transaction ID</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Date</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Amount</th>
                      <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payouts.map(payout => (
                      <tr key={payout.id} className="group hover:bg-slate-50/50 transition-colors">
                        <td className="px-8 py-4">
                          <span className="font-mono text-xs text-slate-500">{payout.transactionId}</span>
                        </td>
                        <td className="px-8 py-4 text-sm text-slate-600">
                          {payout.createdAt ? new Date(payout.createdAt).toLocaleDateString() : 'Processing...'}
                        </td>
                        <td className="px-8 py-4 font-bold text-emerald-600">
                          +₹{payout.amount.toFixed(2)}
                        </td>
                        <td className="px-8 py-4">
                          <span className={cn(
                            "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest",
                            payout.status === 'completed' ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600"
                          )}>
                            {payout.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="text-center py-20 bg-white rounded-[2rem] border border-dashed border-slate-200">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Wallet className="h-6 w-6 text-slate-300" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 mb-1">No payouts yet</h4>
              <p className="text-slate-400 text-sm">Your payout history will appear here once you start receiving payments.</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="max-w-2xl animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-8 border-b border-slate-100 bg-slate-50/50">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
                  <CreditCard className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">Payment Gateway Settings</h3>
                  <p className="text-sm text-slate-500">Configure how customers pay you directly.</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveSettings} className="p-8 space-y-8">
              <div className="space-y-6">
                <div className="flex items-center space-x-2 text-emerald-600">
                  <Smartphone className="h-5 w-5" />
                  <h4 className="font-bold uppercase tracking-widest text-xs">UPI Details</h4>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700 ml-1">UPI ID (VPA)</label>
                  <input 
                    type="text" 
                    placeholder="e.g. farmer@upi"
                    value={bankDetails.upiId}
                    onChange={e => setBankDetails({...bankDetails, upiId: e.target.value})}
                    className="w-full px-6 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all"
                  />
                  <p className="text-[10px] text-slate-400 ml-1">This will be shown to customers for direct UPI payments.</p>
                </div>
              </div>

              <div className="space-y-6 pt-4 border-t border-slate-100">
                <div className="flex items-center space-x-2 text-emerald-600">
                  <Building2 className="h-5 w-5" />
                  <h4 className="font-bold uppercase tracking-widest text-xs">Bank Account Details</h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700 ml-1">Account Holder Name</label>
                    <input 
                      type="text" 
                      placeholder="As per bank records"
                      value={bankDetails.accountHolder}
                      onChange={e => setBankDetails({...bankDetails, accountHolder: e.target.value})}
                      className="w-full px-6 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700 ml-1">Bank Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g. HDFC Bank"
                      value={bankDetails.bankName}
                      onChange={e => setBankDetails({...bankDetails, bankName: e.target.value})}
                      className="w-full px-6 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700 ml-1">Account Number</label>
                    <input 
                      type="text" 
                      placeholder="0000 0000 0000"
                      value={bankDetails.accountNumber}
                      onChange={e => setBankDetails({...bankDetails, accountNumber: e.target.value})}
                      className="w-full px-6 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700 ml-1">IFSC Code</label>
                    <input 
                      type="text" 
                      placeholder="HDFC0001234"
                      value={bankDetails.ifscCode}
                      onChange={e => setBankDetails({...bankDetails, ifscCode: e.target.value})}
                      className="w-full px-6 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all"
                    />
                  </div>
                </div>
              </div>

              <button 
                type="submit"
                disabled={isSavingSettings}
                className="w-full py-5 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20 flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isSavingSettings ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                ) : (
                  <>
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Save Payment Settings</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      <AnimatePresence>
        {selectedOrder && (
          <OrderDetails 
            order={selectedOrder} 
            onClose={() => setSelectedOrder(null)} 
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAdding(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl p-8 sm:p-10"
            >
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-display font-bold text-slate-900">Add New Product</h3>
                <button onClick={() => setIsAdding(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="h-6 w-6 text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleAddProduct} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700 ml-1">Product Name</label>
                  <input 
                    type="text" 
                    required
                    value={newProduct.name}
                    onChange={e => setNewProduct({...newProduct, name: e.target.value})}
                    placeholder="e.g. Organic Heirloom Tomatoes"
                    className="w-full px-6 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700 ml-1">Price per KG (₹)</label>
                    <input 
                      type="number" 
                      step="0.01"
                      required
                      value={newProduct.pricePerKg}
                      onChange={e => setNewProduct({...newProduct, pricePerKg: e.target.value})}
                      placeholder="4.50"
                      className="w-full px-6 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700 ml-1">Category</label>
                    <select 
                      required
                      value={newProduct.category}
                      onChange={e => setNewProduct({...newProduct, category: e.target.value})}
                      className="w-full px-6 py-4 rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all appearance-none"
                    >
                      <option value="">Select...</option>
                      <option value="Vegetables">Vegetables</option>
                      <option value="Fruits">Fruits</option>
                      <option value="Dairy">Dairy</option>
                      <option value="Grains">Grains</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700 ml-1">Product Image</label>
                  <div className="flex items-center space-x-4">
                    <div className="relative w-24 h-24 rounded-2xl bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center">
                      {newProduct.imageUrl ? (
                        <img src={newProduct.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <Plus className="h-6 w-6 text-slate-300" />
                      )}
                      {uploading && (
                        <div className="absolute inset-0 bg-white/60 backdrop-blur-sm flex items-center justify-center">
                          <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-emerald-600"></div>
                        </div>
                      )}
                    </div>
                    <div className="flex-grow">
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                        id="image-upload"
                      />
                      <label 
                        htmlFor="image-upload"
                        className="inline-flex items-center px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-200 cursor-pointer transition-colors"
                      >
                        Choose Photo
                      </label>
                      <p className="text-[10px] text-slate-400 mt-2">Upload a clear photo of your produce. Max 1MB recommended.</p>
                    </div>
                  </div>
                </div>
                <button 
                  type="submit"
                  disabled={uploading}
                  className="w-full py-5 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-900/20 mt-4 disabled:opacity-50"
                >
                  List Product
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function OrderDetails({ order, onClose, onCancel }: { order: Order, onClose: () => void, onCancel?: (order: Order) => void }) {
  const orderDate = new Date(order.createdAt);
  const deliveryDate = order.deliveryDate ? new Date(order.deliveryDate) : null;

  const canCancel = order.status !== 'shipped' && order.status !== 'delivered' && order.status !== 'cancelled' && (new Date().getTime() - orderDate.getTime()) / (1000 * 60 * 60) <= 24;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center sm:p-8"
    >
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div 
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative w-full h-full sm:h-auto sm:max-w-4xl bg-white sm:rounded-[3rem] shadow-2xl overflow-hidden flex flex-col sm:max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-6 sm:p-8 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex items-center space-x-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-emerald-50 rounded-2xl flex items-center justify-center">
              <Package className="h-5 w-5 sm:h-6 sm:w-6 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-xl sm:text-2xl font-display font-bold text-slate-900 leading-tight">Order Details</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">#{order.id.toUpperCase()}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X className="h-6 w-6 text-slate-400" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-grow overflow-y-auto p-6 sm:p-8 space-y-8 sm:space-y-10">
          {/* Status & Dates */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-slate-50 rounded-3xl space-y-2">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</p>
              <span className={cn(
                "inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest",
                order.status === 'delivered' ? "bg-emerald-100 text-emerald-600" :
                order.status === 'shipped' ? "bg-blue-100 text-blue-600" :
                order.status === 'packed' ? "bg-indigo-100 text-indigo-600" :
                order.status === 'paid' ? "bg-sky-100 text-sky-600" :
                order.status === 'cancelled' ? "bg-red-100 text-red-600" :
                "bg-amber-100 text-amber-600"
              )}>
                {order.status}
              </span>
            </div>
            <div className="p-6 bg-slate-50 rounded-3xl space-y-2">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Order Date</p>
              <div className="flex items-center text-slate-900 font-bold">
                <Calendar className="h-4 w-4 mr-2 text-emerald-600" />
                {orderDate.toLocaleDateString()}
              </div>
            </div>
            <div className="p-6 bg-slate-50 rounded-3xl space-y-2">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Estimated Delivery</p>
              <div className="flex items-center text-slate-900 font-bold">
                <Truck className="h-4 w-4 mr-2 text-emerald-600" />
                {deliveryDate ? deliveryDate.toLocaleDateString() : 'TBD'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {/* Delivery Details */}
            <div className="space-y-6">
              <div className="flex items-center space-x-2">
                <MapPin className="h-5 w-5 text-emerald-600" />
                <h4 className="text-lg font-bold text-slate-900">Delivery Information</h4>
              </div>
              {order.deliveryDetails ? (
                <div className="space-y-4 p-4 sm:p-6 border border-slate-100 rounded-3xl">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Customer</p>
                    <p className="font-bold text-slate-900">{order.deliveryDetails.fullName}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Phone</p>
                    <p className="font-bold text-slate-900">+91 {order.deliveryDetails.phone}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Address</p>
                    <p className="text-slate-600 leading-relaxed">
                      {order.deliveryDetails.address}<br />
                      {order.deliveryDetails.landmark && <span className="text-xs text-slate-400 italic">Landmark: {order.deliveryDetails.landmark}</span>}
                    </p>
                    <p className="font-bold text-slate-900 mt-1">Pincode: {order.deliveryDetails.pincode}</p>
                  </div>
                </div>
              ) : (
                <div className="p-6 bg-slate-50 rounded-3xl text-slate-400 text-sm italic">
                  No delivery details available for this order.
                </div>
              )}
            </div>

            {/* Payment Summary */}
            <div className="space-y-6">
              <div className="flex items-center space-x-2">
                <CreditCard className="h-5 w-5 text-emerald-600" />
                <h4 className="text-lg font-bold text-slate-900">Payment Summary</h4>
              </div>
              <div className="space-y-4 p-4 sm:p-6 border border-slate-100 rounded-3xl">
                <div className="flex justify-between items-center">
                  <p className="text-slate-500">Payment Method</p>
                  <span className="font-bold text-slate-900 uppercase tracking-widest text-xs">{order.paymentMethod}</span>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-slate-500">Subtotal</p>
                  <p className="font-bold text-slate-900">₹{order.totalAmount.toFixed(2)}</p>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-slate-500">Delivery Fee</p>
                  <p className="font-bold text-emerald-600 uppercase text-[10px]">FREE</p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                  <p className="text-lg font-bold text-slate-900">Total Amount</p>
                  <p className="text-2xl font-display font-bold text-emerald-600">₹{order.totalAmount.toFixed(2)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Items */}
          <div className="space-y-6">
            <div className="flex items-center space-x-2">
              <ShoppingBasket className="h-5 w-5 text-emerald-600" />
              <h4 className="text-lg font-bold text-slate-900">Items Ordered</h4>
            </div>
            <div className="space-y-4">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex items-center space-x-3 sm:space-x-4 p-3 sm:p-4 hover:bg-slate-50 rounded-2xl transition-colors border border-transparent hover:border-slate-100">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl bg-slate-100 overflow-hidden flex-shrink-0">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package className="h-6 w-6 text-slate-300" />
                      </div>
                    )}
                  </div>
                  <div className="flex-grow">
                    <h5 className="font-bold text-slate-900">{item.name}</h5>
                    <p className="text-xs text-slate-400">by {item.farmerName}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-slate-900">₹{(item.pricePerKg * item.quantity).toFixed(2)}</p>
                    <p className="text-xs text-slate-400">{item.quantity}kg × ₹{item.pricePerKg}/kg</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 sm:p-8 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row justify-end gap-4">
          {canCancel && onCancel && (
            <button 
              onClick={() => {
                onCancel(order);
                onClose();
              }}
              className="px-8 py-4 bg-red-50 text-red-600 rounded-2xl font-bold hover:bg-red-100 transition-all border border-red-100"
            >
              Cancel Order
            </button>
          )}
          <button 
            onClick={onClose}
            className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all"
          >
            Close Details
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function CustomerDashboard({ user, cart, setCart, setToast, products, orders, onUpdateOrders, createNotification }: { 
  user: UserProfile, 
  cart: CartItem[], 
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>,
  setToast: (toast: { message: string, type: 'success' | 'error' } | null) => void,
  products: Product[],
  orders: Order[],
  onUpdateOrders: (orders: Order[]) => Promise<void>,
  createNotification: (userId: string, title: string, message: string, type: Notification['type'], orderId?: string) => Promise<void>
}) {
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);

  const filteredProducts = useMemo(() => {
    return products.filter(p => 
      p.name.toLowerCase().includes(search.toLowerCase()) || 
      p.category.toLowerCase().includes(search.toLowerCase()) ||
      p.farmerName.toLowerCase().includes(search.toLowerCase())
    );
  }, [products, search]);

  const handleCancelOrder = async (order: Order) => {
    const now = new Date();
    const orderDate = new Date(order.createdAt);
    const diffInHours = (now.getTime() - orderDate.getTime()) / (1000 * 60 * 60);

    if (diffInHours > 24) {
      setToast({ message: "Orders can only be cancelled within 24 hours of placement.", type: 'error' });
      return;
    }

    if (order.status === 'shipped' || order.status === 'delivered') {
      setToast({ message: "Orders cannot be cancelled after they have been shipped.", type: 'error' });
      return;
    }

    try {
      const updatedOrders = orders.map(o => o.id === order.id ? { ...o, status: 'cancelled' } : o);
      await onUpdateOrders(updatedOrders as Order[]);

      // Notify farmers about cancellation
      const farmerIds = new Set(order.items.map(item => item.farmerId));
      for (const farmerId of farmerIds) {
        await createNotification(
          farmerId,
          'Order Cancelled',
          `Order #${order.id.slice(-4)} has been cancelled by the customer.`,
          'status_update',
          order.id
        );
      }
      
      setToast({ message: 'Order cancelled successfully', type: 'success' });
      setOrderToCancel(null);
    } catch (err) {
      console.error("Error cancelling order:", err);
      setToast({ message: 'Failed to cancel order', type: 'error' });
    }
  };

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    setToast({ message: `Added ${product.name} to basket!`, type: 'success' });
  };

  return (
    <div className="space-y-12">
      {/* Hero / Search */}
      <div className="relative rounded-[3rem] bg-emerald-900 overflow-hidden p-8 sm:p-16 text-center">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1500651230702-0e2d8a49d4ad?q=80&w=2070')] bg-cover bg-center opacity-20" />
        <div className="relative z-10 max-w-2xl mx-auto">
          <h2 className="text-3xl sm:text-5xl font-display font-bold text-white mb-6">Fresh from the farm to your table.</h2>
          <div className="relative">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-6 w-6 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search for tomatoes, organic honey, or local farms..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-16 pr-6 py-6 rounded-3xl bg-white shadow-2xl text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 transition-all text-lg"
            />
          </div>
        </div>
      </div>

      {/* Product Grid */}
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <h3 className="text-2xl font-display font-bold text-slate-900">Seasonal Harvest</h3>
          <div className="flex items-center space-x-4">
            {['All', 'Vegetables', 'Fruits', 'Dairy'].map(cat => (
              <button 
                key={cat}
                onClick={() => setSearch(cat === 'All' ? '' : cat)}
                className={cn(
                  "px-4 py-2 rounded-full text-sm font-bold transition-all",
                  (search === cat || (cat === 'All' && search === '')) 
                    ? "bg-emerald-600 text-white" 
                    : "bg-white text-slate-500 hover:bg-slate-100 border border-slate-200"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {filteredProducts.map(product => (
            <motion.div 
              key={product.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="group bg-white rounded-3xl border border-slate-200 overflow-hidden hover:shadow-2xl hover:shadow-emerald-900/5 transition-all"
            >
              <div className="relative aspect-[4/5] overflow-hidden">
                <img 
                  src={product.imageUrl} 
                  alt={product.name} 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-4 left-4">
                  <span className="px-3 py-1 bg-white/90 backdrop-blur-sm text-emerald-600 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-sm">
                    {product.category}
                  </span>
                </div>
              </div>
              <div className="p-6">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="text-lg font-bold text-slate-900 leading-tight">{product.name}</h4>
                  <p className="text-lg font-bold text-emerald-600">₹{product.pricePerKg}<span className="text-xs text-slate-400 font-normal">/kg</span></p>
                </div>
                <p className="text-xs text-slate-400 mb-6 flex items-center">
                  <Store className="h-3 w-3 mr-1" />
                  {product.farmerName}
                </p>
                <button 
                  onClick={() => addToCart(product)}
                  className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-emerald-600 transition-all flex items-center justify-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add to Basket</span>
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {filteredProducts.length === 0 && (
          <div className="text-center py-32 bg-white rounded-[3rem] border border-dashed border-slate-200">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Search className="h-8 w-8 text-slate-300" />
            </div>
            <h4 className="text-xl font-bold text-slate-900 mb-2">No produce found</h4>
            <p className="text-slate-400">Try searching for something else or browse categories.</p>
          </div>
        )}
      </div>

      {/* Order History Section */}
      <div className="space-y-8">
        <div className="flex items-center space-x-3">
          <Clock className="h-6 w-6 text-emerald-600" />
          <h3 className="text-2xl font-display font-bold text-slate-900">Order History</h3>
        </div>

        <AnimatePresence>
          {selectedOrder && (
            <OrderDetails 
              order={selectedOrder} 
              onClose={() => setSelectedOrder(null)} 
              onCancel={(order) => setOrderToCancel(order)}
            />
          )}

          {/* Cancellation Confirmation Modal */}
          <AnimatePresence>
            {orderToCancel && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[110] flex items-center justify-center p-4 sm:p-8"
              >
                <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-md" onClick={() => setOrderToCancel(null)} />
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="relative w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl p-8 sm:p-10 overflow-hidden"
                >
                  <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center mb-8 mx-auto">
                    <AlertTriangle className="h-10 w-10 text-red-500" />
                  </div>
                  <h3 className="text-2xl font-display font-bold text-slate-900 text-center mb-4">Cancel Order?</h3>
                  <p className="text-slate-500 text-center mb-10 leading-relaxed">
                    Are you sure you want to cancel order <span className="font-bold text-slate-900">#{orderToCancel.id.slice(-4).toUpperCase()}</span>? This action cannot be undone.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4">
                    <button 
                      onClick={() => setOrderToCancel(null)}
                      className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all"
                    >
                      Keep Order
                    </button>
                    <button 
                      onClick={() => handleCancelOrder(orderToCancel)}
                      className="flex-1 py-4 bg-red-500 text-white rounded-2xl font-bold hover:bg-red-600 transition-all shadow-lg shadow-red-500/20"
                    >
                      Yes, Cancel
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </AnimatePresence>

        {orders.filter(o => o.customerId === user.uid).length > 0 ? (
          <div className="bg-white rounded-[3rem] border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="px-8 py-6 text-xs font-bold text-slate-400 uppercase tracking-widest">Order ID</th>
                    <th className="px-8 py-6 text-xs font-bold text-slate-400 uppercase tracking-widest">Date</th>
                    <th className="px-8 py-6 text-xs font-bold text-slate-400 uppercase tracking-widest">Delivery</th>
                    <th className="px-8 py-6 text-xs font-bold text-slate-400 uppercase tracking-widest">Total</th>
                    <th className="px-8 py-6 text-xs font-bold text-slate-400 uppercase tracking-widest">Status</th>
                    <th className="px-8 py-6 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.filter(o => o.customerId === user.uid).map(order => {
                    const orderDate = new Date(order.createdAt);
                    const canCancel = order.status !== 'shipped' && order.status !== 'delivered' && order.status !== 'cancelled' && 
                      ((new Date().getTime() - orderDate.getTime()) / (1000 * 60 * 60)) <= 24;

                    return (
                      <tr 
                        key={order.id} 
                        className="group hover:bg-slate-50/50 transition-colors cursor-pointer"
                        onClick={() => setSelectedOrder(order)}
                      >
                        <td className="px-8 py-6">
                          <span className="font-mono text-xs text-slate-500 group-hover:text-emerald-600 transition-colors font-bold">#{order.id.slice(-8).toUpperCase()}</span>
                        </td>
                        <td className="px-8 py-6">
                          <div className="flex items-center text-slate-600 text-sm">
                            <Calendar className="h-4 w-4 mr-2 opacity-40" />
                            {orderDate.toLocaleDateString()}
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <div className="flex items-center text-emerald-600 text-sm font-medium">
                            <Truck className="h-4 w-4 mr-2 opacity-60" />
                            {order.deliveryDate ? new Date(order.deliveryDate).toLocaleDateString() : 'TBD'}
                          </div>
                        </td>
                        <td className="px-8 py-6 font-bold text-slate-900">
                          ₹{order.totalAmount.toFixed(2)}
                        </td>
                        <td className="px-8 py-6">
                          <span className={cn(
                            "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest",
                            order.status === 'delivered' ? "bg-emerald-100 text-emerald-600" :
                            order.status === 'shipped' ? "bg-blue-100 text-blue-600" :
                            order.status === 'packed' ? "bg-indigo-100 text-indigo-600" :
                            order.status === 'paid' ? "bg-sky-100 text-sky-600" :
                            order.status === 'cancelled' ? "bg-red-100 text-red-600" :
                            "bg-amber-100 text-amber-600"
                          )}>
                            {order.status}
                          </span>
                        </td>
                        <td className="px-8 py-6">
                          <span className="text-xs text-slate-400 uppercase font-bold tracking-wider">
                            {order.paymentMethod}
                          </span>
                        </td>
                        <td className="px-8 py-6 text-right">
                          <div className="flex items-center justify-end space-x-4">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedOrder(order);
                              }}
                              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 transition-colors uppercase tracking-widest"
                            >
                              View
                            </button>
                            {canCancel && (
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOrderToCancel(order);
                                }}
                                className="text-xs font-bold text-red-500 hover:text-red-700 transition-colors uppercase tracking-widest"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-[3rem] border border-dashed border-slate-200">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package className="h-6 w-6 text-slate-300" />
            </div>
            <h4 className="text-lg font-bold text-slate-900 mb-1">No orders yet</h4>
            <p className="text-slate-400 text-sm">Your order history will appear here once you make a purchase.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function CartDrawer({ isOpen, onClose, cart, setCart, user, farmers, setToast, orders, updateDbCollection, createNotification }: { 
  isOpen: boolean, 
  onClose: () => void, 
  cart: CartItem[], 
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>,
  user: UserProfile,
  farmers: UserProfile[],
  setToast: (toast: { message: string, type: 'success' | 'error' } | null) => void,
  orders: Order[],
  updateDbCollection: (collection: string, data: any) => Promise<void>,
  createNotification: (userId: string, title: string, message: string, type: Notification['type'], orderId?: string) => Promise<void>
}) {
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cod'>('online');
  const [subPaymentMethod, setSubPaymentMethod] = useState<'card' | 'upi' | 'netbanking' | null>(null);
  const [paymentDetails, setPaymentDetails] = useState({
    cardNumber: '',
    expiry: '',
    cvv: '',
    upiId: '',
    bankName: ''
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [successTotal, setSuccessTotal] = useState(0);
  const [showOtp, setShowOtp] = useState(false);
  const [otp, setOtp] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [customerUpiId, setCustomerUpiId] = useState('');
  const [isWaitingForPayment, setIsWaitingForPayment] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'address' | 'payment'>('cart');
  const [deliveryDetails, setDeliveryDetails] = useState(() => {
    const saved = localStorage.getItem('last_delivery_details');
    if (saved) return JSON.parse(saved);
    return {
      fullName: user?.name || '',
      phone: '',
      address: '',
      pincode: '',
      landmark: ''
    };
  });

  useEffect(() => {
    if (isOpen) {
      setIsSuccess(false);
      setError(null);
      setShowOtp(false);
      setOtp('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (deliveryDetails.address) {
      localStorage.setItem('last_delivery_details', JSON.stringify(deliveryDetails));
    }
  }, [deliveryDetails]);

  const total = cart.reduce((sum, item) => sum + (item.pricePerKg * item.quantity), 0);

  const cartByFarmer = useMemo(() => {
    const groups: { [key: string]: { farmer: UserProfile | undefined, items: CartItem[], total: number } } = {};
    cart.forEach(item => {
      if (!groups[item.farmerId]) {
        groups[item.farmerId] = {
          farmer: farmers.find(f => f.uid === item.farmerId),
          items: [],
          total: 0
        };
      }
      groups[item.farmerId].items.push(item);
      groups[item.farmerId].total += item.pricePerKg * item.quantity;
    });
    return groups;
  }, [cart, farmers]);

  const getFriendlyErrorMessage = (err: any) => {
    const message = err.message || '';
    
    // If the error message is already specific (e.g. from our enhanced server-side handling), return it
    if (message.includes('Card Error:') || 
        message.includes('Payment Configuration Error:') || 
        message.includes('Network error connecting') ||
        message.includes('Too many requests')) {
      return message;
    }

    if (message.includes('Failed to fetch')) {
      return "Network error: Please check your internet connection and try again.";
    }
    if (message.includes('logged in')) {
      return "Authentication required: Please sign in to complete your purchase.";
    }
    if (message.includes('payment session') || message.includes('Checkout failed')) {
      return "Payment system unavailable: We're having trouble connecting to our payment provider. Please try again in a few minutes or use Cash on Delivery.";
    }
    if (message.includes('Quota exceeded')) {
      return "System limit reached: We're experiencing high traffic. Please try again later today.";
    }
    if (message.includes('permission-denied')) {
      return "Access denied: There was a problem saving your order. Please try refreshing the page.";
    }
    return message || "An unexpected error occurred. Please try again or contact support if the problem persists.";
  };

  const handleCheckout = async () => {
    if (!deliveryDetails.phone || !deliveryDetails.address || !deliveryDetails.pincode) {
      setError("Please fill in all delivery details.");
      return;
    }

    setIsProcessing(true);
    setError(null);
    try {
      const currentTotal = total;
      setSuccessTotal(currentTotal);

      // If UPI, trigger waiting state
      if (paymentMethod === 'online' && subPaymentMethod === 'upi') {
        if (!customerUpiId && !isWaitingForPayment) {
          setError("Please enter your UPI ID or use the 'Pay via App' option.");
          setIsProcessing(false);
          return;
        }

        setIsWaitingForPayment(true);
        setIsProcessing(false);
        
        // Simulate real-time payment detection (Webhook simulation)
        // In a real app, the backend would notify the frontend via WebSockets or Polling
        await new Promise(resolve => setTimeout(resolve, 5000));
        
        setIsWaitingForPayment(false);
        setIsProcessing(true);
      }

      if (paymentMethod === 'online' && subPaymentMethod === 'card') {
        if (paymentDetails.cardNumber.length < 16) {
          setError("Please enter a valid 16-digit card number.");
          setIsProcessing(false);
          return;
        }
        if (!paymentDetails.expiry.includes('/')) {
          setError("Please enter a valid expiry date (MM/YY).");
          setIsProcessing(false);
          return;
        }
        if (paymentDetails.cvv.length < 3) {
          setError("Please enter a valid CVV.");
          setIsProcessing(false);
          return;
        }
        if (!showOtp) {
          setShowOtp(true);
          setIsProcessing(false);
          return;
        }
        if (otp.length < 6) {
          setError("Please enter a valid 6-digit OTP.");
          setIsProcessing(false);
          return;
        }

        setIsVerifying(true);
        // Simulate Card Network Verification (Visa/Mastercard)
        await new Promise(resolve => setTimeout(resolve, 3000));

        // Security Check: Only '123456' is the valid test OTP
        if (otp !== '123456') {
          setError("Gateway Error: Incorrect OTP. Payment Failed.");
          setIsVerifying(false);
          setIsProcessing(false);
          setOtp('');
          return;
        }
        setIsVerifying(false);
      }

      if (paymentMethod === 'online' && !subPaymentMethod) {
        setError("Please select a payment method (UPI, Card, or Bank).");
        setIsProcessing(false);
        return;
      }

      // Optimization: Strip heavy base64 images for network/storage efficiency
      const optimizedItems = cart.map(item => ({
        ...item,
        imageUrl: item.imageUrl.startsWith('data:') ? '' : item.imageUrl
      }));

      const orderData = {
        items: optimizedItems,
        totalAmount: total,
        paymentMethod: paymentMethod,
        deliveryDetails: deliveryDetails,
        customerId: user.uid,
        customerEmail: user.email
      };

      if (paymentMethod === 'online') {
        // Direct to farmer payment simulation
        // In a real app, we might check if all farmers have bank details
        const missingDetails = Object.values(cartByFarmer).some(({ farmer }) => !farmer?.bankDetails?.upiId && !farmer?.bankDetails?.accountNumber);
        if (missingDetails) {
          setError("One or more farmers haven't set up their payment details yet. Please use Cash on Delivery or contact support.");
          setIsProcessing(false);
          return;
        }

        // Simulate transaction delay
        await new Promise(resolve => setTimeout(resolve, 2000));

        const currentTotal = total;
        setSuccessTotal(currentTotal);

        // Persist optimized cart to localStorage (for record keeping)
        localStorage.setItem('pending_order', JSON.stringify(orderData));

        // Create order directly (simulation)
        const deliveryDate = new Date();
        deliveryDate.setDate(deliveryDate.getDate() + 1);

        const newOrder = {
          id: `order-${Math.random().toString(36).substr(2, 9)}`,
          customerId: user.uid,
          items: optimizedItems,
          totalAmount: currentTotal,
          paymentMethod: 'direct_to_farmer',
          status: 'paid', // Automatically confirmed after simulated gateway success
          deliveryDetails: deliveryDetails,
          deliveryDate: deliveryDate.toISOString(),
          createdAt: new Date().toISOString(),
          transactionId: `DIR-${Math.random().toString(36).toUpperCase().substr(2, 12)}`
        };

        await updateDbCollection('orders', [...orders, newOrder]);
        
        // Notify customer
        await createNotification(
          user.uid,
          'Payment Successful!',
          `Your payment of ₹${currentTotal.toFixed(2)} for order #${newOrder.id.slice(-4)} was successful. The farmer is now preparing your order.`,
          'order_placed',
          newOrder.id
        );

        // Notify farmers
        for (const farmerId of Object.keys(cartByFarmer)) {
          await createNotification(
            farmerId,
            'New Paid Order!',
            `Payment received for a new order. Please start packing the items.`,
            'order_placed',
            newOrder.id
          );
        }

        setCart([]);
        setIsSuccess(true);
      } else {
        // COD logic
        const deliveryDate = new Date();
        deliveryDate.setDate(deliveryDate.getDate() + 1);

        const currentTotal = total;
        setSuccessTotal(currentTotal);

        const newOrder = {
          id: `order-${Math.random().toString(36).substr(2, 9)}`,
          customerId: user.uid,
          items: optimizedItems,
          totalAmount: currentTotal,
          paymentMethod: 'cod',
          status: 'pending',
          deliveryDetails: deliveryDetails,
          deliveryDate: deliveryDate.toISOString(),
          createdAt: new Date().toISOString(),
        };

        await updateDbCollection('orders', [...orders, newOrder]);
        
        // Notify customer
        await createNotification(
          user.uid,
          'Order Placed (COD)',
          `Your COD order #${newOrder.id.slice(-4)} for ₹${currentTotal.toFixed(2)} is pending confirmation.`,
          'order_placed',
          newOrder.id
        );

        setCart([]);
        setIsSuccess(true);
      }
    } catch (err: any) {
      console.error('Checkout error:', err);
      setError(getFriendlyErrorMessage(err));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-sm"
          />
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className={cn(
              "fixed top-0 right-0 bottom-0 z-[80] bg-white shadow-2xl flex flex-col transition-all duration-500 overflow-hidden",
              checkoutStep !== 'cart' ? "w-full inset-0" : "w-full max-w-md"
            )}
          >
            {(isProcessing || isVerifying) && (
              <div className="absolute inset-0 z-[100] bg-white/95 backdrop-blur-xl flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-300">
                <div className="w-32 h-32 relative mb-10">
                  <div className="absolute inset-0 border-4 border-emerald-100 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-emerald-500 rounded-full border-t-transparent animate-spin"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <motion.div
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ repeat: Infinity, duration: 2 }}
                    >
                      <Lock className="h-10 w-10 text-emerald-600" />
                    </motion.div>
                  </div>
                </div>
                <h3 className="text-3xl font-display font-bold text-slate-900 mb-4">
                  {isVerifying ? 'Verifying with Bank' : 'Connecting to Gateway'}
                </h3>
                <p className="text-slate-500 max-w-xs text-lg leading-relaxed">
                  {isVerifying 
                    ? "Our automated system is verifying your transaction with the payment provider. Please wait..." 
                    : "Initializing secure payment session. Do not refresh the page."}
                </p>
                
                <div className="mt-16 flex items-center space-x-6">
                  <div className="flex items-center space-x-3 bg-white px-5 py-3 rounded-2xl border border-slate-100 shadow-sm">
                    <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></div>
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">SSL Secure</span>
                  </div>
                  <div className="flex items-center space-x-3 bg-white px-5 py-3 rounded-2xl border border-slate-100 shadow-sm">
                    <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse delay-150"></div>
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">PCI Compliant</span>
                  </div>
                </div>
              </div>
            )}

            {isSuccess ? (
              <div className="flex-grow flex flex-col items-center justify-center p-8 text-center bg-emerald-50/30">
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="w-24 h-24 bg-emerald-500 rounded-full flex items-center justify-center mb-8 shadow-lg shadow-emerald-500/20"
                >
                  <CheckCircle2 className="h-12 w-12 text-white" />
                </motion.div>
                <h3 className="text-3xl font-display font-bold text-slate-900 mb-4">
                  {paymentMethod === 'online' ? 'Payment Successfully Completed!' : 'Order Successfully Placed!'}
                </h3>
                <p className="text-slate-600 text-lg mb-2 max-w-xs">
                  {paymentMethod === 'online' 
                    ? "Your farm-fresh produce will be delivered within " 
                    : "Your COD order is confirmed and will be delivered within "}
                  <span className="text-emerald-600 font-bold">24 hours</span>.
                </p>
                
                <div className="bg-white p-6 rounded-3xl border border-emerald-100 shadow-sm my-8 w-full max-w-sm space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Transaction ID</span>
                    <span className="font-mono font-bold text-slate-900">TXN-{Math.random().toString(36).toUpperCase().substr(2, 8)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Payment Mode</span>
                    <span className="font-bold text-slate-900 uppercase">{paymentMethod === 'online' ? subPaymentMethod : 'COD'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Amount Paid</span>
                    <span className="font-bold text-emerald-600">₹{successTotal.toFixed(2)}</span>
                  </div>
                </div>

                <p className="text-slate-400 text-sm mb-10">
                  Delivery to: {deliveryDetails.address}
                </p>
                <button 
                  onClick={() => {
                    onClose();
                    setIsSuccess(false);
                    setCheckoutStep('cart');
                    setSubPaymentMethod(null);
                  }}
                  className="w-full py-5 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-900/20"
                >
                  Continue Shopping
                </button>
              </div>
            ) : (
              <>
                <div className="p-6 sm:p-8 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
                  <div className="flex items-center space-x-3">
                    {checkoutStep !== 'cart' && (
                      <button 
                        onClick={() => setCheckoutStep(checkoutStep === 'payment' ? 'address' : 'cart')}
                        className="p-2 -ml-2 hover:bg-slate-100 rounded-full transition-colors"
                      >
                        <ChevronLeft className="h-5 w-5 text-slate-600" />
                      </button>
                    )}
                    <ShoppingBasket className="h-6 w-6 text-emerald-600" />
                    <div className="flex flex-col">
                      <h3 className="text-2xl font-display font-bold text-slate-900 leading-tight">
                        {checkoutStep === 'cart' ? 'Your Basket' : checkoutStep === 'address' ? 'Delivery Address' : 'Payment Method'}
                      </h3>
                      {checkoutStep !== 'cart' && (
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          Step {checkoutStep === 'address' ? '2' : '3'} of 3
                        </span>
                      )}
                    </div>
                    {checkoutStep === 'payment' && (
                      <div className="hidden sm:flex items-center space-x-1 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100 ml-4">
                        <Lock className="h-3 w-3 text-emerald-600" />
                        <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Secure Checkout</span>
                      </div>
                    )}
                  </div>
                  <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                    <X className="h-6 w-6 text-slate-400" />
                  </button>
                </div>

            <div className={cn(
              "flex-grow overflow-y-auto p-6 sm:p-8 space-y-8",
              checkoutStep !== 'cart' && "max-w-4xl mx-auto w-full"
            )}>
              {error && (
                <div className="p-5 bg-red-50 border-l-4 border-red-500 rounded-2xl text-red-700 shadow-sm flex items-start space-x-4">
                  <XCircle className="h-6 w-6 flex-shrink-0 mt-0.5 text-red-500" />
                  <div className="flex-grow">
                    <p className="font-bold text-sm mb-1 uppercase tracking-wider">Checkout Problem</p>
                    <p className="text-sm opacity-90 leading-relaxed font-medium">{error}</p>
                  </div>
                </div>
              )}

              {checkoutStep === 'cart' ? (
                <div className="space-y-8">
                  {Object.values(cartByFarmer).map(({ farmer, items, total: farmerTotal }) => (
                    <div key={farmer?.uid || 'unknown'} className="space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <div className="flex items-center space-x-2">
                          <Store className="h-4 w-4 text-emerald-600" />
                          <span className="text-sm font-bold text-slate-900">{farmer?.name || 'Local Farmer'}</span>
                        </div>
                        <span className="text-xs font-bold text-slate-400">₹{farmerTotal.toFixed(2)}</span>
                      </div>
                      <div className="space-y-4">
                        {items.map((item) => (
                          <div key={item.id} className="flex items-center space-x-4">
                            <div className="relative group">
                              <img src={item.imageUrl} alt={item.name} className="w-20 h-20 rounded-2xl object-cover border border-slate-100 shadow-sm" />
                              <div className="absolute inset-0 bg-black/5 rounded-2xl group-hover:bg-transparent transition-colors" />
                            </div>
                            <div className="flex-grow">
                              <h4 className="font-bold text-slate-900">{item.name}</h4>
                              <p className="text-sm text-emerald-600 font-bold">₹{item.pricePerKg}/kg</p>
                              <div className="flex items-center space-x-3 mt-2">
                                <div className="flex items-center bg-slate-50 rounded-xl p-1 border border-slate-100">
                                  <button 
                                    onClick={() => setCart(prev => prev.map(i => i.id === item.id ? { ...i, quantity: Math.max(1, i.quantity - 1) } : i))}
                                    className="p-1 hover:bg-white rounded-lg transition-colors text-slate-400 hover:text-emerald-600"
                                  >
                                    <ChevronLeft className="h-4 w-4" />
                                  </button>
                                  <span className="w-8 text-center text-sm font-bold text-slate-900">{item.quantity}</span>
                                  <button 
                                    onClick={() => setCart(prev => prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i))}
                                    className="p-1 hover:bg-white rounded-lg transition-colors text-slate-400 hover:text-emerald-600"
                                  >
                                    <ChevronRight className="h-4 w-4" />
                                  </button>
                                </div>
                                <button 
                                  onClick={() => {
                                    const itemToRemove = item.name;
                                    setCart(prev => prev.filter(i => i.id !== item.id));
                                    setToast({ message: `Removed ${itemToRemove} from basket`, type: 'success' });
                                  }}
                                  className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  
                  {cart.length === 0 && (
                    <div className="text-center py-20">
                      <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <ShoppingBasket className="h-10 w-10 text-slate-200" />
                      </div>
                      <h4 className="text-xl font-bold text-slate-900 mb-2">Your basket is empty</h4>
                      <p className="text-slate-400 text-sm mb-8">Add some fresh produce from our local farmers to get started.</p>
                      <button 
                        onClick={onClose}
                        className="px-8 py-3 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all"
                      >
                        Browse Products
                      </button>
                    </div>
                  )}
                </div>
              ) : checkoutStep === 'address' ? (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-8"
                >
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Full Name</label>
                      <div className="relative">
                        <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                        <input 
                          type="text"
                          value={deliveryDetails.fullName}
                          onChange={(e) => setDeliveryDetails(prev => ({ ...prev, fullName: e.target.value }))}
                          placeholder="Enter your name"
                          className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-medium"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Phone Number</label>
                      <div className="relative">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                        <div className="absolute left-11 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">+91</div>
                        <input 
                          type="tel"
                          value={deliveryDetails.phone}
                          onChange={(e) => setDeliveryDetails(prev => ({ ...prev, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                          placeholder="10-digit mobile number"
                          className="w-full pl-20 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-medium"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Pincode</label>
                        <input 
                          type="text"
                          value={deliveryDetails.pincode}
                          onChange={(e) => setDeliveryDetails(prev => ({ ...prev, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
                          placeholder="6-digit code"
                          className="w-full px-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-medium"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Landmark</label>
                        <input 
                          type="text"
                          value={deliveryDetails.landmark}
                          onChange={(e) => setDeliveryDetails(prev => ({ ...prev, landmark: e.target.value }))}
                          placeholder="Optional"
                          className="w-full px-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-medium"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Delivery Address</label>
                      <div className="relative">
                        <MapPin className="absolute left-4 top-4 h-5 w-5 text-slate-400" />
                        <textarea 
                          value={deliveryDetails.address}
                          onChange={(e) => setDeliveryDetails(prev => ({ ...prev, address: e.target.value }))}
                          placeholder="House No, Street, Area, City..."
                          rows={6}
                          className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all font-medium resize-none"
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="max-w-2xl mx-auto w-full space-y-10"
                >
                  {/* Order Summary in Payment Step */}
                  <div className="bg-slate-50 rounded-3xl p-6 sm:p-8 space-y-6 border border-slate-100">
                    <div className="flex items-center justify-between">
                      <h4 className="text-lg font-bold text-slate-900">Order Summary</h4>
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-100 px-3 py-1 rounded-full uppercase tracking-widest">
                        {cart.length} {cart.length === 1 ? 'Item' : 'Items'}
                      </span>
                    </div>
                    <div className="space-y-3 max-h-40 overflow-y-auto pr-2">
                      {cart.map(item => (
                        <div key={item.id} className="flex justify-between items-center text-sm">
                          <span className="text-slate-600">{item.name} <span className="text-slate-400 text-xs">x{item.quantity}</span></span>
                          <span className="font-bold text-slate-900">₹{(item.pricePerKg * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="pt-4 border-t border-slate-200 space-y-2">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Delivery Address</span>
                        <span className="text-slate-900 font-bold truncate max-w-[200px]">{deliveryDetails.address}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-slate-500">Phone</span>
                        <span className="text-slate-900 font-bold">+91 {deliveryDetails.phone}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="flex items-center space-x-2">
                      <CreditCard className="h-5 w-5 text-emerald-600" />
                      <h4 className="text-lg font-bold text-slate-900">Choose Payment Method</h4>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <button 
                        onClick={() => {
                          setPaymentMethod('online');
                          setSubPaymentMethod(null);
                        }}
                        className={cn(
                          "flex flex-col items-center justify-center p-8 rounded-[2.5rem] border-2 transition-all space-y-4",
                          paymentMethod === 'online' 
                            ? "bg-emerald-600 border-emerald-500 text-white shadow-xl shadow-emerald-900/20 scale-[1.02]" 
                            : "bg-white border-slate-100 text-slate-600 hover:border-emerald-500 hover:bg-slate-50"
                        )}
                      >
                        <div className={cn(
                          "w-14 h-14 rounded-2xl flex items-center justify-center mb-2",
                          paymentMethod === 'online' ? "bg-white/20" : "bg-emerald-50"
                        )}>
                          <Sparkles className={cn("h-7 w-7", paymentMethod === 'online' ? "text-white" : "text-emerald-600")} />
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-lg">Online Payment</p>
                          <p className={cn("text-xs mt-1", paymentMethod === 'online' ? "text-emerald-100" : "text-slate-400")}>Secure Gateway</p>
                        </div>
                      </button>

                      <button 
                        onClick={() => {
                          setPaymentMethod('cod');
                          setSubPaymentMethod(null);
                        }}
                        className={cn(
                          "flex flex-col items-center justify-center p-8 rounded-[2.5rem] border-2 transition-all space-y-4",
                          paymentMethod === 'cod' 
                            ? "bg-emerald-600 border-emerald-500 text-white shadow-xl shadow-emerald-900/20 scale-[1.02]" 
                            : "bg-white border-slate-100 text-slate-600 hover:border-emerald-500 hover:bg-slate-50"
                        )}
                      >
                        <div className={cn(
                          "w-14 h-14 rounded-2xl flex items-center justify-center mb-2",
                          paymentMethod === 'cod' ? "bg-white/20" : "bg-emerald-50"
                        )}>
                          <Truck className={cn("h-7 w-7", paymentMethod === 'cod' ? "text-white" : "text-emerald-600")} />
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-lg">Cash on Delivery</p>
                          <p className={cn("text-xs mt-1", paymentMethod === 'cod' ? "text-emerald-100" : "text-slate-400")}>Pay when you receive</p>
                        </div>
                      </button>
                    </div>

                    {paymentMethod === 'online' && (
                      <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-8 pt-4"
                      >
                        <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-[2rem]">
                          <div className="flex items-center space-x-3 mb-4">
                            <Lock className="h-5 w-5 text-emerald-600" />
                            <h4 className="font-bold text-emerald-900">Secure Payment Gateway</h4>
                          </div>
                          <p className="text-sm text-emerald-700 leading-relaxed">
                            Your payment is processed through our secure centralized gateway. 
                            Once confirmed, the order will be automatically verified for all farmers.
                          </p>
                        </div>

                        <div className="space-y-4">
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2">Select Payment Method</p>
                          <div className="grid grid-cols-2 gap-3">
                            <button 
                              onClick={() => setSubPaymentMethod('upi')}
                              className={cn(
                                "p-4 rounded-2xl border-2 transition-all flex items-center space-x-3",
                                subPaymentMethod === 'upi' ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-100 bg-white text-slate-600 hover:border-emerald-200"
                              )}
                            >
                              <Smartphone className="h-5 w-5" />
                              <span className="font-bold text-sm">UPI</span>
                            </button>
                            <button 
                              onClick={() => setSubPaymentMethod('card')}
                              className={cn(
                                "p-4 rounded-2xl border-2 transition-all flex items-center space-x-3",
                                subPaymentMethod === 'card' ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-100 bg-white text-slate-600 hover:border-emerald-200"
                              )}
                            >
                              <CreditCard className="h-5 w-5" />
                              <span className="font-bold text-sm">Card</span>
                            </button>
                          </div>
                        </div>

                        {subPaymentMethod === 'card' && (
                          <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="bg-white border border-slate-200 rounded-[2rem] p-6 space-y-4 shadow-sm"
                          >
                            <div className="flex items-center space-x-2 text-emerald-600 mb-2">
                              <CreditCard className="h-4 w-4" />
                              <span className="text-xs font-bold uppercase tracking-widest">Card Details</span>
                            </div>
                            <input 
                              type="text" 
                              placeholder="Card Number"
                              maxLength={16}
                              className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-100 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none text-sm font-mono"
                              value={paymentDetails.cardNumber}
                              onChange={e => setPaymentDetails({...paymentDetails, cardNumber: e.target.value.replace(/\D/g, '')})}
                            />
                            <div className="grid grid-cols-2 gap-3">
                              <input 
                                type="text" 
                                placeholder="MM/YY"
                                maxLength={5}
                                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-100 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none text-sm font-mono"
                                value={paymentDetails.expiry}
                                onChange={e => {
                                  let val = e.target.value.replace(/\D/g, '');
                                  if (val.length > 2) val = val.slice(0, 2) + '/' + val.slice(2);
                                  setPaymentDetails({...paymentDetails, expiry: val});
                                }}
                              />
                              <input 
                                type="password" 
                                placeholder="CVV"
                                maxLength={3}
                                className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-100 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none text-sm font-mono"
                                value={paymentDetails.cvv}
                                onChange={e => setPaymentDetails({...paymentDetails, cvv: e.target.value.replace(/\D/g, '')})}
                              />
                            </div>
                          </motion.div>
                        )}

                        {subPaymentMethod === 'upi' && (
                          <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="bg-white border border-slate-200 rounded-[2rem] p-6 space-y-6 shadow-sm text-center"
                          >
                            <div className="flex items-center justify-center space-x-2 text-emerald-600 mb-2">
                              <Smartphone className="h-4 w-4" />
                              <span className="text-xs font-bold uppercase tracking-widest">UPI Real-Time Payment</span>
                            </div>

                            {isWaitingForPayment ? (
                              <div className="py-8 space-y-6">
                                <div className="relative w-20 h-20 mx-auto">
                                  <div className="absolute inset-0 border-4 border-emerald-100 rounded-full"></div>
                                  <div className="absolute inset-0 border-4 border-emerald-500 rounded-full border-t-transparent animate-spin"></div>
                                  <div className="absolute inset-0 flex items-center justify-center">
                                    <Clock className="h-8 w-8 text-emerald-600 animate-pulse" />
                                  </div>
                                </div>
                                <div className="space-y-2">
                                  <h4 className="font-bold text-slate-900">Waiting for Payment...</h4>
                                  <p className="text-xs text-slate-500 px-4">
                                    Please open your UPI app (GPay, PhonePe, etc.) and approve the payment request for ₹{total.toFixed(2)}.
                                  </p>
                                </div>
                                <button 
                                  onClick={() => setIsWaitingForPayment(false)}
                                  className="text-[10px] font-bold text-red-500 uppercase tracking-widest hover:underline"
                                >
                                  Cancel Request
                                </button>
                              </div>
                            ) : (
                              <>
                                {/* Mobile Redirect Option */}
                                <div className="space-y-3">
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Mobile Users</p>
                                  {(() => {
                                    const farmers = Object.values(cartByFarmer);
                                    const isSingleFarmer = farmers.length === 1;
                                    const displayFarmer = isSingleFarmer ? farmers[0].farmer : null;
                                    const upiId = displayFarmer?.bankDetails?.upiId || 'farmfresh@bank';
                                    const payeeName = displayFarmer?.name || 'FarmFresh Market';
                                    const upiUri = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&am=${total.toFixed(2)}&cu=INR&tn=${encodeURIComponent('Order from FarmFresh')}`;
                                    
                                    return (
                                      <button 
                                        onClick={() => {
                                          window.location.href = upiUri;
                                          setIsWaitingForPayment(true);
                                        }}
                                        className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold flex items-center justify-center space-x-3 shadow-lg shadow-emerald-900/20 hover:bg-emerald-700 transition-all"
                                      >
                                        <Smartphone className="h-5 w-5" />
                                        <span>Pay via UPI App</span>
                                      </button>
                                    );
                                  })()}
                                </div>

                                <div className="relative py-2">
                                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
                                  <div className="relative flex justify-center"><span className="bg-white px-4 text-[10px] font-bold text-slate-300 uppercase tracking-widest">OR</span></div>
                                </div>

                                {/* Desktop / UPI ID Option */}
                                <div className="space-y-3">
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Desktop / UPI ID</p>
                                  <div className="flex space-x-2">
                                    <input 
                                      type="text" 
                                      placeholder="yourname@upi"
                                      className="flex-grow px-4 py-3 rounded-xl bg-slate-50 border border-slate-100 focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none text-sm font-mono"
                                      value={customerUpiId}
                                      onChange={e => setCustomerUpiId(e.target.value)}
                                    />
                                    <button 
                                      onClick={handleCheckout}
                                      className="px-6 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-emerald-600 transition-all"
                                    >
                                      Pay
                                    </button>
                                  </div>
                                  <p className="text-[8px] text-slate-400">Enter your UPI ID to receive a payment request on your phone.</p>
                                </div>

                                <div className="relative py-2">
                                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
                                  <div className="relative flex justify-center"><span className="bg-white px-4 text-[10px] font-bold text-slate-300 uppercase tracking-widest">OR</span></div>
                                </div>

                                {/* QR Code Fallback */}
                                <div className="space-y-4">
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Scan QR Code</p>
                                  <div className="p-4 bg-white rounded-3xl border-2 border-emerald-100 shadow-inner inline-block mx-auto">
                                    {(() => {
                                      const farmers = Object.values(cartByFarmer);
                                      const isSingleFarmer = farmers.length === 1;
                                      const displayFarmer = isSingleFarmer ? farmers[0].farmer : null;
                                      const upiId = displayFarmer?.bankDetails?.upiId || 'farmfresh@bank';
                                      const payeeName = displayFarmer?.name || 'FarmFresh Market';
                                      const upiUri = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&am=${total.toFixed(2)}&cu=INR&tn=${encodeURIComponent('Order from FarmFresh')}`;
                                      
                                      return (
                                        <div className="flex flex-col items-center">
                                          <QRCodeSVG 
                                            value={upiUri}
                                            size={120}
                                            level="M"
                                            includeMargin={true}
                                          />
                                        </div>
                                      );
                                    })()}
                                  </div>
                                </div>
                              </>
                            )}
                          </motion.div>
                        )}

                        <div className="grid grid-cols-1 gap-4">
                          <div className="bg-white border border-slate-200 rounded-[2rem] p-6 shadow-sm">
                            <h5 className="text-sm font-bold text-slate-900 mb-4 uppercase tracking-widest">Order Summary</h5>
                            <div className="space-y-3">
                              {Object.values(cartByFarmer).map(({ farmer, total: farmerTotal }) => (
                                <div key={farmer?.uid} className="flex justify-between items-center text-sm">
                                  <span className="text-slate-500">To: {farmer?.name}</span>
                                  <span className="font-bold text-slate-900">₹{farmerTotal.toFixed(2)}</span>
                                </div>
                              ))}
                              <div className="pt-3 border-t border-slate-100 flex justify-between items-center font-bold text-lg">
                                <span className="text-slate-900">Total Payable</span>
                                <span className="text-emerald-600">₹{total.toFixed(2)}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 sm:p-8 bg-slate-50 border-t border-slate-100 sticky bottom-0 z-10">
                <div className={cn(
                  "space-y-6",
                  checkoutStep !== 'cart' && "max-w-4xl mx-auto w-full"
                )}>
                  {checkoutStep === 'cart' ? (
                    <>
                      <div className="flex items-center justify-between text-xl font-display font-bold text-slate-900">
                        <span>Total</span>
                        <span>₹{total.toFixed(2)}</span>
                      </div>
                      <button 
                        onClick={() => setCheckoutStep('address')}
                        className="w-full py-5 bg-slate-900 text-white rounded-2xl font-bold hover:bg-emerald-600 transition-all flex items-center justify-between px-8"
                      >
                        <span>Proceed to Checkout</span>
                        <ArrowRight className="h-5 w-5" />
                      </button>
                    </>
                  ) : checkoutStep === 'address' ? (
                    <>
                      <div className="flex items-center justify-between text-xl font-display font-bold text-slate-900">
                        <span>Total</span>
                        <span>₹{total.toFixed(2)}</span>
                      </div>
                      <button 
                        onClick={() => {
                          if (!deliveryDetails.fullName || !deliveryDetails.phone || !deliveryDetails.address || !deliveryDetails.pincode) {
                            setError("Please fill in all delivery details.");
                            return;
                          }
                          setError(null);
                          setCheckoutStep('payment');
                        }}
                        className="w-full py-5 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all flex items-center justify-between px-8 shadow-lg shadow-emerald-900/20"
                      >
                        <span>Continue to Payment</span>
                        <ArrowRight className="h-5 w-5" />
                      </button>
                    </>
                  ) : (
                    <>
                      {paymentMethod === 'online' && !subPaymentMethod && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4 space-y-4 shadow-sm"
                        >
                          <div className="flex items-center justify-between">
                            <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Pay via UPI / Cards</p>
                            <div className="flex items-center space-x-1 bg-white px-2 py-0.5 rounded-full border border-emerald-100">
                              <Lock className="h-2.5 w-2.5 text-emerald-600" />
                              <span className="text-[8px] font-bold text-emerald-600 uppercase">Secure</span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between px-2">
                            <button 
                              onClick={() => setSubPaymentMethod('upi')}
                              className={cn(
                                "flex flex-col items-center space-y-1.5 p-2 rounded-2xl transition-all",
                                subPaymentMethod === 'upi' ? "bg-emerald-50 ring-2 ring-emerald-500/20" : "hover:bg-slate-50"
                              )}
                            >
                              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center border border-emerald-100 shadow-sm hover:scale-105 transition-transform">
                                <img src="https://www.google.com/favicon.ico" alt="GPay" className="w-6 h-6" />
                              </div>
                              <span className="text-[10px] font-bold text-slate-500">GPay</span>
                            </button>
                            <button 
                              onClick={() => setSubPaymentMethod('upi')}
                              className={cn(
                                "flex flex-col items-center space-y-1.5 p-2 rounded-2xl transition-all",
                                subPaymentMethod === 'upi' ? "bg-emerald-50 ring-2 ring-emerald-500/20" : "hover:bg-slate-50"
                              )}
                            >
                              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center border border-emerald-100 shadow-sm hover:scale-105 transition-transform">
                                <div className="w-7 h-7 bg-purple-600 rounded-lg flex items-center justify-center text-[10px] text-white font-bold">PP</div>
                              </div>
                              <span className="text-[10px] font-bold text-slate-500">PhonePe</span>
                            </button>
                            <button 
                              onClick={() => setSubPaymentMethod('card')}
                              className={cn(
                                "flex flex-col items-center space-y-1.5 p-2 rounded-2xl transition-all",
                                subPaymentMethod === 'card' ? "bg-emerald-50 ring-2 ring-emerald-500/20" : "hover:bg-slate-50"
                              )}
                            >
                              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center border border-emerald-100 shadow-sm hover:scale-105 transition-transform">
                                <CreditCard className="h-6 w-6 text-emerald-600" />
                              </div>
                              <span className="text-[10px] font-bold text-slate-500">Cards</span>
                            </button>
                            <button 
                              onClick={() => setSubPaymentMethod('netbanking')}
                              className={cn(
                                "flex flex-col items-center space-y-1.5 p-2 rounded-2xl transition-all",
                                subPaymentMethod === 'netbanking' ? "bg-emerald-50 ring-2 ring-emerald-500/20" : "hover:bg-slate-50"
                              )}
                            >
                              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center border border-emerald-100 shadow-sm hover:scale-105 transition-transform font-bold text-emerald-600 text-xs">BANK</div>
                              <span className="text-[10px] font-bold text-slate-500">Bank</span>
                            </button>
                          </div>
                          <p className="text-[9px] text-emerald-600/70 text-center font-medium">
                            Select a sub-method above to proceed with simulated payment.
                          </p>
                        </motion.div>
                      )}

                      <div className="flex items-center justify-between text-xl font-display font-bold text-slate-900">
                        <span>Total</span>
                        <span>₹{total.toFixed(2)}</span>
                      </div>

                      <button 
                        onClick={handleCheckout}
                        disabled={isProcessing || isVerifying}
                        className="w-full py-5 bg-slate-900 text-white rounded-2xl font-bold hover:bg-emerald-600 transition-all flex items-center justify-center space-x-3 disabled:opacity-50"
                      >
                        {(isProcessing || isVerifying) ? (
                          <div className="flex items-center space-x-3">
                            <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                            <span>{isVerifying ? 'Verifying...' : 'Processing...'}</span>
                          </div>
                        ) : (
                          <>
                            <span>{paymentMethod === 'online' ? 'Complete Secure Payment' : 'Confirm COD Order'}</span>
                            <ArrowRight className="h-5 w-5" />
                          </>
                        )}
                      </button>
                      <p className="text-[10px] text-slate-400 text-center leading-relaxed">
                        {paymentMethod === 'online' 
                          ? "Your payment is processed securely via our automated gateway. Order is confirmed instantly." 
                          : "Cash on Delivery is available. Please pay the farmer directly upon delivery."}
                      </p>
                    </>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </motion.div>

      {/* OTP Modal */}
      <AnimatePresence>
        {showOtp && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] flex items-center justify-center p-4"
          >
            <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-md" onClick={() => setShowOtp(false)} />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-xs bg-white rounded-[2.5rem] shadow-2xl p-8 text-center"
            >
              <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mb-6 mx-auto">
                <Lock className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-display font-bold text-slate-900 mb-2">Bank Verification</h3>
              <p className="text-xs text-slate-500 mb-6">Enter the 6-digit OTP sent to your registered mobile number for ₹{successTotal.toFixed(2)}</p>
              <div className="mb-4 bg-blue-50 py-2 rounded-xl">
                <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Test OTP: 123456</p>
              </div>
              
              <div className="flex justify-center space-x-2 mb-8">
                {[1, 2, 3, 4, 5, 6].map((_, i) => (
                  <div 
                    key={i}
                    className={cn(
                      "w-10 h-12 rounded-xl border-2 flex items-center justify-center text-xl font-bold transition-all",
                      otp.length > i ? "border-blue-500 bg-blue-50 text-blue-600" : "border-slate-100 bg-slate-50 text-slate-300"
                    )}
                  >
                    {otp.length > i ? otp[i] : ''}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, 'OK'].map((key) => (
                  <button
                    key={key}
                    onClick={() => {
                      if (key === 'C') setOtp('');
                      else if (key === 'OK') {
                        if (otp.length === 6) handleCheckout();
                        else setError("Please enter 6-digit OTP");
                      }
                      else if (otp.length < 6) setOtp(prev => prev + key.toString());
                    }}
                    className={cn(
                      "h-12 rounded-xl font-bold transition-all flex items-center justify-center",
                      key === 'OK' ? "bg-blue-600 text-white col-span-1" : 
                      key === 'C' ? "bg-red-50 text-red-600" : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )}
</AnimatePresence>
  );
}
