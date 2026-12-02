import { Link, useRouterState } from '@tanstack/react-router';
import { useState, useEffect, type ReactNode } from 'react';
import { CircleGauge, Package, ClipboardList, Users, CarFront, CalendarDays, ShoppingCart, Wallet, BarChart3, Settings, ShieldCheck, Wrench, ChevronDown, Search, Bell, Menu, X, LogIn, LogOut, Lock, CircleDot, FileText, ArrowUpRight, Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { useStore } from '@/lib/ricardo/store';
export const nav = [
 {to:'/',label:'Visão geral',icon:CircleGauge}, {to:'/estoque',label:'Estoque',icon:Package},{to:'/os',label:'Ordens de serviço',icon:ClipboardList},{to:'/orcamentos',label:'Orçamentos',icon:FileText},
 {to:'/clientes',label:'Clientes',icon:Users},{to:'/veiculos',label:'Veículos',icon:CarFront},{to:'/agenda',label:'Agenda',icon:CalendarDays},{to:'/compras',label:'Compras',icon:ShoppingCart},{to:'/financeiro',label:'Financeiro',icon:Wallet},{to:'/relatorios',label:'Relatórios',icon:BarChart3},{to:'/servicos',label:'Serviços',icon:Wrench},{to:'/usuarios',label:'Usuários',icon:ShieldCheck},{to:'/configuracoes',label:'Configurações',icon:Settings}
] as const;
export function Shell({children}:{children:ReactNode}){
 const path=useRouterState({select:s=>s.location.pathname});const store=useStore();const [menu,setMenu]=useState(false);const [login,setLogin]=useState(false);const [mail,setMail]=useState('');const [pass,setPass]=useState('');const [alerts,setAlerts]=useState(false);const [pwd,setPwd]=useState(false);const [ver,setVer]=useState(false);const [cur,setCur]=useState('');const [nw,setNw]=useState('');const [nw2,setNw2]=useState('');const [search,setSearch]=useState('');const [dark,setDark]=useState(()=>typeof window!=='undefined'&&document.documentElement.classList.contains('dark'));const active=nav.find(n=>n.to===path);const lows=store.data.estoque.filter(p=>Number(p['quantidade'])<=Number(p['minimo']));
function toggleDark(){
  const next = !dark;
  setDark(next);
  if(typeof window!=='undefined'){
    document.documentElement.classList.toggle('dark',next);
    localStorage.setItem('tema',next?'dark':'light');
  }
}
useEffect(()=>{
  const salvo = localStorage.getItem('tema');
  if(salvo==='dark'||(!salvo && window.matchMedia('(prefers-color-scheme: dark)').matches)){
    document.documentElement.classList.add('dark');
    setDark(true);
  }
},[]);
 if(!store.ready)return null;
 if(!store.email)return <div className="flex min-h-screen items-center justify-center p-4"><div className="w-full max-w-sm space-y-6"><div className="flex items-center gap-3"><img src="/logo.png" alt="Ricardo Rodas e Pneus" className="h-12 w-12 rounded-full object-cover"/><div><strong className="block">RICARDO</strong><span className="text-xs">RODAS E PNEUS</span></div></div><form className="form-stack" onSubmit={async e=>{e.preventDefault();try{await store.login(mail.trim().toLowerCase(),pass);}catch(err){const m=(err as Error).message;toast.error(m.startsWith('Firebase:')?'E-mail ou senha incorretos.':m);}}}><label>E-mail<input type="email" required autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={mail} onChange={e=>setMail(e.target.value)}/></label><label>Senha<input type={ver?'text':'password'} required autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={pass} onChange={e=>setPass(e.target.value)}/></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ver} onChange={e=>setVer(e.target.checked)}/>Mostrar senha</label><Button type="submit"><LogIn/>Entrar</Button><button type="button" className="text-sm underline" onClick={async()=>{if(!mail){toast.error('Digite seu e-mail acima.');return;}try{await store.resetPassword(mail);toast.success('Se o e-mail estiver cadastrado, enviamos um link para criar uma nova senha.');}catch{toast.error('Não foi possível enviar o e-mail agora.');}}}>Esqueci minha senha</button></form></div></div>;
 return <div className="app-shell"><aside className={`sidebar ${menu?'sidebar-open':''}`}>      <div className="brand">
        <Link to="/" className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt="Ricardo Rodas e Pneus"
            className="h-10 w-10 rounded-full object-cover"
          />
          <div>
            <strong>RICARDO</strong>
            <span>RODAS E PNEUS</span>
          </div>
        </Link>
        <Button className="mobile-close" variant="ghost" size="icon" onClick={() => setMenu(false)} aria-label="Fechar menu">
          <X />
        </Button>
      </div>
<Link to="/configuracoes" className="workspace" onClick={()=>setMenu(false)}><span className="workspace-avatar">R</span><div><strong>Minha loja</strong><small>Praia Grande · SP</small></div><ChevronDown size={15}/></Link>
<div className="nav-caption">PRINCIPAL</div><nav>{nav.map((item,index)=><div key={item.to}>{index===4&&<div className="nav-caption">GESTÃO</div>}{index===11&&<div className="nav-caption">ADMINISTRAÇÃO</div>}<Link to={item.to} onClick={()=>setMenu(false)} className={`nav-link ${item.to===path?'active':''}`}><item.icon size={18}/><span>{item.label}</span>{item.to==='/estoque'&&lows.length>0&&<b>{lows.length}</b>}</Link></div>)}</nav><div className="sidebar-bottom"><div className="status-dot"/><span>Sistema conectado</span></div><div className="profile"><div className="profile-avatar">{store.email?store.email.charAt(0).toUpperCase():'R'}</div><div><strong>{store.email||'Ricardo'}</strong><small>Conta verificada</small></div><Button size="icon" variant="ghost" title="Trocar senha" onClick={()=>setPwd(true)}><Lock/></Button><Button size="icon" variant="ghost" title={store.email?'Sair':'Entrar'} onClick={()=>store.email?void store.logout():setLogin(true)}>{store.email?<LogOut/>:<LogIn/>}</Button></div></aside>{menu&&<div className="menu-scrim" onClick={()=>setMenu(false)}/>}
 <div className="main-shell"><header className="topbar"><div className="breadcrumbs"><Button size="icon" variant="ghost" className="mobile-menu" aria-label="Abrir menu" onClick={()=>setMenu(true)}><Menu/></Button><span>Minha loja</span><span className="text-muted-foreground">/</span><strong>{active?.label??'Ordem de serviço'}</strong></div><div className="topbar-right"><Button variant="ghost" size="icon" aria-label="Alternar tema" title={dark?'Tema claro':'Tema escuro'} onClick={toggleDark}>{dark?<Sun size={17}/>:<Moon size={17}/>}</Button><div className="global-search"><Search size={16}/><input aria-label="Buscar página" placeholder="Buscar na loja..." value={search} onChange={e=>setSearch(e.target.value)}/>{search&&<div className="search-results">{nav.filter(n=>n.label.toLowerCase().includes(search.toLowerCase())).map(n=><Link key={n.to} to={n.to} onClick={()=>setSearch('')}>{n.label}<ArrowUpRight size={14}/></Link>)}</div>}</div><Button variant="ghost" size="icon" aria-label="Notificações" className="notification" onClick={()=>setAlerts(true)}><Bell/>{lows.length>0&&<i/>}</Button></div>
</header><main className="page-content">{children}</main><footer className="app-footer"><span>Ricardo Rodas e Pneus</span><div><Link to="/privacidade">Privacidade</Link><span>·</span><Link to="/termos">Termos</Link><span className="footer-version">v2.4.2</span></div></footer></div>
 <Dialog open={alerts} onOpenChange={setAlerts}><DialogContent><DialogHeader><DialogTitle>Alertas de estoque</DialogTitle></DialogHeader>{lows.map(p=><div key={p.id} className="alert-row"><Package size={18}/><div><strong>{String(p['nome'])}</strong><p>{String(p['quantidade'])} unidades · mínimo {String(p['minimo'])}</p></div></div>)}</DialogContent></Dialog>
 <Dialog open={login} onOpenChange={setLogin}><DialogContent><DialogHeader><DialogTitle>Entrar na loja</DialogTitle></DialogHeader><form onSubmit={async e=>{e.preventDefault();try{await store.login(mail,pass);setLogin(false);}catch(e){toast.error((e as Error).message);}}} className="form-stack"><label>E-mail<input type="email" required value={mail} onChange={e=>setMail(e.target.value)}/></label><label>Senha<input type="password" required value={pass} onChange={e=>setPass(e.target.value)}/></label><Button type="submit"><LogIn/>Entrar</Button></form></DialogContent></Dialog>
 <Dialog open={pwd} onOpenChange={setPwd}><DialogContent><DialogHeader><DialogTitle>Trocar senha</DialogTitle></DialogHeader><form className="form-stack" onSubmit={async e=>{e.preventDefault();if(nw.length<8){toast.error('A nova senha precisa ter ao menos 8 caracteres.');return;}if(nw!==nw2){toast.error('As senhas novas não são iguais.');return;}try{await store.changePassword(cur,nw);setPwd(false);setCur('');setNw('');setNw2('');toast.success('Senha alterada.');}catch(err){toast.error((err as Error).message);}}}><label>Senha atual<input type="password" required autoComplete="current-password" value={cur} onChange={e=>setCur(e.target.value)}/></label><label>Nova senha<input type="password" required autoComplete="new-password" value={nw} onChange={e=>setNw(e.target.value)}/></label><label>Repita a nova senha<input type="password" required autoComplete="new-password" value={nw2} onChange={e=>setNw2(e.target.value)}/></label><Button type="submit"><Lock/>Salvar nova senha</Button></form></DialogContent></Dialog>
 </div>;
}
