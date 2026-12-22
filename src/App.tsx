import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, isConfigured } from './supabase'
import { toggleTheme } from './theme'

const MODULES = [
  { icon: '👥', title: '成员管理', desc: '添加家人、分配角色、维护资料。', tone: 'var(--accent-soft)' },
  { icon: '🏅', title: '积分规则', desc: '设定获取与兑换规则，维护秩序。', tone: 'var(--gold-soft)' },
  { icon: '🎁', title: '商城配置', desc: '上架可兑换的心意与小礼物。', tone: 'var(--jade-soft)' },
  { icon: '🔐', title: '权限设置', desc: '管理谁能进入 admin 与成员空间。', tone: 'var(--accent-soft)' },
  { icon: '🗓️', title: '日程与计划', desc: '统筹家庭日程、会议与安排。', tone: 'var(--gold-soft)' },
  { icon: '💾', title: '数据备份', desc: '定期导出，守住家的记忆。', tone: 'var(--jade-soft)' },
]

function Header({ session }: { session: Session | null }) {
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <a className="brand" href="https://boyajv.github.io/">
          <span className="brand-mark">博</span>
          <span className="brand-name">博雅居<span className="brand-sub">ADMIN CONSOLE</span></span>
        </a>
        <div className="header-actions">
          <a className="nav-link" href="https://boyajv.github.io/">返回门户</a>
          {session && <span className="nav-link">{session.user.email}</span>}
          <button className="icon-btn" onClick={toggleTheme} aria-label="切换深浅色">◐</button>
        </div>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <span>博雅居 · 管理后台</span>
        <span>仅家庭成员管理员可进入</span>
      </div>
    </footer>
  )
}

function AuthCard() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(error.message)
    setBusy(false)
  }

  return (
    <div className="card auth-card">
      <h2>管理员登录</h2>
      <p className="hint">此空间仅限管理员，请使用管理员账号登录。</p>
      {error && <div className="err">{error}</div>}
      <form onSubmit={submit}>
        <div className="field">
          <label htmlFor="email">邮箱</label>
          <input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="password">密码</label>
          <input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" />
        </div>
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? '请稍候…' : '登录'}</button>
      </form>
    </div>
  )
}

function ModuleGrid() {
  return (
    <div className="grid">
      {MODULES.map(m => (
        <div className="tile" key={m.title}>
          <div className="ico" style={{ background: m.tone }}>{m.icon}</div>
          <h3>{m.title}</h3>
          <p>{m.desc}</p>
          <span className="soon">即将开放</span>
        </div>
      ))}
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState<string | null>(null)
  const [roleChecked, setRoleChecked] = useState(false)

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); setRoleChecked(false) })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!supabase || !session) return
    supabase.from('profiles').select('role').eq('id', session.user.id).maybeSingle()
      .then(({ data }) => { setRole((data as { role?: string } | null)?.role ?? null); setRoleChecked(true) })
  }, [session])

  async function signOut() { await supabase?.auth.signOut() }

  const email = session?.user.email ?? ''
  const isAdmin = role === 'admin'
  const noTable = isConfigured && session && roleChecked && role === null

  return (
    <>
      <Header session={session} />
      <main>
        <section className="sub-hero">
          <div className="wrap">
            <span className="eyebrow">Admin Console · 管理后台</span>
            <h1>家的运营中枢</h1>
            <p>配置成员与权限、维护积分与商城、统筹家庭计划。这里是博雅居的管理中枢。</p>
          </div>
        </section>

        {!isConfigured && (
          <section className="section">
            <div className="wrap">
              <div className="notice">
                <span className="dot" />
                <div>
                  <strong>后台骨架已就绪，数据服务待接入。</strong>
                  管理员在 Supabase 创建项目、建好 profiles 表并填入密钥后，权限校验会自动启用。
                </div>
              </div>
            </div>
          </section>
        )}

        {isConfigured && !loading && !session && (
          <section className="section"><div className="wrap"><AuthCard /></div></section>
        )}

        {isConfigured && session && !roleChecked && (
          <section className="section"><div className="wrap"><div className="card">正在校验权限…</div></div></section>
        )}

        {noTable && (
          <section className="section">
            <div className="wrap">
              <div className="notice">
                <span className="dot" />
                <div><strong>权限数据未就绪。</strong>请先在 Supabase 执行 supabase/schema.sql，并在 profiles 表中把你的账号 role 设为 admin。</div>
              </div>
            </div>
          </section>
        )}

        {isConfigured && session && roleChecked && role && !isAdmin && (
          <section className="section">
            <div className="wrap">
              <div className="card">
                <h2 style={{ fontFamily: 'var(--font-serif)', marginTop: 0 }}>无访问权限</h2>
                <p style={{ color: 'var(--muted)' }}>当前账号（{email}）不是管理员。如需权限，请联系管理员在 profiles 表中调整角色。</p>
                <button className="btn-ghost" onClick={signOut}>退出登录</button>
              </div>
            </div>
          </section>
        )}

        {isConfigured && session && isAdmin && (
          <section className="section">
            <div className="wrap">
              <div className="card user-bar">
                <div className="user-meta">
                  <div className="avatar">管</div>
                  <div>
                    <h2>管理员</h2>
                    <p>{email} · 拥有全部管理权限</p>
                  </div>
                </div>
                <button className="btn-ghost" onClick={signOut}>退出登录</button>
              </div>
            </div>
          </section>
        )}

        <section className="section">
          <div className="wrap">
            <div style={{ marginBottom: 18 }}>
              <span className="eyebrow">Planned · 规划能力</span>
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 26, margin: '6px 0 0' }}>这里会长出什么</h2>
            </div>
            <ModuleGrid />
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
