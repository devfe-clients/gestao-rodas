import type {ReactNode} from 'react';
import { ArrowUpRight, Plus, Search, SlidersHorizontal, Download, Package, CircleDot, CircleAlert, Pencil, Trash2, ChevronRight } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { useStore } from '@/lib/ricardo/store';
import { moneyBR, type Collection, type RecordData } from '@/lib/ricardo/model';
import { DocumentoInput, PlacaInput, VeiculoInicial, opcoes } from './FormInputs';
export function PageHeading({eyebrow,title,subtitle,actions}:{eyebrow:string;title:string;subtitle:string;actions?:ReactNode}){return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div><div className="heading-actions">{actions}</div></div>;}
export function Stat({label,value,detail,icon:Icon,tone='neutral'}:{label:string;value:ReactNode;detail:ReactNode;icon:typeof Package;tone?:string}){return <div className={`stat stat-${tone}`}><div className="stat-top"><span>{label}</span><div className="stat-icon"><Icon size={18}/></div></div><strong>{value}</strong><small>{detail}</small></div>;}
export function Status({value}:{value:unknown}){const v=String(value);return <span className={`status ${['Novo','Pronta','Pago','Recebida','Confirmado'].includes(v)?'status-success':['Aguardando','Pendente','Usado','Remold','Pedido'].includes(v)?'status-warning':v==='Em serviço'?'status-info':'status-neutral'}`}><i/>{v}</span>;}
export function downloadCSV(rows:RecordData[],name:string){const first=rows[0];if(!first){toast.info('Nenhum registro para exportar.');return;}const keys=Object.keys(first).filter(k=>!Array.isArray(first[k])&&typeof first[k]!=='object');const cell=(v:unknown)=>`"${String(v??'').replace(/^[=+\-@]/,"'$&").replaceAll('"','""')}"`;const csv='\uFEFF'+[keys.map(cell).join(';'),...rows.map(r=>keys.map(k=>cell(r[k])).join(';'))].join('\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`${name}.csv`;a.click();URL.revokeObjectURL(url);}
export function StockPage(){
 const {data,save,action}=useStore();const categorias=useCategorias();const gestor=useAcessoCusto();const admin=data.usuarios.length>0;const [catDlg,setCatDlg]=useState(false);const [tab,setTab]=useState('Todos os produtos');const [search,setSearch]=useState('');const [condition,setCondition]=useState('Todas as condições');const [ring,setRing]=useState('Todos os aros');const [filter,setFilter]=useState(false);const [low,setLow]=useState(false);const [editing,setEditing]=useState<RecordData|null>(null);const [page,setPage]=useState(1);
 const products=data.estoque;const filtered=products.filter(p=>(tab==='Todos os produtos'||p['categoria']===tab)&&(condition==='Todas as condições'||p['condicao']===condition)&&(ring==='Todos os aros'||p['aro']===ring)&&(!low||Number(p['quantidade'])<=Number(p['minimo']))&&[p['nome'],p['medida'],p['codigo'],p['marca'],p['furacao']].join(' ').toLowerCase().includes(search.toLowerCase()));
 const units=products.reduce((s,p)=>s+Number(p['quantidade']),0);const value=products.reduce((s,p)=>s+Number(p['quantidade'])*Number(p['custo']),0);const critical=products.filter(p=>Number(p['quantidade'])<=Number(p['minimo']));const newProduct=()=>setEditing({id:crypto.randomUUID(),nome:'',codigo:'',categoria:categorias[0]??'Pneu',marca:'',medida:'',aro:'',furacao:'',tala:'',acabamento:'',condicao:'Novo',dot:'',quantidade:0,minimo:4,custo:0,preco:0,localizacao:'',fornecedor:''});
 return <><PageHeading eyebrow="CONTROLE DA LOJA" title="Estoque" subtitle="Cada pneu, cada roda. Tudo no lugar certo." actions={<>{admin&&<Button variant="outline" onClick={()=>setCatDlg(true)}><Pencil/>Categorias</Button>}<Button variant="outline" onClick={()=>downloadCSV(filtered,'estoque')}><Download/>Exportar</Button>{gestor&&<Button onClick={newProduct}><Plus/>Novo produto</Button>}</>}/><div className="stats-grid"><Stat label="Produtos cadastrados" value={products.length.toString().padStart(2,'0')} detail="Pneus, rodas e acessórios" icon={Package}/><Stat label="Unidades em estoque" value={units} detail="Disponíveis na loja" icon={CircleDot}/>{gestor&&<Stat label="Valor do estoque" value={moneyBR(value)} detail="Valor total a preço de custo" icon={Package}/>}<Stat label="Estoque baixo" value={critical.length.toString().padStart(2,'0')} detail="Produtos precisam de reposição" icon={CircleAlert} tone="warning"/></div>
 {critical.length>0&&<div className="stock-warning"><div><CircleAlert size={19}/><p><strong>{critical.length} produtos precisam de atenção.</strong><span> Reponha os itens abaixo do estoque mínimo.</span></p></div><Button variant="ghost" onClick={()=>{setLow(!low);setPage(1);}}>{low?'Ver todos':'Ver produtos'}<ArrowUpRight/></Button></div>}
 <div className="section-tabs">{['Todos os produtos',...categorias].map(t=><Button key={t} variant="ghost" className={tab===t?'selected':''} onClick={()=>{setTab(t);setPage(1);}}>{t}<span>{products.filter(p=>t==='Todos os produtos'||p['categoria']===t).length}</span></Button>)}</div>
 <div className="table-toolbar"><div className="table-search"><Search size={17}/><input aria-label="Buscar produto" placeholder="Buscar por produto, medida, marca ou código..." value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/></div><select aria-label="Filtrar condição" value={condition} onChange={e=>{setCondition(e.target.value);setPage(1);}}>{['Todas as condições','Novo','Usado','Remold','Reformado'].map(c=><option key={c}>{c}</option>)}</select><select aria-label="Filtrar aro" value={ring} onChange={e=>{setRing(e.target.value);setPage(1);}}>{['Todos os aros',...Array.from(new Set(products.map(p=>String(p['aro'])).filter(Boolean))).sort()].map(c=><option key={c} value={c}>{c==='Todos os aros'?c:`Aro ${c}`}</option>)}</select><Button variant="outline" onClick={()=>setFilter(!filter)}><SlidersHorizontal/>Filtros</Button></div>{filter&&<div className="expanded-filter"><label><input type="checkbox" checked={low} onChange={e=>setLow(e.target.checked)}/>Somente estoque baixo</label><Button variant="ghost" onClick={()=>{setLow(false);setCondition('Todas as condições');setRing('Todos os aros');setSearch('');}}>Limpar filtros</Button></div>}
 <div className="table-wrap"><table className="data-table stock-table"><thead><tr><th>PRODUTO</th><th>ESPECIFICAÇÕES</th><th>CONDIÇÃO</th><th>ESTOQUE</th>{gestor&&<th>CUSTO</th>}<th>VENDA</th>{gestor&&<th>MARGEM</th>}<th aria-label="Ações"/></tr></thead>
<tbody>{filtered.slice((page-1)*8,page*8).map(p=><tr key={p.id}><td><div className="product-cell"><div className={`product-icon ${p['categoria']==='Roda'?'wheel-icon':''}`}>{p['categoria']==='Acessório'?<Package size={23}/>:<CircleDot size={28}/>}</div><div><strong>{String(p['nome'])}</strong><small>{String(p['codigo'])} <span>·</span> {String(p['marca'])}</small></div></div></td><td><strong className="spec-main">{String(p['medida'])}</strong><small>{p['categoria']==='Roda'?`${p['furacao']} · Tala ${p['tala']}`:p['dot']?`DOT ${p['dot']}`:'Acessório'} <span>·</span> {String(p['localizacao'])}</small></td><td><Status value={p['condicao']}/></td><td><div className={`stock-quantity ${Number(p['quantidade'])<=Number(p['minimo'])?'quantity-low':''}`}><strong>{String(p['quantidade'])}</strong><span> un.</span>{Number(p['quantidade'])<=Number(p['minimo'])&&<CircleAlert size={14}/>}</div><small>Mín. {String(p['minimo'])} unidades</small></td>{gestor&&<td>{moneyBR(p['custo'])}</td>}<td><strong>{moneyBR(p['preco'])}</strong></td>{gestor&&<td>{(()=>{const c=Number(p['custo']||0);const v=Number(p['preco']||0);if(!c)return <span className="text-muted-foreground">—</span>;const m=((v-c)/c)*100;const cls=m>=50?'text-emerald-500 font-semibold':m>=20?'text-amber-500 font-medium':'text-rose-500 font-medium';return <span className={cls}>{m>=50?'▲ ':m>=20?'► ':'▼ '}{m.toFixed(0)}%</span>;})()}</td>}<td>{gestor&&<Button size="icon" variant="ghost" aria-label={`Editar ${p['nome']}`} onClick={()=>setEditing(p)}><Pencil size={15}/></Button>}</td>
</tr>)}</tbody></table>{!filtered.length&&<div className="empty-state"><Package/><h3>Nenhum produto encontrado</h3><p>Não há itens para esta seleção.</p></div>}</div><div className="table-footer"><span>Mostrando {filtered.length?Math.min((page-1)*8+1,filtered.length):0}–{Math.min(page*8,filtered.length)} de {filtered.length} produtos</span><div><Button variant="outline" size="sm" disabled={page===1} onClick={()=>setPage(page-1)}>Anterior</Button><span className="page-number">{page}</span><Button variant="outline" size="sm" disabled={page*8>=filtered.length} onClick={()=>setPage(page+1)}>Próxima<ChevronRight size={13}/></Button></div></div><div className="inventory-note"><ShieldIcon/>Estoque atualizado a cada entrada e finalização de OS.</div>
 <CategoriasDialog open={catDlg} onClose={()=>setCatDlg(false)} onMudou={()=>{setTab('Todos os produtos');setPage(1);}}/><EntityDialog collection="estoque" value={editing} onClose={()=>setEditing(null)} onSave={async r=>{await save('estoque',r);setEditing(null);toast.success('Produto salvo.');}} onDelete={admin?async()=>{if(editing){await action('estoque',editing.id,'delete');setEditing(null);toast.success('Produto excluído.');}}:undefined}/></>;
}
function ShieldIcon(){return <Package size={14}/>;}
const porCriacao = (a: RecordData, b: RecordData) =>
  String(a['criadoEm'] ?? '').localeCompare(String(b['criadoEm'] ?? '')) ||
  String(a['nome']).localeCompare(String(b['nome']));

export function useCategorias(): string[] {
  const { data } = useStore();
  const cadastradas = [...data.categorias].sort(porCriacao).map((c) => String(c['nome']));
  const base = cadastradas.length ? cadastradas : ['Pneu', 'Roda', 'Acessório'];
  const emUso = Array.from(new Set(data.estoque.map((p) => String(p['categoria'] ?? '')).filter(Boolean)));
  return [...base, ...emUso.filter((n) => !base.includes(n))];
}

// O servidor remove o custo para quem não pode vê-lo; sem custo nos dados, a tela esconde o que depende dele.
export function useAcessoCusto(): boolean {
  const { data } = useStore();
  return data.estoque.length === 0 || data.estoque.some((p) => 'custo' in p);
}

function MargemAoVivo({ inicial }: { inicial: RecordData }) {
  const ref = useRef<HTMLDivElement>(null);
  const [v, setV] = useState({ custo: Number(inicial['custo'] ?? 0), preco: Number(inicial['preco'] ?? 0) });
  useEffect(() => {
    const form = ref.current?.closest('form');
    if (!form) return;
    const ler = () => {
      const fd = new FormData(form);
      setV({ custo: Number(fd.get('custo') || 0), preco: Number(fd.get('preco') || 0) });
    };
    form.addEventListener('input', ler);
    return () => form.removeEventListener('input', ler);
  }, []);
  const lucro = v.preco - v.custo;
  const m = v.custo > 0 ? (lucro / v.custo) * 100 : null;
  const nivel =
    m === null ? null
    : m >= 50 ? { txt: '▲ Boa', cls: 'text-emerald-500' }
    : m >= 20 ? { txt: '► Razoável', cls: 'text-amber-500' }
    : { txt: '▼ Baixa', cls: 'text-rose-500' };
  return (
    <div ref={ref} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
      <span>Margem sobre custo</span>
      {m === null || !nivel ? (
        <span className="text-muted-foreground">—</span>
      ) : (
        <span className={`font-semibold ${nivel.cls}`}>
          {m.toFixed(0)}% {nivel.txt} · lucro de {moneyBR(lucro)} por unidade
        </span>
      )}
    </div>
  );
}

export function CategoriasDialog({ open, onClose, onMudou }: { open: boolean; onClose: () => void; onMudou: () => void }) {
  const store = useStore();
  const [novo, setNovo] = useState('');
  const [editId, setEditId] = useState('');
  const [nome, setNome] = useState('');
  const [busy, setBusy] = useState(false);
  const lista = [...store.data.categorias].sort(porCriacao);
  const emUso = (n: string) => store.data.estoque.filter((p) => p['categoria'] === n).length;

  async function rodar(fn: () => Promise<void>, ok: string) {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function MargemAoVivo({ inicial }: { inicial: RecordData }) {
  const ref = useRef<HTMLDivElement>(null);
  const [v, setV] = useState({ custo: Number(inicial['custo'] ?? 0), preco: Number(inicial['preco'] ?? 0) });
  useEffect(() => {
    const form = ref.current?.closest('form');
    if (!form) return;
    const ler = () => {
      const fd = new FormData(form);
      setV({ custo: Number(fd.get('custo') || 0), preco: Number(fd.get('preco') || 0) });
    };
    form.addEventListener('input', ler);
    return () => form.removeEventListener('input', ler);
  }, []);
  const lucro = v.preco - v.custo;
  const m = v.custo > 0 ? (lucro / v.custo) * 100 : null;
  const nivel =
    m === null ? null
    : m >= 50 ? { txt: '▲ Boa', cls: 'text-emerald-500' }
    : m >= 20 ? { txt: '► Razoável', cls: 'text-amber-500' }
    : { txt: '▼ Baixa', cls: 'text-rose-500' };
  return (
    <div ref={ref} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
      <span>Margem sobre custo</span>
      {m === null || !nivel ? (
        <span className="text-muted-foreground">—</span>
      ) : (
        <span className={`font-semibold ${nivel.cls}`}>
          {m.toFixed(0)}% {nivel.txt} · lucro de {moneyBR(lucro)} por unidade
        </span>
      )}
    </div>
  );
}

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Categorias de produtos</DialogTitle></DialogHeader>
        {lista.length === 0 ? (
          <div className="form-stack">
            <p>As categorias ainda não foram cadastradas. Cadastre as atuais para poder editar, remover ou criar novas.</p>
            <Button
              disabled={busy}
              onClick={() =>
                void rodar(async () => {
                  for (const n of ['Pneu', 'Roda', 'Acessório'])
                    await store.save('categorias', { id: crypto.randomUUID(), nome: n });
                }, 'Categorias cadastradas.')
              }
            >
              Cadastrar Pneu, Roda e Acessório
            </Button>
          </div>
        ) : (
          <div className="form-stack">
            {lista.map((c) => (
              <div key={c.id} className="flex items-center gap-2">
                {editId === c.id ? (
                  <>
                    <input className="flex-1" value={nome} onChange={(e) => setNome(e.target.value)} />
                    <Button
                      size="sm"
                      disabled={busy || nome.trim().length < 2}
                      onClick={() =>
                        void rodar(async () => {
                          await store.save('categorias', { ...c, nome: nome.trim() });
                          setEditId('');
                          onMudou();
                        }, 'Categoria atualizada.')
                      }
                    >
                      Salvar
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditId('')}>Cancelar</Button>
                  </>
                ) : (
                  <>
                    <strong className="flex-1">{String(c['nome'])}</strong>
                    <small>{emUso(String(c['nome']))} produtos</small>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Renomear ${String(c['nome'])}`}
                      onClick={() => { setEditId(c.id); setNome(String(c['nome'])); }}
                    >
                      <Pencil size={15} />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Remover ${String(c['nome'])}`}
                      disabled={busy}
                      onClick={() => {
                        const n = emUso(String(c['nome']));
                        if (n > 0) {
                          toast.error(`Há ${n} produto(s) em "${String(c['nome'])}". Mude-os de categoria antes de remover.`);
                          return;
                        }
                        if (!confirm(`Remover a categoria "${String(c['nome'])}"?`)) return;
                        void rodar(async () => {
                          await store.action('categorias', c.id, 'delete');
                          onMudou();
                        }, 'Categoria removida.');
                      }}
                    >
                      <Trash2 size={15} />
                    </Button>
                  </>
                )}
              </div>
            ))}
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void rodar(async () => {
                  await store.save('categorias', { id: crypto.randomUUID(), nome: novo.trim() });
                  setNovo('');
                }, 'Categoria criada.');
              }}
            >
              <input className="flex-1" placeholder="Nova categoria (ex.: Câmara de ar)" required minLength={2} value={novo} onChange={(e) => setNovo(e.target.value)} />
              <Button type="submit" disabled={busy}><Plus />Adicionar</Button>
            </form>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
export type FieldDef={key:string;label:string;type?:string;options?:string[];required?:boolean};
export const fields: Record<Collection,FieldDef[]>={
 estoque:[{key:'nome',label:'Nome do produto',required:true},{key:'codigo',label:'Código'},{key:'categoria',label:'Categoria',options:['Pneu','Roda','Acessório']},{key:'marca',label:'Marca'},{key:'medida',label:'Medida'},{key:'aro',label:'Aro'},{key:'condicao',label:'Condição',options:['Novo','Usado','Remold','Reformado']},{key:'dot',label:'DOT (semana/ano)'},{key:'furacao',label:'Furação'},{key:'tala',label:'Tala'},{key:'acabamento',label:'Acabamento'},{key:'quantidade',label:'Quantidade',type:'number'},{key:'minimo',label:'Estoque mínimo',type:'number'},{key:'custo',label:'Custo (R$)',type:'number'},{key:'preco',label:'Venda (R$)',type:'number'},{key:'localizacao',label:'Localização'},{key:'fornecedor',label:'Fornecedor'}],
 clientes:[{key:'nome',label:'Nome completo',required:true},{key:'telefone',label:'Telefone',required:true},{key:'email',label:'E-mail',type:'email'},{key:'documento',label:'CPF/CNPJ',type:'documento'},{key:'endereco',label:'Endereço'},{key:'observacoes',label:'Observações'}],
 veiculos:[{key:'clienteId',label:'Cliente',type:'clientes'},{key:'placa',label:'Placa',type:'placa',required:true},{key:'modelo',label:'Marca e modelo',required:true},{key:'ano',label:'Ano',type:'number'},{key:'cor',label:'Cor'},{key:'km',label:'Quilometragem',type:'number'}],
 compras:[{key:'descricao',label:'Descrição',required:true},{key:'fornecedor',label:'Fornecedor',required:true},{key:'produtoId',label:'Produto',type:'estoque'},{key:'quantidade',label:'Quantidade',type:'number'},{key:'valor',label:'Valor total (R$)',type:'number'},{key:'previsao',label:'Previsão',type:'date'},{key:'status',label:'Status',options:['Pedido','Cancelada']}],
 lancamentos:[{key:'descricao',label:'Descrição',required:true},{key:'tipo',label:'Tipo',options:['Receber','Pagar']},{key:'valor',label:'Valor (R$)',type:'number'},{key:'vencimento',label:'Vencimento',type:'date'},{key:'status',label:'Status',options:['Pendente','Pago']},{key:'pagamento',label:'Pagamento',options:['PIX','Mercado Pago','Dinheiro','Cartão de Crédito']}],
 agendamentos:[{key:'nome',label:'Nome',required:true},{key:'telefone',label:'Telefone',required:true},{key:'placa',label:'Placa',required:true},{key:'servico',label:'Serviço',required:true},{key:'data',label:'Data',type:'date'},{key:'hora',label:'Horário',type:'time'},{key:'status',label:'Status',options:['Pendente','Confirmado','Cancelado']}],
 usuarios:[{key:'nome',label:'Nome',required:true},{key:'email',label:'E-mail',type:'email',required:true},{key:'perfil',label:'Perfil',options:['admin','administrativo','tecnico','mecanico']},{key:'ativo',label:'Usuário ativo',type:'checkbox'}],
 servicos:[{key:'nome',label:'Serviço',required:true},{key:'valor',label:'Valor padrão (R$)',type:'number'}],
 configuracoes:[{key:'nome',label:'Nome da empresa',required:true},{key:'telefone',label:'Telefone'},{key:'endereco',label:'Endereço'},{key:'cnpj',label:'CNPJ'},{key:'avisoRetirada',label:'Prazo para retirada (dias)',type:'number'}],ordens:[],orcamentos:[],categorias:[]
};
export function EntityDialog({collection,value,onClose,onSave,onDelete}:{collection:Collection;value:RecordData|null;onClose:()=>void;onSave:(r:RecordData)=>Promise<void>;onDelete?:(()=>Promise<void>)|undefined}){const store=useStore();const cats=useCategorias();const [busy,setBusy]=useState(false);return <Dialog open={!!value} onOpenChange={v=>{if(!v)onClose();}}><DialogContent className="entity-dialog"><DialogHeader><DialogTitle>{collection==='estoque'?'Produto':collection==='usuarios'?'Usuário':'Cadastro'}</DialogTitle></DialogHeader>{value&&<form key={value.id} onSubmit={async e=>{e.preventDefault();const fd=new FormData(e.currentTarget);const r:RecordData={...value};for(const f of fields[collection])r[f.key]=f.type==='checkbox'?fd.has(f.key):f.type==='number'?Number(fd.get(f.key)):String(fd.get(f.key)??'');if(collection==='clientes'&&fd.has('v_placa')){const v={placa:String(fd.get('v_placa')??''),marca:String(fd.get('v_marca')??'').trim(),modelo:String(fd.get('v_modelo')??'').trim(),ano:String(fd.get('v_ano')??''),cor:String(fd.get('v_cor')??'').trim(),km:String(fd.get('v_km')??'')};if(Object.values(v).some(x=>x!==''))r['__veiculo']=v;}setBusy(true);try{await onSave(r);}catch(e){const error=e as Error;let msg = error.message;
try {
  if (msg.startsWith('[')) {
    const parsed = JSON.parse(msg);
    msg = parsed[0]?.message || 'Confira os campos obrigatórios.';
  }
} catch {}
toast.error(msg);
}finally{setBusy(false);}}}><div className="form-grid">{fields[collection].map(f0=>{const f=collection==='estoque'&&f0.key==='categoria'?{...f0,options:cats}:f0;return <label key={f.key}>{f.label}{f.options?<select name={f.key} defaultValue={String(value[f.key]??f.options[0])}>{f.options.map(o=><option key={o}>{o}</option>)}</select>:f.type==='clientes'&&store.data.clientes.length===0?<div className="no-clients"><p>Nenhum cliente cadastrado ainda. Cadastre um cliente primeiro.</p><Button asChild variant="outline" size="sm"><Link to="/clientes">Cadastrar cliente</Link></Button></div>:f.type==='clientes'||f.type==='estoque'?<select name={f.key} defaultValue={String(value[f.key]??'')} required><option value="">Selecionar</option>{opcoes(f.type,store.data[f.type]).map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select>:f.type==='documento'?<DocumentoInput name={f.key} defaultValue={String(value[f.key]??'')}/>:f.type==='placa'?<PlacaInput name={f.key} defaultValue={String(value[f.key]??'')} required={f.required}/>:<input name={f.key} type={f.type??'text'} defaultValue={f.type==='checkbox'?undefined:String(value[f.key]??'')} defaultChecked={f.type==='checkbox'?value[f.key]!==false:undefined} required={f.required} min={f.type==='number'?0:undefined} step={f.type==='number'?'0.01':undefined}/>}</label>;})}</div>{collection==='clientes'&&!store.data.clientes.some(c=>c.id===value.id)&&<VeiculoInicial/>}{collection==='estoque'&&<MargemAoVivo inicial={value}/>}<div className="dialog-actions">{onDelete&&<Button variant="ghost" type="button" className="text-destructive" onClick={async()=>{if(confirm('Excluir este registro?'))try{await onDelete();}catch(e){toast.error((e as Error).message);}}}><Trash2/>Excluir</Button>}<Button variant="outline" type="button" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={busy||(collection==='veiculos'&&store.data.clientes.length===0)}>{busy?'Salvando...':'Salvar'}</Button></div></form>}</DialogContent></Dialog>;}
