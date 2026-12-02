import { ErrorBoundary } from './error-boundary.jsx';
import React, {
  useEffect,
  useState,
  createContext,
  useContext,
  lazy,
  Suspense,
} from 'react';
import { createRoot } from 'react-dom/client';
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Navigate,
  useNavigate,
  useLocation,
  Link,
  Outlet,
} from 'react-router-dom';
import {
  LayoutDashboard,
  Layers,
  Package,
  Boxes,
  ShoppingBag,
  Warehouse,
  Users,
  TicketPercent,
  Star,
  Mail,
  ChartNoAxesCombined,
  Settings as SettingsIcon,
  Menu,
  X,
  LogOut,
  Eye,
  EyeOff,
  Leaf,
  PanelLeftClose,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import { api, Brand, Field, State, Empty } from './shared';
const lazyPage = (loader, name) =>
  lazy(() => loader().then((m) => ({ default: m[name] })));
const CatalogList = lazyPage(
    () => import('./pages/catalog-list/catalog-list'),
    'CatalogList'
  ),
  EditPage = lazyPage(
    () => import('./pages/catalog-editor/catalog-editor'),
    'EditPage'
  );
const Dashboard = lazyPage(
    () => import('./pages/dashboard/dashboard'),
    'Dashboard'
  ),
  Orders = lazyPage(() => import('./pages/orders/orders'), 'Orders'),
  Inventory = lazyPage(
    () => import('./pages/inventory/inventory'),
    'Inventory'
  ),
  Reports = lazyPage(() => import('./pages/reports/reports'), 'Reports');
const Settings = lazyPage(
    () => import('./pages/settings/settings'),
    'Settings'
  ),
  Coupons = lazyPage(() => import('./pages/coupons/coupons'), 'Coupons'),
  Records = lazyPage(() => import('./pages/records/records'), 'Records');
import './base.css';
import './style.css';
import '@fontsource-variable/dm-sans/wght.css';
import './light-theme.css';
const Administrators = lazy(
  () => import('./pages/administrators/administrators')
);
const groups = [
  ['Overview', ['dashboard']],
  ['Catalog', ['categories', 'products', 'combos', 'inventory']],
  [
    'Sales & customers',
    ['orders', 'customers', 'coupons', 'reviews', 'contacts', 'reports'],
  ],
  ['Administration', ['settings', 'administrators']],
];
const Session = createContext(null);
const useSession = () => useContext(Session);
function Provider({ children }) {
  const [user, setUser] = useState(null),
    [ready, setReady] = useState(false),
    [sessionError, setSessionError] = useState(''),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setReady(false);
    setSessionError('');
    api('/auth/admin/me')
      .then((u) => {
        if (live) setUser(u);
      })
      .catch((e) => {
        if (live) {
          setUser(null);
          if (e.status !== 401 && e.status !== 403) setSessionError(e.message);
        }
      })
      .finally(() => {
        if (live) setReady(true);
      });
    return () => {
      live = false;
    };
  }, [attempt]);
  useEffect(() => {
    const expired = () => setUser(null);
    window.addEventListener('bn-admin-expired', expired);
    return () => window.removeEventListener('bn-admin-expired', expired);
  }, []);
  return (
    <Session.Provider
      value={{
        user,
        setUser,
        ready,
        sessionError,
        retrySession: () => setAttempt((n) => n + 1),
      }}
    >
      {children}
    </Session.Provider>
  );
}
function Login() {
  const { user, setUser, ready, sessionError, retrySession } = useSession(),
    nav = useNavigate(),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [show, setShow] = useState(false),
    [err, setErr] = useState(''),
    [busy, setBusy] = useState(false);
  if (!ready) return <State loading />;
  if (sessionError) return <State error={sessionError} retry={retrySession} />;
  if (user) return <Navigate to="/admin/dashboard" replace />;
  return (
    <main className="login-page">
      <section className="login-art">
        <Brand />
        <div className="stack">
          <span className="art-kicker">
            <Leaf size={18} /> BARATHI NUTRITION
          </span>
          <h1>Your store workspace.</h1>
          <p>Manage your products, check stock and prepare customer orders.</p>
        </div>
        <small>Private store administration</small>
      </section>
      <section className="login-form">
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            setBusy(true);
            setErr('');
            try {
              setUser(
                await api('/auth/admin/login', {
                  method: 'POST',
                  body: { email, password },
                })
              );
              nav('/admin/dashboard', { replace: true });
            } catch (e) {
              setErr(e.message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <Brand />
          <div className="eyebrow">Secure admin access</div>
          <h1>Sign in</h1>
          <p>Enter your administrator credentials to continue.</p>
          <Field
            label="Email address"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Field label="Password">
            <div className="password">
              <input
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                className="icon-btn"
                type="button"
                aria-label="Toggle password visibility"
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </Field>
          {err && <div className="error-box">{err}</div>}
          <button className="btn" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in to admin'}
          </button>
          <small>Authorized administrators only.</small>
        </form>
      </section>
    </main>
  );
}
const navItems = [
  [LayoutDashboard, 'Dashboard', 'dashboard'],
  [Layers, 'Categories', 'categories'],
  [Package, 'Products', 'products'],
  [Boxes, 'Combo packs', 'combos'],
  [ShoppingBag, 'Orders', 'orders'],
  [Warehouse, 'Inventory', 'inventory'],
  [Users, 'Customers', 'customers'],
  [TicketPercent, 'Coupons', 'coupons'],
  [Star, 'Reviews', 'reviews'],
  [Mail, 'Enquiries', 'contacts'],
  [ChartNoAxesCombined, 'Reports', 'reports'],
  [SettingsIcon, 'Store settings', 'settings'],
  [ShieldCheck, 'Administrators', 'administrators'],
];
function Layout() {
  const { user, ready, setUser, sessionError, retrySession } = useSession(),
    [open, setOpen] = useState(false),
    [collapsed, setCollapsed] = useState(false),
    [err, setErr] = useState(''),
    [signingOut, setSigningOut] = useState(false),
    loc = useLocation(),
    nav = useNavigate();
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  if (!ready) return <State loading />;
  if (sessionError) return <State error={sessionError} retry={retrySession} />;
  if (!user) return <Navigate to="/admin/login" replace />;
  const current =
    navItems.find((x) => loc.pathname.startsWith('/admin/' + x[2]))?.[1] ||
    'Admin';
  return (
    <div className={'shell ' + (collapsed ? 'collapsed' : '')}>
      <button
        className={'overlay ' + (open ? 'visible' : '')}
        aria-label="Close navigation"
        onClick={() => setOpen(false)}
      />
      <aside className={'sidebar ' + (open ? 'open' : '')}>
        <Link to="/admin/dashboard">
          <Brand />
        </Link>
        <div className="workspace">ADMIN WORKSPACE</div>
        <nav aria-label="Admin navigation">
          {groups.map(([heading, paths]) => (
            <div className="nav-group" key={heading}>
              <div className="nav-group-title">{heading}</div>
              {navItems
                .filter((x) => paths.includes(x[2]))
                .sort((a, b) => paths.indexOf(a[2]) - paths.indexOf(b[2]))
                .map(([Icon, label, route]) => (
                  <NavLink key={route} to={'/admin/' + route} title={label}>
                    <Icon size={19} />
                    <span>{label}</span>
                  </NavLink>
                ))}
            </div>
          ))}
        </nav>
        <div className="side-bottom">
          <small>{user.email}</small>
          <button
            disabled={signingOut}
            onClick={async () => {
              if (signingOut) return;
              setSigningOut(true);
              try {
                await api('/auth/admin/logout', { method: 'POST' });
                setUser(null);
                nav('/admin/login');
              } catch (e) {
                setErr(e.message);
              } finally {
                setSigningOut(false);
              }
            }}
          >
            <LogOut size={19} />
            <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
          </button>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="topbar">
          <div className="row">
            <button
              className="icon-btn mobile-toggle"
              aria-label="Open navigation"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <Menu />
            </button>
            <button
              className="icon-btn desktop-toggle"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              onClick={() => setCollapsed(!collapsed)}
            >
              <PanelLeftClose size={22} />
            </button>
            <span className="top-crumb">
              Barathi Nutrition / <b>{current}</b>
            </span>
          </div>
          <div className="row">
            <div className="avatar">{user.name?.[0] || 'A'}</div>
            <div className="admin-name">
              <b>{user.name}</b>
              <small>Administrator</small>
            </div>
          </div>
        </header>
        <main className="main-content" id="admin-main">
          {err && <div className="error-box">{err}</div>}
          <Suspense fallback={<State loading />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/admin/login" element={<Login />} />
      <Route path="/admin" element={<Layout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        {['categories', 'products', 'combos'].map((t) => (
          <React.Fragment key={t}>
            <Route path={t} element={<CatalogList key={t} type={t} />} />
            <Route path={t + '/:id'} element={<EditPage key={t} type={t} />} />
          </React.Fragment>
        ))}
        <Route path="orders" element={<Orders />} />
        <Route path="inventory" element={<Inventory />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
        <Route path="administrators" element={<Administrators />} />
        <Route path="coupons" element={<Coupons />} />
        {['customers', 'contacts', 'reviews'].map((t) => (
          <Route key={t} path={t} element={<Records key={t} type={t} />} />
        ))}
        <Route path="*" element={<Empty title="Page not found" />} />
      </Route>
      <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
    </Routes>
  );
}
createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <BrowserRouter>
      <Provider>
        <App />
      </Provider>
    </BrowserRouter>
  </ErrorBoundary>
);
