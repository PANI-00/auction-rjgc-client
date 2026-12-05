import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import type { Role } from '../api/types';
import { errorMessage, ApiError } from '../api/errors';
import { useRegister } from '../api/hooks';
import { Button } from '../components/ui/Button';
import { InlineError } from '../components/ui/InlineError';
import { ROUTES } from '../lib/navigation';
import { validateRegister, type FieldErrors } from '../lib/validation';
import { useSessionStore } from '../stores/session';

export function RegisterPage() {
  const navigate = useNavigate();
  const viewer = useSessionStore((state) => state.viewer);
  const register = useRegister();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('BIDDER');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  if (viewer) return <Navigate to={ROUTES.home} replace />;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setErrors({});

    const validation = validateRegister({ username, password, role });
    if (!validation.ok) {
      setErrors(validation.errors);
      return;
    }

    register.mutate(
      { username: username.trim(), password, role },
      {
        onSuccess: () => {
          navigate(`${ROUTES.login}?registered=1`, { replace: true });
        },
        onError: (mutationError) => {
          if (mutationError instanceof ApiError && mutationError.field) {
            setErrors({ [mutationError.field]: errorMessage(mutationError) });
          } else {
            setFormError(errorMessage(mutationError));
          }
        },
      },
    );
  };

  return (
    <div className="auth-page">
      <section className="auth-aside">
        <span className="eyebrow">落槌 · Join</span>
        <h1>选择你的席位。</h1>
        <p>竞买人参与出价，卖方委托房源。审核员账号由后台统一配置，不开放自助注册。</p>
      </section>

      <section className="auth-card">
        <div className="auth-head">
          <span className="eyebrow">Create account</span>
          <h2>创建账号</h2>
          <p>注册成功后返回登录页，不会自动登录。</p>
        </div>

        <form className="auth-form" onSubmit={submit} noValidate>
          <label className="auth-field">
            <span>用户名</span>
            <input
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              placeholder="3–20 个字符"
              aria-invalid={errors.username ? true : undefined}
            />
          </label>
          <InlineError message={errors.username ?? null} />

          <label className="auth-field">
            <span>密码</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              placeholder="至少 8 个字符"
              aria-invalid={errors.password ? true : undefined}
            />
          </label>
          <InlineError message={errors.password ?? null} />

          <fieldset className="role-fieldset">
            <legend>账号角色</legend>
            <div className="role-options">
              <label className={`role-option${role === 'BIDDER' ? ' is-active' : ''}`}>
                <input
                  type="radio"
                  name="role"
                  value="BIDDER"
                  checked={role === 'BIDDER'}
                  onChange={() => setRole('BIDDER')}
                />
                <strong>竞买人</strong>
                <small>浏览场次、参与出价</small>
              </label>
              <label className={`role-option${role === 'SELLER' ? ' is-active' : ''}`}>
                <input
                  type="radio"
                  name="role"
                  value="SELLER"
                  checked={role === 'SELLER'}
                  onChange={() => setRole('SELLER')}
                />
                <strong>卖方</strong>
                <small>委托房源、查看成交</small>
              </label>
            </div>
          </fieldset>
          <InlineError message={errors.role ?? null} />

          <InlineError message={formError} />

          <Button
            type="submit"
            className="auth-submit"
            loading={register.isPending}
          >
            {register.isPending ? '注册中…' : '注册'}
          </Button>
        </form>

        <p className="auth-switch">
          已有账号？<Link to={ROUTES.login}>返回登录</Link>
        </p>
      </section>
    </div>
  );
}
