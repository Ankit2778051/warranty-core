import { useEffect, useState } from 'react';
import {
  Activity,
  ClipboardCheck,
  FileSpreadsheet,
  FileWarning,
  LogOut,
  Menu,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { ModuleWorkspace } from './components/ModuleWorkspace';
import { RecordDetailDrawer } from './components/RecordDetailDrawer';
import { RecordFormModal } from './components/RecordFormModal';
import { ReviewModal } from './components/ReviewModal';
import { StatusTrackerView } from './components/StatusTrackerView';
import {
  localWarrantyDb,
  resetDemoDatabase,
  type WarrantyDatabaseSnapshot,
} from './db/localWarrantyDb';
import {
  loadStoredSession,
  saveStoredSession,
  type DemoUser,
} from './types/auth';
import {
  MODULE_CONFIGS,
  type ModuleKey,
  type WarrantyRecord,
} from './types/warranty';

type ActiveTab = 'tracker' | ModuleKey;

function WarrantyAppShell() {
  const [currentUser, setCurrentUser] = useState<DemoUser | null>(() => loadStoredSession());
  const [activeTab, setActiveTab] = useState<ActiveTab>('tracker');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');

  const [snapshot, setSnapshot] = useState<WarrantyDatabaseSnapshot>({
    pcrs: [],
    logsheets: [],
    claims: [],
    wcrParts: [],
    deliveryChalans: [],
    statusEvents: [],
  });
  const [dataLoading, setDataLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Form modal state
  const [formOpen, setFormOpen] = useState(false);
  const [formModule, setFormModule] = useState<ModuleKey>('pcr');
  const [editingRecord, setEditingRecord] = useState<WarrantyRecord | null>(null);

  // Detail drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerModule, setDrawerModule] = useState<ModuleKey>('pcr');
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);

  // Review modal state
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewModule, setReviewModule] = useState<ModuleKey>('pcr');
  const [reviewRecord, setReviewRecord] = useState<WarrantyRecord | null>(null);
  const [reviewDecision, setReviewDecision] = useState<'Approved' | 'Rejected'>('Approved');

  useEffect(() => {
    const unsub = localWarrantyDb.subscribe((next) => {
      setSnapshot(next);
      setDataLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleLoginSuccess = (user: DemoUser) => {
    saveStoredSession(user.id);
    setCurrentUser(user);
    setToast(`Signed in as ${user.name} (${user.authoritySummary}).`);
  };

  const handleLogout = () => {
    saveStoredSession(null);
    setCurrentUser(null);
    setDrawerOpen(false);
    setFormOpen(false);
    setReviewOpen(false);
  };

  if (!currentUser) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  const getRecordsByModule = (key: ModuleKey): WarrantyRecord[] => {
    switch (key) {
      case 'pcr':
        return snapshot.pcrs;
      case 'logsheet':
        return snapshot.logsheets;
      case 'claim':
        return snapshot.claims;
      case 'wcrPart':
        return snapshot.wcrParts;
      case 'deliveryChalan':
        return snapshot.deliveryChalans;
    }
  };

  const activeDrawerRecord =
    drawerOpen && selectedRecordId
      ? getRecordsByModule(drawerModule).find((r) => r.id === selectedRecordId) || null
      : null;

  const openCreateModal = (moduleKey: ModuleKey) => {
    if (!currentUser.canCreate) {
      setToast(`${currentUser.name} does not have create authority.`);
      return;
    }
    setFormModule(moduleKey);
    setEditingRecord(null);
    setFormOpen(true);
  };

  const openEditModal = (moduleKey: ModuleKey, record: WarrantyRecord) => {
    if (!currentUser.canEdit) {
      setToast(`${currentUser.name} does not have edit authority.`);
      return;
    }
    setFormModule(moduleKey);
    setEditingRecord(record);
    setFormOpen(true);
  };

  const openViewDrawer = (moduleKey: ModuleKey, record: WarrantyRecord) => {
    setDrawerModule(moduleKey);
    setSelectedRecordId(record.id);
    setDrawerOpen(true);
  };

  const openReviewModal = (
    moduleKey: ModuleKey,
    record: WarrantyRecord,
    decision: 'Approved' | 'Rejected',
  ) => {
    if (!currentUser.canApproveReject) {
      setToast(`${currentUser.name} cannot approve or reject records.`);
      return;
    }
    setReviewModule(moduleKey);
    setReviewRecord(record);
    setReviewDecision(decision);
    setReviewOpen(true);
  };

  const handleResetDemo = async () => {
    await resetDemoDatabase();
    setToast('Local database restored to sample warranty records.');
  };

  const navItems: Array<{
    key: ActiveTab;
    label: string;
    keywords: string;
    icon: typeof Activity;
    count?: number;
  }> = [
    {
      key: 'tracker',
      label: 'Live Tracker',
      keywords: 'overview dashboard status tracker live',
      icon: Activity,
    },
    {
      key: 'pcr',
      label: 'PCR',
      keywords: 'pcr product complaint report',
      icon: FileWarning,
      count: snapshot.pcrs.length,
    },
    {
      key: 'logsheet',
      label: 'Logsheet',
      keywords: 'logsheet inspection technician',
      icon: FileSpreadsheet,
      count: snapshot.logsheets.length,
    },
    {
      key: 'claim',
      label: 'Claim',
      keywords: 'claim warranty amount fault',
      icon: ClipboardCheck,
      count: snapshot.claims.length,
    },
    {
      key: 'wcrPart',
      label: 'WCR Part',
      keywords: 'wcr part replacement return warehouse',
      icon: PackageCheck,
      count: snapshot.wcrParts.length,
    },
    {
      key: 'deliveryChalan',
      label: 'Delivery Chalan',
      keywords: 'delivery chalan challan dispatch logistics',
      icon: Truck,
      count: snapshot.deliveryChalans.length,
    },
  ];

  const filteredNavItems = navItems.filter((item) => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      item.label.toLowerCase().includes(q) || item.keywords.toLowerCase().includes(q)
    );
  });

  const primaryActionModule: ModuleKey = activeTab === 'tracker' ? 'pcr' : activeTab;

  const renderSidebar = (isMobileDrawer: boolean) => {
    const collapsed = !isMobileDrawer && sidebarCollapsed;

    return (
      <div
        className={`flex flex-col h-full bg-emerald-50/90 border-r border-emerald-200/90 transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {/* Sidebar Header with Toggle */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-emerald-200/80 gap-2">
          {!collapsed && (
            <span className="text-lg font-bold tracking-tight text-emerald-950 whitespace-nowrap truncate">
              WarrantyCore
            </span>
          )}

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 text-emerald-900 hover:bg-emerald-100 rounded-lg cursor-pointer ml-auto"
              aria-label="Close side menu"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              title={collapsed ? 'Expand side menu' : 'Collapse side menu'}
              aria-label={collapsed ? 'Expand side menu' : 'Collapse side menu'}
              className={`p-2 text-emerald-900 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer ${
                collapsed ? 'mx-auto' : ''
              }`}
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Side Menu Search */}
        {!collapsed && (
          <div className="p-3 border-b border-emerald-200/70">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-emerald-700/70 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Search menu..."
                aria-label="Search side menu"
                className="w-full pl-8 pr-2.5 py-1.5 text-xs text-emerald-950 placeholder:text-emerald-800/50 bg-white border border-emerald-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </div>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto" aria-label="Warranty modules">
          {filteredNavItems.length === 0 ? (
            <p className="px-3 py-4 text-xs text-emerald-800/70 text-center">
              No matching menu item
            </p>
          ) : (
            filteredNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  title={collapsed ? item.label : undefined}
                  onClick={() => {
                    setActiveTab(item.key);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full min-h-[42px] flex items-center ${
                    collapsed ? 'justify-center px-2' : 'justify-between px-3'
                  } py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-emerald-950/80 hover:bg-emerald-100/80 hover:text-emerald-950'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && typeof item.count === 'number' && (
                    <span
                      className={`font-mono text-xs tabular-nums ml-2 ${
                        active ? 'text-emerald-100' : 'text-emerald-800/60'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </nav>

        {/* Signed-in User & Logout */}
        <div className="p-3 border-t border-emerald-200/80 space-y-2.5">
          <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-2.5'}`}>
            <div
              title={`${currentUser.name} (${currentUser.authoritySummary})`}
              className="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center text-xs font-semibold shrink-0"
            >
              {currentUser.name.slice(0, 1).toUpperCase()}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-emerald-950 truncate">
                  {currentUser.name}
                </p>
                <p className="text-[11px] text-emerald-800/80 truncate">
                  {currentUser.authoritySummary}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Sign out' : undefined}
            className={`w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-950 bg-white border border-emerald-200 rounded-lg hover:bg-emerald-100/70 transition-colors cursor-pointer`}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Collapsible Sidebar */}
      <aside className="hidden lg:block shrink-0">{renderSidebar(false)}</aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="relative z-10">{renderSidebar(true)}</div>
          <div
            className="flex-1 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 text-emerald-900 hover:bg-emerald-50 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={sidebarCollapsed ? 'Expand side menu' : 'Collapse side menu'}
              className="hidden lg:inline-flex p-2 text-emerald-900 hover:bg-emerald-50 rounded-lg cursor-pointer"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
            <div className="text-xs sm:text-sm text-slate-500 truncate">
              <span className="hidden sm:inline">Warranty Operations</span>
              <span className="hidden sm:inline mx-2 text-slate-300">/</span>
              <span className="font-medium text-slate-900">
                {activeTab === 'tracker'
                  ? 'Real-Time Status Tracker'
                  : MODULE_CONFIGS[activeTab].fullTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {currentUser.canCreate ? (
              <button
                type="button"
                onClick={() => openCreateModal(primaryActionModule)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New {MODULE_CONFIGS[primaryActionModule].label}</span>
              </button>
            ) : (
              <span className="text-xs font-medium text-emerald-800 whitespace-nowrap">
                {currentUser.name} · Approver
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeTab === 'tracker' ? (
            <StatusTrackerView
              pcrs={snapshot.pcrs}
              logsheets={snapshot.logsheets}
              claims={snapshot.claims}
              wcrParts={snapshot.wcrParts}
              deliveryChalans={snapshot.deliveryChalans}
              events={snapshot.statusEvents}
              loading={dataLoading}
              currentUser={currentUser}
              onNavigateModule={(key) => setActiveTab(key)}
              onCreateInModule={openCreateModal}
              onViewRecord={openViewDrawer}
              onEditRecord={openEditModal}
              onReviewRecord={openReviewModal}
              onResetDemo={handleResetDemo}
            />
          ) : (
            <ModuleWorkspace
              moduleKey={activeTab}
              records={getRecordsByModule(activeTab)}
              loading={dataLoading}
              currentUser={currentUser}
              onCreate={() => openCreateModal(activeTab)}
              onView={(rec) => openViewDrawer(activeTab, rec)}
              onEdit={(rec) => openEditModal(activeTab, rec)}
              onReview={(rec, decision) => openReviewModal(activeTab, rec, decision)}
              onResetDemo={handleResetDemo}
            />
          )}
        </main>
      </div>

      {/* Create / Edit Modal */}
      <RecordFormModal
        isOpen={formOpen}
        moduleKey={formModule}
        editingRecord={editingRecord}
        currentUser={currentUser}
        pcrs={snapshot.pcrs}
        logsheets={snapshot.logsheets}
        claims={snapshot.claims}
        wcrParts={snapshot.wcrParts}
        onClose={() => setFormOpen(false)}
        onSuccess={(msg) => setToast(msg)}
      />

      {/* Detail Slide-Over Drawer */}
      <RecordDetailDrawer
        isOpen={drawerOpen}
        moduleKey={drawerModule}
        record={activeDrawerRecord}
        events={snapshot.statusEvents}
        currentUser={currentUser}
        onClose={() => setDrawerOpen(false)}
        onEdit={(rec) => {
          setDrawerOpen(false);
          openEditModal(drawerModule, rec);
        }}
        onReview={(rec, decision) => openReviewModal(drawerModule, rec, decision)}
      />

      {/* Approve / Reject Confirmation Modal */}
      <ReviewModal
        isOpen={reviewOpen}
        moduleKey={reviewModule}
        record={reviewRecord}
        decision={reviewDecision}
        currentUser={currentUser}
        onClose={() => setReviewOpen(false)}
        onSuccess={(msg) => setToast(msg)}
      />

      {/* Transient Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 px-4 py-2.5 bg-emerald-950 text-white text-xs font-medium rounded-lg shadow-lg text-center sm:text-left"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WarrantyAppShell />
    </ErrorBoundary>
  );
}
