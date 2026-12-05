import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useLogin, queryKeys } from '../api/hooks';
import { errorMessage } from '../api/errors';
import { Button } from '../components/ui/Button';
import { Chip } from '../components/ui/Chip';
import { InlineError } from '../components/ui/InlineError';
import { Surface } from '../components/ui/Surface';
import { ROUTES, safeReturnUrl } from '../lib/navigation';
import { useSessionStore } from '../stores/session';

const DEMO_ACCOUNTS = [
  { username: 'buyer_a', label: '竞买人' },
  { username: 'seller_demo', label: '卖方' },
  { username: 'reviewer_demo', label: '审核员' },
] as const;

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const viewer = useSessionStore((state) => state.viewer);
  const login = useLogin();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const returnUrl = safeReturnUrl(searchParams.get('returnUrl'));
  const registered = searchParams.get('registered') === '1';

  if (viewer) return <Navigate to={returnUrl} replace />;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError('请输入用户名和密码');
      return;
    }

    login.mutate(
      { username: username.trim(), password },
      {
        onSuccess: (data) => {
          useSessionStore.getState().setViewer(data);
          queryClient.setQueryData(queryKeys.session, data);
          navigate(returnUrl, { replace: true });
        },
        onError: (mutationError) => {
          setError(errorMessage(mutationError));
        },
      },
    );
  };

  return (
    <div className="auth-page">
      <section className="auth-aside">
        <div className="auth-collage" aria-hidden="true">
          <figure className="collage-panel panel-1">
            <img src="/assets/img/lot-04.jpg" alt="" />
          </figure>
          <figure className="collage-panel panel-2">
            <img src="/assets/img/lot-02.jpg" alt="" />
          </figure>
          <figure className="collage-panel panel-3">
            <img src="/assets/img/lot-05.jpg" alt="" />
          </figure>
        </div>
        <div className="auth-aside-shade" aria-hidden="true" />
        <span className="eyebrow">落槌 · Property Auction</span>
        <h1>每一锤，都落在值得的价格上。</h1>
        <p>公开竞价、实时领先、透明成交。登录后即可查看本期拍品并参与竞拍。</p>
      </section>

      <Surface className="auth-card">
        <div className="auth-card-collage" aria-hidden="true">
          <img src="/assets/img/lot-01.jpg" alt="" />
          <img src="/assets/img/lot-06.jpg" alt="" />
          <img src="/assets/img/hero.jpg" alt="" />
        </div>
        <div className="auth-head">
          <span className="eyebrow">Sign in</span>
          <h2>欢迎回来</h2>
          <p>使用你的账号进入落槌。</p>
        </div>

        {registered ? (
          <p className="auth-success" role="status">
            注册成功，请登录。
          </p>
        ) : null}

        <form className="auth-form" onSubmit={submit} noValidate>
          <label className="auth-field">
            <span>用户名</span>
            <input
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              placeholder="请输入用户名"
            />
          </label>
          <label className="auth-field">
            <span>密码</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="请输入密码"
            />
          </label>

          <InlineError message={error} />

          <Button
            type="submit"
            block
            loading={login.isPending}
            className="auth-submit"
          >
            {login.isPending ? '登录中…' : '登录'}
          </Button>
        </form>

        <div className="demo-accounts">
          <div className="demo-head">
            <span>演示账号</span>
            <small>密码均为 demo-password</small>
          </div>
          <div className="demo-list">
            {DEMO_ACCOUNTS.map((account) => (
              <Chip
                key={account.username}
                className="demo-chip"
                onClick={() => {
                  setUsername(account.username);
                  setPassword('demo-password');
                  setError(null);
                }}
              >
                <strong>{account.label}</strong>
                <span>{account.username}</span>
              </Chip>
            ))}
          </div>
        </div>

        <p className="auth-switch">
          还没有账号？<Link to={ROUTES.register}>注册竞买人或卖方</Link>
        </p>
      </Surface>
    </div>
  );
}
