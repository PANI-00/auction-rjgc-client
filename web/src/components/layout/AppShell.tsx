import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { NavLink, useLocation, useNavigate, Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useLogout } from '../../api/hooks';
import { useKeymap } from '../../hooks/useKeymap';
import { ROUTES } from '../../lib/navigation';
import { usePageTransition } from '../../motion/usePageTransition';
import { useReducedMotion } from '../../motion/useReducedMotion';
import { useSessionStore } from '../../stores/session';
import { useThemeStore, type ThemeName } from '../../stores/theme';
import { showToast } from '../../stores/toast';
import {
  ChevronDown,
  Clock,
  LogOut,
  Moon,
  Search,
  Sun,
  User,
} from '../icons';
import { Kbd } from '../ui/Kbd';
import { PlainButton } from '../ui/PlainButton';
import { ShortcutsDialog } from '../ui/ShortcutsDialog';
import { ToastViewport } from '../ui/Toast';

function navClass({ isActive }: { isActive: boolean }): string {
  return `topnav-link${isActive ? ' is-active' : ''}`;
}

function ThemeButton({
  value,
  current,
  label,
  onSelect,
}: {
  value: ThemeName;
  current: ThemeName;
  label: string;
  onSelect: (theme: ThemeName) => void;
}) {
  const selected = value === current;
  return (
    <PlainButton
      type="button"
      className={`theme-option${selected ? ' is-active' : ''}`}
      aria-label={label}
      aria-pressed={selected}
      onClick={() => onSelect(value)}
    >
      {value === 'a' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
      <span>{label}</span>
    </PlainButton>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const viewer = useSessionStore((state) => state.viewer);
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const logout = useLogout();
  const reducedMotion = useReducedMotion();
  const pageRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleShortcuts = useCallback(() => {
    setShortcutsOpen((open) => !open);
  }, []);
  const closeShortcuts = useCallback(() => {
    setShortcutsOpen(false);
  }, []);

  useKeymap({ onToggleShortcuts: toggleShortcuts, onEscape: closeShortcuts });
  usePageTransition(pageRef, `${location.pathname}${location.search}`);

  useEffect(() => {
    if (location.pathname !== '/') return;
    setSearch(new URLSearchParams(location.search).get('q') ?? '');
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return;
    const handle = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [menuOpen]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const keyword = search.trim();
    navigate(keyword ? `/?q=${encodeURIComponent(keyword)}` : '/');
  };

  const handleLogout = () => {
    setMenuOpen(false);
    logout.mutate(undefined, {
      onSettled: () => {
        useSessionStore.getState().clear();
        queryClient.clear();
        showToast('已退出登录');
        navigate(ROUTES.login);
      },
    });
  };

  return (
    <div className={`app-shell${reducedMotion ? ' is-reduced-motion' : ''}`}>
      <a className="skip-link" href="#main-content">
        跳到主内容
      </a>

      <header className="app-topbar drag-region">
        <div className="topbar-inner">
          <Link className="brand no-drag" to={ROUTES.home} aria-label="落槌 · 返回场次目录">
            <span className="brand-main">落槌</span>
            <span className="brand-line" aria-hidden="true" />
            <span className="brand-sub">PROPERTY AUCTION</span>
          </Link>

          <nav className="topnav no-drag" aria-label="主导航">
            <NavLink to={ROUTES.home} end className={navClass}>
              专场目录
            </NavLink>
            {viewer?.role === 'SELLER' ? (
              <NavLink to={ROUTES.seller} className={navClass}>
                卖方中心
              </NavLink>
            ) : null}
            {viewer?.role === 'REVIEWER' ? (
              <NavLink to={ROUTES.review} className={navClass}>
                审核台
              </NavLink>
            ) : null}
            {viewer ? (
              <NavLink to={ROUTES.me} className={navClass}>
                我的
              </NavLink>
            ) : null}
          </nav>

          <form className="topbar-search no-drag" role="search" onSubmit={submitSearch}>
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="搜索小区、地址或户型"
              aria-label="搜索场次"
              data-keymap-search
            />
            <Kbd className="search-kbd">/</Kbd>
            <PlainButton type="submit" className="search-submit" aria-label="提交搜索">
              <Search size={16} aria-hidden="true" />
            </PlainButton>
          </form>

          <div className="topbar-actions no-drag">
            <div className="theme-switch" role="group" aria-label="主题风格">
              <ThemeButton value="a" current={theme} label="A 拍卖行" onSelect={setTheme} />
              <ThemeButton value="b" current={theme} label="B 市集" onSelect={setTheme} />
            </div>

            {viewer ? (
              <div className="user-menu" ref={menuRef}>
                <PlainButton
                  type="button"
                  className="user-trigger"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((open) => !open)}
                >
                  <User size={16} aria-hidden="true" />
                  <span className="user-name">{viewer.username}</span>
                  <ChevronDown size={16} aria-hidden="true" />
                </PlainButton>
                {menuOpen ? (
                  <div className="user-popover" role="menu">
                    <Link role="menuitem" to={ROUTES.me} onClick={() => setMenuOpen(false)}>
                      <User size={16} aria-hidden="true" />
                      我的
                    </Link>
                    <PlainButton
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      disabled={logout.isPending}
                    >
                      <LogOut size={16} aria-hidden="true" />
                      {logout.isPending ? '退出中…' : '退出登录'}
                    </PlainButton>
                  </div>
                ) : null}
              </div>
            ) : location.pathname === ROUTES.login ? (
              <Link className="topbar-register-text" to={ROUTES.register}>
                注册
              </Link>
            ) : (
              <div className="auth-links">
                <Link className="btn btn-ghost btn-sm" to={ROUTES.login}>
                  登录
                </Link>
                <Link className="btn btn-primary btn-sm" to={ROUTES.register}>
                  注册
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="app-main">
        <div className="page-transition" ref={pageRef}>
          {children}
        </div>
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <span className="footer-brand">落槌</span>
          <span>商品房竞拍 · 公开竞价</span>
          <PlainButton type="button" className="footer-shortcut" onClick={toggleShortcuts}>
            <Kbd>?</Kbd>
            <span>快捷键</span>
          </PlainButton>
          <span className="footer-clock">
            <Clock size={16} aria-hidden="true" />
            北京时间 GMT+8
          </span>
        </div>
      </footer>

      <ShortcutsDialog open={shortcutsOpen} onClose={closeShortcuts} />
      <ToastViewport />
    </div>
  );
}

