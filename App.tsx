import React, { useState, useEffect, useRef } from 'react';
import { Receipt, ReceiptType, TransactionType, Status, Employee, Timesheet, UserRole } from './types';
import { v4 as uuidv4 } from 'uuid';
import Dashboard from './components/Dashboard';
import ReceiptForm from './components/ReceiptForm';
import ReceiptList from './components/ReceiptList';
import SmartEntry from './components/SmartEntry';
import EmployeeManager from './components/EmployeeManager';
import TimesheetManager from './components/TimesheetManager';
import SummaryReport from './components/SummaryReport';
import InstallPrompt from './components/InstallPrompt';
import Login from './components/Login';
import { saveToCloud, loadFromCloud } from './services/firebase';
import { LayoutDashboard, ListPlus, FileText, Menu, X, Download, Trash2, Save, Upload, Wifi, WifiOff, Database, Info, Users, CalendarClock, HardDrive, LogOut, Shield, TrendingUp, Sun, Moon, PieChart, Cloud, CloudDownload, CloudUpload, Loader2 } from 'lucide-react';

const STORAGE_KEY = 'gestor_notas_db_v1';
const EMPLOYEE_STORAGE_KEY = 'gestor_notas_employees_v1';
const BALANCE_STORAGE_KEY = 'gestor_notas_balance_v1';
const TIMESHEET_STORAGE_KEY = 'gestor_notas_timesheets_v1';
const THEME_STORAGE_KEY = 'gestor_notas_theme_v1';

