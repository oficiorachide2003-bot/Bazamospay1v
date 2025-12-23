
import React, { useState, useMemo, useEffect } from 'react';
import { Header } from './components/Header';
import { ProductCard as ProductCardComponent } from './components/ProductCard';
import { ProductDetail } from './components/ProductDetail';
import { PublishForm } from './components/PublishForm';
import { SellerProfile } from './components/SellerProfile';
import { PayAssistant } from './components/PayAssistant';
import { ChatSystem } from './components/ChatSystem';
import { NotificationPanel } from './components/NotificationPanel';
import { VipGrid } from './components/VipGrid';
import { UserProfile } from './components/UserProfile';
import { PayBlockingModal } from './components/PayBlockingModal';
import { MOCK_PRODUCTS, MOZAMBIQUE_DATA } from './constants';
import { ViewState, Product, Seller, User, Order, ChatMessage } from './types';

// --- BACKEND SIMULADO (PayDatabase) ---
class PayDatabase {
  private static DB_KEY = 'bazamos_users_db_v3';
  private static SESSION_KEY = 'bazamos_current_session';

  static async getUsers(): Promise<User[]> {
    const data = localStorage.getItem(this.DB_KEY);
    return data ? JSON.parse(data) : [];
  }

  static async saveUser(user: User): Promise<void> {
    const users = await this.getUsers();
    const index = users.findIndex(u => u.phone === user.phone);
    if (index >= 0) users[index] = user;
    else users.push(user);
    localStorage.setItem(this.DB_KEY, JSON.stringify(users));
  }

  static async deleteUser(phone: string): Promise<void> {
    const users = await this.getUsers();
    const filtered = users.filter(u => u.phone !== phone);
    localStorage.setItem(this.DB_KEY, JSON.stringify(filtered));
  }

  static async clearSession(): Promise<void> {
    localStorage.removeItem(this.SESSION_KEY);
    localStorage.setItem('bazamos_last_logout', Date.now().toString());
  }

  static encode(str: string): string { return btoa(str); }
}

