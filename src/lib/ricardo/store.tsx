import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import type { Store } from './demo';
import { schemas, totals, type Collection, type RecordData } from './model';
import { authHeaders, firebaseAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from './firebase-browser';
type Action = 'save'|'delete'|'finalize'|'receive'|'convert';
type Context = {data:Store;demo:boolean;ready:boolean;email:string;save:(c:Collection,r:RecordData)=>Promise<void>;action:(c:Collection,id:string,a:Action)=>Promise<void>;login:(email:string,password:string)=>Promise<void>;logout:()=>Promise<void>;resetPassword:(email:string)=>Promise<void>;changePassword:(current:string,next:string)=>Promise<void>};
const StoreContext=createContext<Context|null>(null);
const key='ricardo-preview-v1';
function emptyStore(): Store { return {clientes:[],veiculos:[],estoque:[],ordens:[],orcamentos:[],compras:[],lancamentos:[],agendamentos:[],usuarios:[],servicos:[],categorias:[],configuracoes:[]}; }
export function StoreProvider({children}:{children:ReactNode}){
 const [data,setData]=useState<Store>(emptyStore);const [demo,setDemo]=useState(false);const [ready,setReady]=useState(false);const [email,setEmail]=useState('');
 async function refresh(){const h=await authHeaders();const response=await fetch('/api/public/data',{headers:h});if(!response.ok)throw new Error('Acesso ao Firebase recusado. Confira a conta e a configuração do servidor.');const remote=await response.json();setData({...Object.fromEntries(Object.keys(schemas).map(c=>[c,[]])),...remote} as Store);setDemo(false);}
 useEffect(()=>{localStorage.removeItem(key);const auth=firebaseAuth();if(!auth){setReady(true);return;}const unsub=onAuthStateChanged(auth,user=>{setEmail(user?.email??'');if(user)refresh().catch(e=>{setData(emptyStore());toast.error(e.message);}).finally(()=>setReady(true));else{setData(emptyStore());setReady(true);}});return unsub;},[]);
 useEffect(()=>{if(ready&&demo)localStorage.setItem(key,JSON.stringify(data));},[data,demo,ready]);
 function applyLocal(prev:Store,c:Collection,id:string,action:Action,value?:RecordData):Store{
  const copy=structuredClone(prev);const current=copy[c].find(r=>r.id===id);
  if(action==='save'){const parsed={...(schemas[c]?.parse(value)??value),id} as RecordData;const previous=copy[c].find(r=>r.id===id);if(previous?.['finalizada'])throw new Error('OS finalizada não pode ser alterada.');if(c==='ordens'||c==='orcamentos'){try{const order=schemas.ordens.parse(parsed);Object.assign(parsed,totals(order.itens,order.desconto,order.sinal),{numero:previous?.['numero']??String(copy[c].length+1).padStart(4,'0'),emissao:previous?.['emissao']??new Date().toISOString().slice(0,10)});}catch{}}copy[c]=[...copy[c].filter(r=>r.id!==id),parsed];}
  if(action==='delete')copy[c]=copy[c].filter(r=>r.id!==id);
  if(action==='finalize'&&current&&!current['finalizada']){const order=schemas.ordens.parse(current);for(const line of order.itens){if(line.produtoId){const p=copy.estoque.find(x=>x.id===line.produtoId);if(p)p['quantidade']=Math.max(0,Number(p['quantidade'])-line.quantidade);}}Object.assign(current,{status:'Pronta',finalizada:true});const t=totals(order.itens,order.desconto,order.sinal);copy.lancamentos.push({id:`os_${id}`,descricao:`OS ${current['numero']??''}`,tipo:'Receber',valor:t.restante,vencimento:order.previsao,status:t.restante===0?'Pago':'Pendente',pagamento:order.pagamento});}
  if(action==='receive'&&current&&current['status']!=='Recebida'){const p=copy.estoque.find(p=>p.id===current['produtoId']);if(!p)throw new Error('Selecione um produto válido.');p['quantidade']=Number(p['quantidade'])+Number(current['quantidade']);current['status']='Recebida';copy.lancamentos.push({id:`compra_${id}`,descricao:current['descricao'],tipo:'Pagar',valor:current['valor'],vencimento:current['previsao'],status:'Pendente',pagamento:'PIX'});}
  if(action==='convert'&&current){if(c==='orcamentos'&&!current['ordemId']){const oid=crypto.randomUUID();copy.ordens.push({...current,id:oid,numero:String(copy.ordens.length+1).padStart(4,'0'),status:'Aguardando'});current['ordemId']=oid;}else if(c==='ordens'&&!current['finalizada']){const qid=crypto.randomUUID();copy.orcamentos.push({...current,id:qid,numero:String(copy.orcamentos.length+1).padStart(4,'0'),status:'Aguardando'});copy.ordens=copy.ordens.filter(r=>r.id!==id);}}
  return copy;
 }
 async function mutate(c:Collection,id:string,action:Action,value?:RecordData){
  const snapshot=data;
  const next=applyLocal(snapshot,c,id,action,value);
  setData(next);
  if(!demo){
   try{
    const response=await fetch('/api/public/data',{method:'POST',headers:{'Content-Type':'application/json',...await authHeaders()},body:JSON.stringify({collection:c,id,action,data:value})});
    if(!response.ok){
      setData(snapshot);
      const errPayload=await response.json().catch(()=>({}));
      throw new Error(errPayload.error||'Operação recusada pelo servidor.');
    }
    const res=await response.json().catch(()=>null);
    if(res?.result&&typeof res.result==='object'){
      const item=res.result as RecordData;
      setData(curr=>{
        if(action==='delete')return curr;
        const updated=curr[c].map(r=>(r.id===item.id?{...r,...item}:r));
        return {...curr,[c]:updated};
      });
    }
   }catch(err){
    setData(snapshot);
    throw err;
   }
  }
 }
 return <StoreContext.Provider value={{data,demo,ready,email,save:(c,r)=>mutate(c,r.id,'save',r),action:(c,id,a)=>mutate(c,id,a),login:async(email,password)=>{const auth=firebaseAuth();if(!auth)throw new Error('Configure as variáveis públicas do Firebase para entrar.');await signInWithEmailAndPassword(auth,email,password);},logout:async()=>{const auth=firebaseAuth();if(auth)await signOut(auth);},resetPassword:async(address)=>{const auth=firebaseAuth();if(!auth)throw new Error('Configure as variáveis públicas do Firebase.');await sendPasswordResetEmail(auth,address);},changePassword:async(current,next)=>{const user=firebaseAuth()?.currentUser;if(!user||!user.email)throw new Error('Entre na sua conta para trocar a senha.');try{await reauthenticateWithCredential(user,EmailAuthProvider.credential(user.email,current));}catch{throw new Error('Senha atual incorreta.');}try{await updatePassword(user,next);}catch{throw new Error('Não foi possível trocar a senha. Use ao menos 6 caracteres.');}}}}>{children}</StoreContext.Provider>;
}
export function useStore(){const ctx=useContext(StoreContext);if(!ctx)throw new Error('StoreProvider ausente');return ctx;}