const App: React.FC = () => {
  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<UserRole>('guest');

  // App State
  const [activeTab, setActiveTab] = useState<'dashboard' | 'list' | 'add' | 'employees' | 'timesheet' | 'summary'>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [dbStatus, setDbStatus] = useState<'saved' | 'saving'>('saved');
  const [cloudStatus, setCloudStatus] = useState<'idle' | 'loading'>('idle');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editingReceipt, setEditingReceipt] = useState<Receipt | null>(null);
  const [formInitialData, setFormInitialData] = useState<Partial<Receipt> | undefined>(undefined);
  const [initialListFilter, setInitialListFilter] = useState<string | undefined>(undefined);
  
  // Theme State
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem(THEME_STORAGE_KEY) as 'light' | 'dark') || 'light';
  });

  // Apply Theme Effect
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };
  
  // Network Status Listener
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Initialize state from LocalStorage
  const [receipts, setReceipts] = useState<Receipt[]>(() => {
    try {
      const savedData = localStorage.getItem(STORAGE_KEY);
      if (savedData) {
        return JSON.parse(savedData);
      }
    } catch (error) {
      console.error("Erro ao carregar dados do cache local:", error);
    }
    return [];
  });

  const [employees, setEmployees] = useState<Employee[]>(() => {
    try {
      const saved = localStorage.getItem(EMPLOYEE_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      return [];
    }
  });

  const [startingBalance, setStartingBalance] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(BALANCE_STORAGE_KEY);
      return saved ? parseFloat(saved) : 0;
    } catch (error) {
      return 0;
    }
  });

  const [timesheets, setTimesheets] = useState<Timesheet[]>(() => {
    try {
      const saved = localStorage.getItem(TIMESHEET_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      return [];
    }
  });

  // Persist Data & Update Status
  useEffect(() => {
    setDbStatus('saving');
    localStorage.setItem(STORAGE_KEY, JSON.stringify(receipts));
    const timer = setTimeout(() => setDbStatus('saved'), 500);
    return () => clearTimeout(timer);
  }, [receipts]);

  useEffect(() => {
    setDbStatus('saving');
    localStorage.setItem(EMPLOYEE_STORAGE_KEY, JSON.stringify(employees));
    const timer = setTimeout(() => setDbStatus('saved'), 500);
    return () => clearTimeout(timer);
  }, [employees]);

  useEffect(() => {
    setDbStatus('saving');
    localStorage.setItem(BALANCE_STORAGE_KEY, startingBalance.toString());
    const timer = setTimeout(() => setDbStatus('saved'), 500);
    return () => clearTimeout(timer);
  }, [startingBalance]);

  useEffect(() => {
    setDbStatus('saving');
    localStorage.setItem(TIMESHEET_STORAGE_KEY, JSON.stringify(timesheets));
    const timer = setTimeout(() => setDbStatus('saved'), 500);
    return () => clearTimeout(timer);
  }, [timesheets]);

  // Auth Handlers
  const handleLogin = (role: UserRole) => {
    setUserRole(role);
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUserRole('guest');
    setActiveTab('dashboard');
  };

  // Data Handlers
  const addReceipt = (data: Omit<Receipt, 'id'>) => {
    if (userRole === 'guest') return;
    let newId;
    try {
      newId = uuidv4();
    } catch (e) {
      newId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString() + Math.random().toString(36).substring(2);
    }

    const newReceipt: Receipt = { ...data, id: newId || Date.now().toString() };
    setReceipts(prev => [newReceipt, ...prev]);
    setActiveTab('list');
    setFormInitialData(undefined);
  };

  const updateReceipt = (id: string, data: Omit<Receipt, 'id'>) => {
    if (userRole === 'guest') return;
    setReceipts(prev => prev.map(r => r.id === id ? { ...data, id } : r));
    setEditingReceipt(null);
    setFormInitialData(undefined);
    setActiveTab('list');
  };

  const startEditing = (receipt: Receipt) => {
    if (userRole === 'guest') {
      alert('Modo Convidado: Apenas leitura.');
      return;
    }
    setEditingReceipt(receipt);
    setFormInitialData(undefined);
    setActiveTab('add');
  };

  const startAdvance = (employeeName: string) => {
    if (userRole === 'guest') return;
    setEditingReceipt(null);
    setFormInitialData({
      person: employeeName,
      category: ReceiptType.LOGISTICA,
      description: 'Verba Logística / Adiantamento',
      transactionType: TransactionType.SAIDA
    });
    setActiveTab('add');
  };

  const viewEmployeeStatement = (employeeName: string) => {
    setInitialListFilter(employeeName);
    setActiveTab('list');
  };

  const deleteReceipt = (id: string) => {
    if (userRole === 'guest') return;
    setReceipts(prev => prev.filter(r => r.id !== id));
  };

  const toggleStatus = (id: string) => {
    if (userRole === 'guest') return;
    setReceipts(prev => prev.map(r => {
      if (r.id === id) {
        return {
          ...r,
          status: r.status === Status.PAGO ? Status.PENDENTE : Status.PAGO
        };
      }
      return r;
    }));
  };

  const addEmployee = (employee: Employee) => {
    if (userRole === 'guest') return;
    setEmployees(prev => [...prev, employee]);
  };

  const removeEmployee = (id: string) => {
    if (userRole === 'guest') return;
    setEmployees(prev => prev.filter(e => e.id !== id));
  };

  const saveTimesheet = (timesheet: Timesheet) => {
    if (userRole === 'guest') {
      alert('Modo Convidado: Apenas leitura.');
      return;
    }
    setTimesheets(prev => {
      const exists = prev.findIndex(t => t.id === timesheet.id);
      if (exists >= 0) {
        const updated = [...prev];
        updated[exists] = timesheet;
        return updated;
      }
      return [...prev, timesheet];
    });
  };

  const deleteTimesheet = (id: string) => {
    if (userRole === 'guest') return;
    setTimesheets(prev => prev.filter(t => t.id !== id));
  };

  const updateStartingBalance = (val: number) => {
    if (userRole === 'guest') return;
    setStartingBalance(val);
  };

  // --- CLOUD SYNC FEATURES ---

  const handleCloudUpload = async () => {
    if (userRole === 'guest') {
      alert("Apenas Admins podem salvar na nuvem.");
      return;
    }
    if (!navigator.onLine) {
      alert("Sem conexão com a internet.");
      return;
    }
    
    if(!window.confirm("ATENÇÃO: Isso irá SUBSTITUIR os dados que estão na nuvem pelos dados que estão neste dispositivo.\n\nDeseja continuar?")) return;

    setCloudStatus('loading');
    try {
      const data = {
        receipts,
        employees,
        startingBalance,
        timesheets,
        version: 5,
        updatedAt: new Date().toISOString()
      };
      await saveToCloud(data);
      alert("Dados enviados e salvos na nuvem com sucesso!");
    } catch (error) {
      alert("Erro ao salvar na nuvem. Verifique sua conexão e tente novamente.");
    } finally {
      setCloudStatus('idle');
    }
  };

  const handleCloudDownload = async () => {
     if (!navigator.onLine) {
      alert("Sem conexão com a internet.");
      return;
    }
    
    if(!window.confirm("ATENÇÃO: Isso irá APAGAR os dados deste dispositivo e substituí-los pelos dados da nuvem.\n\nDeseja continuar?")) return;

    setCloudStatus('loading');
    try {
      const data = await loadFromCloud();
      if (data) {
        if (data.receipts) setReceipts(data.receipts);
        if (data.employees) setEmployees(data.employees);
        if (data.startingBalance !== undefined) setStartingBalance(data.startingBalance);
        if (data.timesheets) setTimesheets(data.timesheets);
        alert(`Dados baixados com sucesso! Última atualização da nuvem: ${new Date(data.updatedAt || Date.now()).toLocaleString()}`);
      } else {
        alert("Nenhum dado encontrado na nuvem para importar.");
      }
    } catch (error) {
      alert("Erro ao baixar da nuvem. Verifique sua conexão.");
    } finally {
      setCloudStatus('idle');
    }
  };

  // --- LOCAL BACKUP & DATA MANAGEMENT FEATURES ---

  const exportBackup = () => {
    const backupData = {
      receipts,
      employees,
      startingBalance,
      timesheets,
      version: 5,
      date: new Date().toISOString()
    };
    const dataStr = JSON.stringify(backupData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `BACKUP_GESTOR_EURO_V5_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const triggerImport = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const parsedData = JSON.parse(content);
        
        let newReceipts = [];
        let newEmployees = [];
        let newTimesheets = [];
        let newBalance = 0;

        if (parsedData.version >= 2) {
          newReceipts = parsedData.receipts || [];
          newEmployees = parsedData.employees || [];
          newBalance = parsedData.startingBalance || 0;
          newTimesheets = parsedData.timesheets || [];
        } else if (Array.isArray(parsedData)) {
          newReceipts = parsedData;
        }

        if (window.confirm(`Deseja carregar:\n- ${newReceipts.length} notas\n- ${newEmployees.length} cadastros\n- ${newTimesheets.length} folhas de ponto\n\nATENÇÃO: Isso substituirá os dados atuais.`)) {
          setReceipts(newReceipts);
          if (newEmployees.length > 0) setEmployees(newEmployees);
          setStartingBalance(newBalance);
          setTimesheets(newTimesheets);
          alert('Dados carregados com sucesso!');
        }
      } catch (err) {
        console.error(err);
        alert('Erro ao ler o arquivo. Certifique-se de que é um arquivo JSON válido.');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const exportToCSV = () => {
    const headers = [
      'Data',
      'Pessoa/Empresa',
      'Descrição',
      'Local da Compra',
      'Categoria',
      'Tipo',
      'Status',
      'Valor (EUR)',
      'Valor Disponibilizado (Logística)',
      'Observações'
    ];

    const fmtStr = (str: string | undefined) => {
      if (!str) return '';
      return `"${str.replace(/"/g, '""').replace(/(\r\n|\n|\r)/gm, " ")}"`;
    };

    const fmtNum = (num: number | undefined) => {
      if (num === undefined || num === null) return '0,00';
      return `"${num.toFixed(2).replace('.', ',')}"`;
    };

    const rows = receipts.map(r => {
      const dateParts = r.date.split('-');
      const dateFormatted = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;
      const obs = r.missingDoc ? '[PENDENTE DE FATURA]' : '';

      return [
        dateFormatted,
        fmtStr(r.person),
        fmtStr(r.description),
        fmtStr(r.purchaseLocation),
        fmtStr(r.category),
        fmtStr(r.transactionType),
        fmtStr(r.status),
        fmtNum(r.amount),
        fmtNum(r.providedAmount),
        fmtStr(obs)
      ].join(';'); 
    });

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Relatorio_Financeiro_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const clearAllData = () => {
    if (userRole === 'guest') {
      alert('Acesso negado.');
      return;
    }
    if (window.confirm('ATENÇÃO: Isso apagará TODOS os dados (Notas, Cadastros, Ponto e Saldo). Deseja continuar?')) {
      setReceipts([]);
      setEmployees([]);
      setTimesheets([]);
      setStartingBalance(0);
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(EMPLOYEE_STORAGE_KEY);
      localStorage.removeItem(BALANCE_STORAGE_KEY);
      localStorage.removeItem(TIMESHEET_STORAGE_KEY);
    }
  };

  const NavItem = ({ id, label, icon: Icon }: { id: typeof activeTab, label: string, icon: any }) => (
    <button
      onClick={() => {
        setActiveTab(id);
        setIsMobileMenuOpen(false);
        if (id === 'list') {
          setInitialListFilter(undefined);
        }
        if (id !== 'add') {
          setEditingReceipt(null);
          setFormInitialData(undefined);
        }
      }}
      className={`flex items-center gap-3 w-full px-4 py-3 rounded-lg transition-all duration-200 ${
        activeTab === id 
          ? 'bg-indigo-600 text-white shadow-md' 
          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
      }`}
    >
      <span className="flex items-center justify-center">
         <Icon size={20} />
      </span>
      <span className="font-medium">{label}</span>
    </button>
  );

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col md:flex-row text-slate-900 dark:text-slate-100 transition-colors duration-300">
      <InstallPrompt />
      <input 
        type="file" 
        ref={fileInputRef} 
        style={{ display: 'none' }} 
        accept=".json" 
        onChange={handleImportFile}
      />

      {/* Mobile Header */}
      <div className="md:hidden bg-white dark:bg-slate-800 p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center sticky top-0 z-20">
        <div className="flex items-center gap-2">
            <TrendingUp className="text-indigo-600 dark:text-indigo-400" size={24} />
            <h1 className="text-xl font-bold text-indigo-700 dark:text-indigo-400">Gestão Financeira</h1>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={toggleTheme} 
            className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          </button>
          {isOffline && <WifiOff size={18} className="text-slate-400" />}
          <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-slate-600 dark:text-slate-300">
            {isMobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {/* Sidebar / Navigation */}
      <aside className={`
        fixed inset-y-0 left-0 z-10 w-72 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 transform transition-transform duration-300 ease-in-out flex flex-col
        md:translate-x-0 md:static md:h-screen
        ${isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}
      `}>
        <div className="p-6 border-b border-slate-100 dark:border-slate-700 hidden md:block">
           <div className="flex flex-col items-start gap-4">
             <div className="flex items-center gap-3 px-2">
                <div className="p-2 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg text-indigo-600 dark:text-indigo-400">
                  <TrendingUp size={28} />
                </div>
                <div>
                   <h1 className="text-lg font-bold text-slate-800 dark:text-white uppercase leading-none">Gestão</h1>
                   <h1 className="text-lg font-bold text-slate-800 dark:text-white uppercase leading-none">Financeira</h1>
                </div>
             </div>
             
             <div className="flex flex-col w-full gap-1 mt-2 px-2">
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-semibold text-slate-400">STATUS DO SISTEMA</span>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={toggleTheme} 
                      className="p-1 rounded-full text-slate-400 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                      title={theme === 'light' ? "Mudar para Modo Escuro" : "Mudar para Modo Claro"}
                    >
                      {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
                    </button>
                    {isOffline ? (
                    <span title="Modo Offline">
                        <WifiOff className="text-red-400" size={16} />
                    </span>
                    ) : (
                    <span title="Online">
                        <Wifi className="text-green-500" size={16} />
                    </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 mt-1">
                  {userRole === 'admin' ? <Shield size={12} className="text-indigo-600 dark:text-indigo-400" /> : <Info size={12} className="text-amber-500" />}
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium capitalize">
                    Logado como: {userRole === 'admin' ? 'Administrador' : 'Convidado'}
                  </span>
                </div>
             </div>
           </div>
        </div>
        
        <nav className="p-4 space-y-2 flex-1 overflow-y-auto">
          <NavItem id="dashboard" label="Visão Geral" icon={LayoutDashboard} />
          {userRole === 'admin' && (
            <NavItem id="add" label={editingReceipt ? "Editar Nota" : "Nova Nota"} icon={ListPlus} />
          )}
          <NavItem id="list" label="Todas as Notas" icon={FileText} />
          <NavItem id="summary" label="Relatórios" icon={PieChart} />
          <NavItem id="employees" label="Funcionários" icon={Users} />
          <NavItem id="timesheet" label="Folha de Ponto" icon={CalendarClock} />
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-700 space-y-2 bg-slate-50 dark:bg-slate-800/50">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 pl-2 flex items-center gap-1">
            <Cloud size={12} />
            Nuvem & Sincronização
          </div>
          
          <button 
             onClick={handleCloudUpload}
             disabled={cloudStatus === 'loading' || isOffline || userRole === 'guest'}
             className="flex items-center gap-3 w-full px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all rounded-lg text-sm font-medium"
             title={userRole === 'guest' ? "Desabilitado para convidados" : "Enviar dados atuais para a nuvem (Sobrescrever)"}
          >
             <span className="flex items-center justify-center">
                {cloudStatus === 'loading' ? <Loader2 size={18} className="animate-spin"/> : <CloudUpload size={18} />}
             </span>
             Salvar na Nuvem
          </button>
          
          <button 
             onClick={handleCloudDownload}
             disabled={cloudStatus === 'loading' || isOffline}
             className="flex items-center gap-3 w-full px-4 py-2 bg-white dark:bg-slate-700 border border-indigo-200 dark:border-slate-600 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all rounded-lg text-sm font-medium"
             title="Baixar dados da nuvem para este dispositivo"
          >
             <span className="flex items-center justify-center">
                {cloudStatus === 'loading' ? <Loader2 size={18} className="animate-spin"/> : <CloudDownload size={18} />}
             </span>
             Baixar da Nuvem
          </button>

          <div className="h-px bg-slate-200 dark:bg-slate-700 my-2"></div>
          
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 pl-2 flex items-center gap-1">
            <Database size={12} />
            Dados Locais
          </div>

          <button 
            onClick={exportBackup}
            className="flex items-center gap-3 w-full px-4 py-2 bg-slate-700 dark:bg-slate-600 text-white hover:bg-slate-800 dark:hover:bg-slate-500 transition-all rounded-lg text-sm font-medium"
            title="Salvar arquivo de dados para backup"
          >
            <span className="flex items-center justify-center"><Save size={18} /></span>
            Salvar Backup
          </button>

          <button 
            onClick={triggerImport}
            className="flex items-center gap-3 w-full px-4 py-2 bg-slate-700 dark:bg-slate-600 text-white hover:bg-slate-800 dark:hover:bg-slate-500 transition-all rounded-lg text-sm font-medium"
          >
            <span className="flex items-center justify-center"><Upload size={18} /></span>
            Abrir Backup
          </button>

          <button 
            onClick={exportToCSV}
            className="flex items-center gap-3 w-full px-4 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 transition-all rounded-lg text-sm mt-2"
          >
            <span className="flex items-center justify-center"><Download size={18} /></span>
            Exportar CSV
          </button>
          
          {userRole === 'admin' && (
            <button 
              onClick={clearAllData}
              className="flex items-center gap-3 w-full px-4 py-2 text-slate-500 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 transition-all rounded-lg text-sm"
            >
              <span className="flex items-center justify-center"><Trash2 size={18} /></span>
              Limpar Tudo
            </button>
          )}

          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all rounded-lg text-sm mt-2"
          >
            <span className="flex items-center justify-center"><LogOut size={18} /></span>
            Sair
          </button>
          
          <div className="mt-2 p-3 bg-slate-100 dark:bg-slate-700/50 rounded-lg flex items-center justify-center gap-2">
            <HardDrive size={14} className={dbStatus === 'saving' ? 'text-amber-500 animate-pulse' : 'text-green-500'} />
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
               {dbStatus === 'saving' ? 'Salvando...' : 'Salvo no Navegador'}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto max-h-screen">
        <div className="max-w-6xl mx-auto">
          
          {activeTab === 'dashboard' && (
            <Dashboard 
                receipts={receipts} 
                startingBalance={startingBalance}
                onUpdateBalance={updateStartingBalance}
                onViewExtract={() => setActiveTab('list')}
            />
          )}

          {activeTab === 'add' && userRole === 'admin' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex items-center justify-between">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white">
                    {editingReceipt ? 'Editando Lançamento' : 'Adicionar Nota'}
                 </h2>
                 {editingReceipt && (
                    <button 
                        onClick={() => { setEditingReceipt(null); setActiveTab('list'); }}
                        className="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white underline"
                    >
                        Voltar para lista
                    </button>
                 )}
              </div>
              
              {!editingReceipt && !formInitialData && (
                  <>
                    <SmartEntry onParsed={(data) => addReceipt(data)} isOffline={isOffline} />
                    <div className="relative flex py-2 items-center">
                        <div className="flex-grow border-t border-slate-200 dark:border-slate-700"></div>
                        <span className="flex-shrink-0 mx-4 text-slate-400 text-sm">ou preencha manualmente</span>
                        <div className="flex-grow border-t border-slate-200 dark:border-slate-700"></div>
                    </div>
                  </>
              )}
              
              <ReceiptForm 
                onAddReceipt={addReceipt} 
                onUpdateReceipt={updateReceipt}
                onCancel={() => {
                    setEditingReceipt(null);
                    setFormInitialData(undefined);
                    setActiveTab('list');
                }}
                employees={employees}
                editingReceipt={editingReceipt}
                userRole={userRole}
                initialData={formInitialData}
              />
            </div>
          )}

          {activeTab === 'list' && (
            <div className="space-y-6 animate-fade-in">
               <div className="flex items-center justify-between">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Histórico de Notas</h2>
               </div>
               <ReceiptList 
                receipts={receipts} 
                employees={employees}
                onDelete={deleteReceipt}
                onToggleStatus={toggleStatus}
                onEdit={startEditing}
                userRole={userRole}
                initialFilter={initialListFilter}
              />
            </div>
          )}

          {activeTab === 'summary' && (
            <SummaryReport receipts={receipts} />
          )}

          {activeTab === 'employees' && (
            <EmployeeManager 
                employees={employees}
                receipts={receipts}
                onAdd={addEmployee}
                onRemove={removeEmployee}
                onAddBalance={startAdvance}
                onViewStatement={viewEmployeeStatement}
                userRole={userRole}
            />
          )}

          {activeTab === 'timesheet' && (
            <TimesheetManager 
              employees={employees}
              timesheets={timesheets}
              onSave={saveTimesheet}
              onDelete={deleteTimesheet}
              userRole={userRole}
            />
          )}

        </div>
      </main>

      {/* Overlay for mobile menu */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-0 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        ></div>
      )}
    </div>
  );
};

export default App;