const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [view, setView] = useState<ViewState>('HOME');
  const [theme, setTheme] = useState<'default' | 'noturno' | 'sol'>((localStorage.getItem('bazamos_theme') as any) || 'default');
  const [isGuestLooking, setIsGuestLooking] = useState(false);
  
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [lastUserName, setLastUserName] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [transitionMsg, setTransitionMsg] = useState('');

  const [products] = useState<Product[]>(MOCK_PRODUCTS);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [welcomeMode, setWelcomeMode] = useState<'LOGIN' | 'REGISTER' | null>(null);

  // Formulários
  const [loginPhone, setLoginPhone] = useState(localStorage.getItem('bazamos_last_phone') || '');
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regProvince, setRegProvince] = useState('');
  
  const [payFeedback, setPayFeedback] = useState<{msg: string, type: 'error' | 'info' | null}>({msg: '', type: null});
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedSeller, setSelectedSeller] = useState<Seller | null>(null);

  useEffect(() => {
    const body = document.getElementById('pay-body');
    if (body) {
      body.className = theme !== 'default' ? `theme-${theme}` : '';
    }
    localStorage.setItem('bazamos_theme', theme);
  }, [theme]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayFeedback({msg: 'Validando Protocolo de Segurança...', type: 'info'});
    
    const users = await PayDatabase.getUsers();
    const user = users.find(u => u.phone === loginPhone);

    if (!user) {
      setPayFeedback({msg: 'Credenciais não encontradas no banco de dados.', type: 'error'});
      return;
    }

    if (user.password !== PayDatabase.encode(loginPassword)) {
      setPayFeedback({msg: 'Senha de acesso incorreta. Tente novamente.', type: 'error'});
      return;
    }

    localStorage.setItem('bazamos_last_phone', loginPhone);
    setCurrentUser(user);
    setIsLoggedIn(true);
    setWelcomeMode('LOGIN');
    setView('HOME');
    setLoginPassword('');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const users = await PayDatabase.getUsers();
    if (users.some(u => u.phone === regPhone)) {
      setPayFeedback({msg: 'Este número já possui uma conta ativa.', type: 'error'});
      return;
    }

    const newUser: User = {
      id: 'u-' + Date.now(),
      name: regName,
      phone: regPhone,
      password: PayDatabase.encode(regPassword),
      avatar: `https://ui-avatars.com/api/?name=${regName}&background=15803d&color=fff`,
      province: regProvince,
      district: 'Centro',
      email: '',
      trustedSellerIds: [],
      cartItemIds: [],
      notifications: [],
      rating: 5.0
    };

    await PayDatabase.saveUser(newUser);
    setCurrentUser(newUser);
    setIsLoggedIn(true);
    setWelcomeMode('REGISTER');
    setView('HOME');
  };

  const executeLogout = async () => {
    setLastUserName(currentUser?.name || 'Utilizador');
    await PayDatabase.clearSession();
    setIsLoggedIn(false);
    setCurrentUser(null);
    setIsGuestLooking(false);
    setShowLogoutModal(true);
  };

  const handleDeleteAccount = async (phone: string, pass: string) => {
    const users = await PayDatabase.getUsers();
    const user = users.find(u => u.phone === phone && u.password === PayDatabase.encode(pass));

    if (user) {
      await PayDatabase.deleteUser(phone);
      setTransitionMsg('A conta e todos os dados associados foram eliminados permanentemente.');
      setTimeout(() => {
        setTransitionMsg('');
        setShowDeleteModal(false);
        setView('HOME');
      }, 3000);
    } else {
      setDeleteError('Falha na validação: Telefone ou Senha incorretos.');
    }
  };

  const handleModalOption = (opt: string) => {
    if (opt === 'LOGIN') setView('LOGIN');
    else if (opt === 'REGISTER') setView('REGISTER');
    else if (opt === 'LOOK') { setIsGuestLooking(true); setView('HOME'); }
    else if (opt === 'CLOSE') { setWelcomeMode(null); setShowLogoutModal(false); }
    else if (opt === 'CREATE_OTHER') {
      setTransitionMsg('Redirecionando para novo registro de canal...');
      setTimeout(() => { setTransitionMsg(''); setShowLogoutModal(false); setView('REGISTER'); }, 1500);
    }
    else if (opt === 'LOGIN_OTHER') {
      setTransitionMsg('Preparando ambiente de login...');
      setTimeout(() => { setTransitionMsg(''); setShowLogoutModal(false); setView('LOGIN'); }, 1500);
    }
    else if (opt === 'DELETE_START') { setShowLogoutModal(false); setShowDeleteModal(true); }
    else if (opt === 'DELETE_CANCEL') { setShowDeleteModal(false); setShowLogoutModal(true); }
  };

  return (
    <div className="min-h-screen">
      {transitionMsg && (
        <div className="fixed inset-0 z-[11000] flex items-center justify-center bg-slate-950/90 backdrop-blur-xl animate-fadeIn p-8">
           <div className="bg-white p-12 rounded-[3rem] border-4 border-emerald-500 shadow-2xl text-center max-w-lg">
              <i className="fa-solid fa-shield-check text-emerald-600 text-5xl mb-8"></i>
              <p className="font-pay-serif text-2xl text-slate-900 leading-tight font-black">{transitionMsg}</p>
           </div>
        </div>
      )}

      {!isLoggedIn && !isGuestLooking && !showLogoutModal && !showDeleteModal && view === 'HOME' && (
        <PayBlockingModal onOptionSelect={handleModalOption} />
      )}

      {showLogoutModal && <PayBlockingModal onOptionSelect={handleModalOption} isLogout={true} userName={lastUserName} />}
      {showDeleteModal && <PayBlockingModal onOptionSelect={handleModalOption} isDeleteConfirm={true} userName={lastUserName} onDeleteValidate={handleDeleteAccount} deleteError={deleteError} />}
      {welcomeMode && currentUser && <PayBlockingModal onOptionSelect={handleModalOption} isWelcome={true} welcomeType={welcomeMode} userName={currentUser.name} />}

      <Header 
        onMenuClick={() => {}} 
        onProfileClick={() => setView('PROFILE')} 
        onNotificationClick={() => {}}
        isLoggedIn={isLoggedIn} 
        user={currentUser} 
      />

      <main className={`pt-40 pb-24 ${!isLoggedIn ? 'bg-slate-50' : ''}`}>
        {view === 'LOGIN' && (
          <div className="max-w-xl mx-auto p-12 animate-fadeIn mt-10">
            <div className="bg-white rounded-[3rem] shadow-2xl border border-slate-100 p-14">
              <div className="text-center mb-10">
                <i className="fa-solid fa-lock-keyhole text-emerald-700 text-5xl mb-6"></i>
                <h2 className="text-2xl font-black uppercase tracking-tighter">Acesso Seguro</h2>
              </div>
              <form onSubmit={handleLogin} className="space-y-6">
                <input type="tel" value={loginPhone} onChange={e => setLoginPhone(e.target.value)} placeholder="8X 000 0000" className="w-full p-6 rounded-2xl bg-slate-50 border-2 border-slate-100 font-black" required />
                <input type="password" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} placeholder="Senha" className="w-full p-6 rounded-2xl bg-slate-50 border-2 border-slate-100 font-black" required />
                <button type="submit" className="w-full bg-emerald-700 text-white font-black py-6 rounded-2xl uppercase tracking-widest text-[11px] shadow-xl hover:bg-black transition">Autenticar Canal</button>
              </form>
            </div>
          </div>
        )}

        {view === 'REGISTER' && (
          <div className="max-w-2xl mx-auto p-12 animate-fadeIn mt-6">
            <div className="bg-white rounded-[3rem] shadow-2xl border border-slate-100 p-14">
              <h2 className="text-2xl font-black uppercase tracking-tighter text-center mb-10">Novo Registro Pay</h2>
              <form onSubmit={handleRegister} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <input type="text" value={regName} onChange={e => setRegName(e.target.value)} placeholder="Nome Completo" className="w-full p-6 rounded-2xl bg-slate-50 border-2 border-slate-100 font-black" required />
                   <input type="tel" value={regPhone} onChange={e => setRegPhone(e.target.value)} placeholder="Número" className="w-full p-6 rounded-2xl bg-slate-50 border-2 border-slate-100 font-black" required />
                   <input type="password" value={regPassword} onChange={e => setRegPassword(e.target.value)} placeholder="Senha" className="w-full p-6 rounded-2xl bg-slate-50 border-2 border-slate-100 font-black" required />
                   <select value={regProvince} onChange={e => setRegProvince(e.target.value)} className="w-full p-6 rounded-2xl bg-slate-50 border-2 border-slate-100 font-black" required>
                     <option value="">Província</option>
                     {Object.keys(MOZAMBIQUE_DATA).map(p => <option key={p} value={p}>{p}</option>)}
                   </select>
                </div>
                <button type="submit" className="w-full bg-slate-950 text-white font-black py-7 rounded-2xl uppercase tracking-widest text-[11px] shadow-2xl hover:bg-emerald-700 transition">Ativar Conta Permanente</button>
              </form>
            </div>
          </div>
        )}

        {view === 'HOME' && (
          <div className="animate-fadeIn">
            <VipGrid products={products} onProductClick={() => {}} onSellerClick={() => {}} />
            <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {products.map(p => <ProductCardComponent key={p.id} product={p} onClick={() => {}} onSellerClick={() => {}} />)}
            </div>
          </div>
        )}

        {view === 'PROFILE' && currentUser && <UserProfile user={currentUser} onLogout={executeLogout} onOpenChat={() => setView('CHAT')} />}
      </main>
    </div>
  );
};

export default App;
