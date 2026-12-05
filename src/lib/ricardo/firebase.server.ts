import { createRemoteJWKSet, jwtVerify, importPKCS8, SignJWT } from 'jose';
import { authorize, schemas, totals, type Collection, type RecordData } from './model';
// Request-time configuration only. No Node-only SDK or secrets enter the browser graph.
const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
type Config = { project: string; email: string; privateKey: string };
let cachedToken: { value: string; expires: number; project: string } | undefined;
function config(): Config {
 const project=process.env['FIREBASE_PROJECT_ID']; const email=process.env['FIREBASE_CLIENT_EMAIL']; const privateKey=process.env['FIREBASE_PRIVATE_KEY'];
 if(!project || !email || !privateKey) throw new Error('Firebase do servidor ainda não configurado.');
 return { project,email,privateKey:privateKey.replace(/\\n/g,'\n') };
}
async function accessToken(c: Config) {
 if(cachedToken?.project===c.project && cachedToken.expires>Date.now()) return cachedToken.value;
 const key=await importPKCS8(c.privateKey,'RS256');
 const assertion=await new SignJWT({scope:'https://www.googleapis.com/auth/cloud-platform'}).setProtectedHeader({alg:'RS256'}).setIssuer(c.email).setAudience('https://oauth2.googleapis.com/token').setIssuedAt().setExpirationTime('1h').sign(key);
 const res=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion})});
 if(!res.ok) throw new Error('Falha na conexão segura com Firebase.');
 const data=await res.json() as {access_token:string;expires_in:number}; cachedToken={value:data.access_token,expires:Date.now()+(data.expires_in-60)*1000,project:c.project}; return data.access_token;
}
type Value = { stringValue?: string; integerValue?: string; doubleValue?: number; booleanValue?: boolean; nullValue?: null; arrayValue?: {values?:Value[]}; mapValue?:{fields?:Fields} };
type Fields = Record<string,Value>;
function encode(v: unknown): Value { if(v==null) return {nullValue:null}; if(typeof v==='string') return {stringValue:v}; if(typeof v==='boolean') return {booleanValue:v}; if(typeof v==='number') return Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v}; if(Array.isArray(v)) return {arrayValue:{values:v.map(encode)}}; return {mapValue:{fields:fields(v as Record<string,unknown>)}}; }
function fields(v: Record<string,unknown>): Fields { return Object.fromEntries(Object.entries(v).filter(([k,v])=>k!=='id'&&v!==undefined).map(([k,v])=>[k,encode(v)])); }
function decode(v: Value): unknown { if(v.stringValue!==undefined)return v.stringValue; if(v.booleanValue!==undefined)return v.booleanValue; if(v.integerValue!==undefined)return Number(v.integerValue); if(v.doubleValue!==undefined)return v.doubleValue; if(v.arrayValue)return (v.arrayValue.values??[]).map(decode); if(v.mapValue)return Object.fromEntries(Object.entries(v.mapValue.fields??{}).map(([k,v])=>[k,decode(v)])); return null; }
type Doc = { name:string; fields?:Fields; updateTime?:string };
function record(d:Doc):RecordData { return {id:d.name.split('/').at(-1)??'',...Object.fromEntries(Object.entries(d.fields??{}).map(([k,v])=>[k,decode(v)]))}; }
class Firestore {
 constructor(readonly c:Config,readonly token:string){}
 get root(){return `projects/${this.c.project}/databases/(default)/documents`;}
 async call(path:string,init:RequestInit={}) { const r=await fetch(`https://firestore.googleapis.com/v1/${this.root}${path}`,{...init,headers:{Authorization:`Bearer ${this.token}`,'Content-Type':'application/json',...init.headers}}); if(r.status===404)return null; if(!r.ok){console.error('Firestore request failed',r.status);throw new Error('Não foi possível concluir a operação no Firebase.');} return r.json(); }
 async get(c:string,id:string,transaction?:string):Promise<Doc|null>{return this.call(`/${c}/${id}${transaction?`?transaction=${encodeURIComponent(transaction)}`:''}`);}
 async list(c:string):Promise<RecordData[]>{let next='';const out:RecordData[]=[];do{const r=await this.call(`/${c}?pageSize=300${next?`&pageToken=${encodeURIComponent(next)}`:''}`);out.push(...((r?.documents??[]) as Doc[]).map(record));next=r?.nextPageToken??'';}while(next);return out.filter(r=>r['arquivado']!==true);}
 async recent(c:string,field:string,limit:number):Promise<RecordData[]>{const r=await this.call(':runQuery',{method:'POST',body:JSON.stringify({structuredQuery:{from:[{collectionId:c}],orderBy:[{field:{fieldPath:field},direction:'DESCENDING'}],limit}})}) as {document?:Doc}[]|null;return (r??[]).flatMap(x=>x.document?[record(x.document)]:[]);}
 write(c:string,id:string,data:Record<string,unknown>,existing?:Doc|null){return {update:{name:`${this.root}/${c}/${id}`,fields:fields(data)},currentDocument:existing?.updateTime?{updateTime:existing.updateTime}:{exists:false}};}
 delete(c:string,id:string,existing?:Doc|RecordData|null){return {delete:`${this.root}/${c}/${id}`,currentDocument:(existing&&'updateTime' in existing&&typeof existing.updateTime==='string')?{updateTime:existing.updateTime}:{exists:true}};}
 async transaction<T>(fn:(tx:string)=>Promise<{writes:unknown[];result:T}>):Promise<T>{const start=await this.call(':beginTransaction',{method:'POST',body:JSON.stringify({options:{readWrite:{}}})});const tx=start.transaction;try{const {writes,result}=await fn(tx);await this.call(':commit',{method:'POST',body:JSON.stringify({transaction:tx,writes})});return result;}catch(e){await this.call(':rollback',{method:'POST',body:JSON.stringify({transaction:tx})}).catch(()=>undefined);throw e;}}
}
async function identityCall(db:Firestore,path:string,body:unknown){
 const r=await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${db.c.project}${path}`,{method:'POST',headers:{Authorization:`Bearer ${db.token}`,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const json=await r.json().catch(()=>({})) as {localId?:string;users?:{localId?:string}[];error?:{message?:string}};
 return {ok:r.ok,json};
}
async function setAuthPassword(db:Firestore,uid:string,password:string,name?:string){
 const r=await identityCall(db,'/accounts:update',{localId:uid,password,emailVerified:true,...(name?{displayName:name}:{})});
 if(!r.ok){console.error('Identity Toolkit update failed',r.json.error?.message);throw new Error('Não foi possível definir a senha.');}
}
async function provisionAuthUser(db:Firestore,email:string,name:string,password:string):Promise<string>{
 const created=await identityCall(db,'/accounts',{email,password,displayName:name,emailVerified:true});
 if(created.ok&&created.json.localId)return created.json.localId;
 const reason=created.json.error?.message??'';
 if(reason!=='EMAIL_EXISTS'){console.error('Identity Toolkit create failed',reason);throw new Error('Não foi possível criar o acesso deste usuário.');}
 const found=await identityCall(db,'/accounts:lookup',{email:[email]});
 const existing=found.json.users?.[0]?.localId;
 if(!existing)throw new Error('Já existe uma conta com este e-mail.');
 if(await db.get('usuarios',existing))throw new Error('Já existe um usuário cadastrado com este e-mail.');
 await setAuthPassword(db,existing,password,name);
 return existing;
}
export async function requestContext(request:Request) {
 const c=config(); const token=request.headers.get('Authorization')?.replace(/^Bearer /,''); if(!token)throw new Error('Entre na sua conta para acessar dados reais.');
 const {payload}=await jwtVerify(token,keys,{issuer:`https://securetoken.google.com/${c.project}`,audience:c.project,algorithms:['RS256']});
 if(!payload.sub || payload['email_verified']!==true)throw new Error('Conta não verificada.');
 const db=new Firestore(c,await accessToken(c)); const user=await db.get('usuarios',payload.sub); if(!user)throw new Error('Usuário não cadastrado pela administração.');
 const member=record(user); if(member['ativo']!==true||member['arquivado']===true)throw new Error('Conta desativada.');
 // Membership is re-read on every request, so frontend claims never grant access.
 return {db,member,uid:payload.sub};
}
export async function readOrderDocument(request: Request, id: string) {
 const {checkDocumentAccess,validateDocumentRecords,PdfRequestError}=await import('./order-document');
 const {db,member}=await requestContext(request);
 checkDocumentAccess(member);
 const doc=await db.get('ordens',id);
 if(!doc)throw new PdfRequestError('OS não encontrada.',404);
 const order=record(doc);const parsed=schemas.ordens.parse(order);
 const [customer,vehicle,settings]=await Promise.all([db.get('clientes',parsed.clienteId),db.get('veiculos',parsed.veiculoId),db.list('configuracoes')]);
 return validateDocumentRecords({order,customer:customer?record(customer):undefined,vehicle:vehicle?record(vehicle):undefined,config:settings[0]});
}
export async function handleData(request:Request) {
 const {db,member,uid}=await requestContext(request);
 if(request.method==='GET') {
  if(new URL(request.url).searchParams.get('recurso')==='auditoria'){
   if(member['perfil']!=='admin')throw new Error('Somente o administrador pode ver o histórico.');
   return {auditoria:await db.recent('auditoria','data',100)};
  }
  const data: Record<string,RecordData[]>={}; await Promise.all((Object.keys(schemas) as Collection[]).map(async c=>{try{authorize(member,c,'read');const rows=await db.list(c);data[c]=c==='estoque'&&!['admin','tecnico'].includes(String(member['perfil']))?rows.map(p=>{const copia={...p};delete copia['custo'];return copia;}):rows;}catch(e){if((e as Error).message.startsWith('Sem permissão'))data[c]=[];else throw e;}}));return data; }
 const raw=await request.json(); const {operationSchema}=await import('./operations'); const input=operationSchema.parse(raw); authorize(member,input.collection,input.action);
 const c=input.collection; let id=input.id??crypto.randomUUID(); let novoUsuario=false;
 if(c==='usuarios'&&input.action==='save'){
  const dados=(input.data??{}) as Record<string,unknown>;
  const senha=typeof dados['senha']==='string'?dados['senha']:'';
  if(senha){
   if(member['perfil']!=='admin')throw new Error('Somente o administrador pode definir senhas.');
   if(senha.length<8||senha.length>128)throw new Error('A senha precisa ter entre 8 e 128 caracteres.');
   const u=schemas.usuarios.parse({...dados,id});
   if(await db.get('usuarios',id))await setAuthPassword(db,id,senha);
   else{id=await provisionAuthUser(db,u.email,u.nome,senha);novoUsuario=true;}
  }
 }
 return db.transaction<RecordData>(async tx=>{
  const old=await db.get(c,id,tx);const previous=old?record(old):null;const now=new Date().toISOString();let data:Record<string,unknown>;const extra:unknown[]=[];
  if(input.action==='delete'){
   if(!previous)throw new Error('Registro não encontrado.');
   if(c==='estoque'){const emCompra=(await db.list('compras')).some(x=>x['produtoId']===id&&x['status']==='Pedido');const emOS=(await db.list('ordens')).some(x=>x['finalizada']!==true&&Array.isArray(x['itens'])&&(x['itens'] as {produtoId?:string}[]).some(i=>i.produtoId===id));if(emCompra||emOS)throw new Error('Este produto está em uma compra pendente ou em uma OS em aberto. Conclua ou ajuste antes de excluir.');}
   if(c==='categorias'){if((await db.list('categorias')).length<=1)throw new Error('Mantenha ao menos uma categoria cadastrada.');const emUso=(await db.list('estoque')).filter(p=>p['categoria']===previous['nome']).length;if(emUso>0)throw new Error(`Há ${emUso} produto(s) nesta categoria. Mude-os de categoria antes de remover.`);}
   if(c==='usuarios'){const ativos=(await db.list('usuarios')).filter(u=>u['ativo']===true&&u.id!==id);if(ativos.length===0)throw new Error('Não é possível remover o único usuário ativo do sistema.');}
   extra.push(db.delete(c,id,old));extra.push(db.write('auditoria',crypto.randomUUID(),{colecao:c,registroId:id,acao:'delete',usuarioId:uid,data:now}));return {writes:extra,result:{id,removido:true}};
  }
  else if(input.action==='finalize') {
   if(c!=='ordens'||!previous)throw new Error('OS não encontrada.'); if(previous['finalizada']===true)return {writes:[],result:previous};
   const order=schemas.ordens.parse(previous); const lines=[];const quantities=new Map<string,number>();
   for(const i of order.itens)if(i.produtoId)quantities.set(i.produtoId,(quantities.get(i.produtoId)??0)+i.quantidade);
   for(const [pid,quantity]of quantities){const p=await db.get('estoque',pid,tx);if(!p)throw new Error('Produto não encontrado.');const product=schemas.estoque.parse(record(p));if(product.quantidade<quantity)throw new Error(`Estoque insuficiente: ${product.nome}`);extra.push(db.write('estoque',pid,{...product,quantidade:product.quantidade-quantity,atualizadoEm:now},p));extra.push(db.write('movimentacoes',crypto.randomUUID(),{produtoId:pid,ordemId:id,quantidade:-quantity,tipo:'saída',usuarioId:uid,data:now}));}
   for(const i of order.itens){if(i.produtoId){const p=await db.get('estoque',i.produtoId,tx);if(!p)throw new Error('Produto não encontrado.');const product=schemas.estoque.parse(record(p));lines.push({...i,valor:product.preco,descricao:product.nome});}else lines.push(i);}
   const t=totals(lines,order.desconto,order.sinal);data={...previous,itens:lines,...t,status:'Pronta',finalizada:true};
   extra.push(db.write('lancamentos',`os_${id}`,{descricao:`OS ${previous['numero']}`,tipo:'Receber',valor:t.restante,vencimento:order.previsao,status:t.restante===0?'Pago':'Pendente',ordemId:id,pagamento:order.pagamento,criadoEm:now}));
  } else if(input.action==='receive') {
   if(c!=='compras'||!previous)throw new Error('Compra não encontrada.'); if(previous['status']==='Recebida')return {writes:[],result:previous};if(previous['status']==='Cancelada')throw new Error('Compra cancelada.');
   const purchase=schemas.compras.parse(previous);const p=await db.get('estoque',purchase.produtoId,tx);if(!p)throw new Error('Produto não encontrado.');const product=schemas.estoque.parse(record(p));data={...previous,status:'Recebida'};
   extra.push(db.write('estoque',purchase.produtoId,{...product,quantidade:product.quantidade+purchase.quantidade},p));extra.push(db.write('movimentacoes',crypto.randomUUID(),{produtoId:purchase.produtoId,compraId:id,quantidade:purchase.quantidade,tipo:'entrada',usuarioId:uid,data:now}));extra.push(db.write('lancamentos',`compra_${id}`,{descricao:purchase.descricao,tipo:'Pagar',valor:purchase.valor,vencimento:purchase.previsao,status:'Pendente',criadoEm:now}));
  } else if(input.action==='convert') {
   if(!previous)throw new Error('Registro não encontrado.');
   if(c==='orcamentos'){
    if(previous['ordemId'])return {writes:[],result:previous};
    const counter=await db.get('contadores','ordens',tx);const n=Number(counter?record(counter)['valor']:0)+1;const orderId=crypto.randomUUID();extra.push(db.write('contadores','ordens',{valor:n},counter));extra.push(db.write('ordens',orderId,{...schemas.orcamentos.parse(previous),numero:String(n).padStart(4,'0'),status:'Aguardando',criadoEm:now,criadoPor:uid,orcamentoId:id}));data={...previous,ordemId:orderId};
   }else if(c==='ordens'){
    if(previous['finalizada'])throw new Error('OS finalizada não pode ser convertida em orçamento.');
    const counter=await db.get('contadores','orcamentos',tx);const n=Number(counter?record(counter)['valor']:0)+1;const quoteId=crypto.randomUUID();extra.push(db.write('contadores','orcamentos',{valor:n},counter));extra.push(db.write('orcamentos',quoteId,{...schemas.ordens.parse(previous),numero:String(n).padStart(4,'0'),status:'Aguardando',criadoEm:now,criadoPor:uid}));extra.push(db.delete('ordens',id,old));extra.push(db.write('auditoria',crypto.randomUUID(),{colecao:c,registroId:id,acao:input.action,usuarioId:uid,data:now}));return {writes:extra,result:{id:quoteId}};
   }else throw new Error('Ação inválida para esta coleção.');
  } else {
   data=schemas[c].parse({...input.data,id});
   if(c==='categorias'){const todas=await db.list('categorias');if(todas.some(x=>x.id!==id&&String(x['nome']).toLowerCase()===String(data['nome']).toLowerCase()))throw new Error('Já existe uma categoria com este nome.');if(previous&&previous['nome']!==data['nome']){for(const p of (await db.list('estoque')).filter(p=>p['categoria']===previous['nome'])){const d=await db.get('estoque',p.id,tx);if(d)extra.push(db.write('estoque',p.id,{...record(d),categoria:data['nome']},d));}}}
   if(c==='estoque'&&previous&&data['quantidade']!==previous['quantidade']){authorize(member,c,'adjust');extra.push(db.write('movimentacoes',crypto.randomUUID(),{produtoId:id,quantidade:Number(data['quantidade'])-Number(previous['quantidade']),tipo:'ajuste',usuarioId:uid,data:now}));}
   if(c==='veiculos'){if(!await db.get('clientes',String(data['clienteId']),tx))throw new Error('Cliente não encontrado.');const duplicada=(await db.list('veiculos')).find(v=>v.id!==id&&v['placa']===data['placa']);if(duplicada){const dono=await db.get('clientes',String(duplicada['clienteId']));throw new Error(`Placa ${String(data['placa'])} já cadastrada${dono?` para ${String(record(dono)['nome'])}`:''}.`);}}
   if(c==='ordens'||c==='orcamentos'){
    if(previous?.['finalizada'])throw new Error('OS finalizada não pode ser alterada.');const o=schemas.ordens.parse(data);const customer=await db.get('clientes',o.clienteId,tx);const vehicle=await db.get('veiculos',o.veiculoId,tx);if(!customer||!vehicle||record(vehicle)['clienteId']!==o.clienteId)throw new Error('Cliente e veículo incompatíveis.');
    const lines=[];for(const i of o.itens){if(i.produtoId){const p=await db.get('estoque',i.produtoId,tx);if(!p)throw new Error('Produto inexistente.');const product=schemas.estoque.parse(record(p));lines.push({...i,valor:product.preco,descricao:product.nome});}else{if(i.tipo==='produto')throw new Error('Selecione o produto do estoque em cada linha de produto.');if(member['perfil']==='mecanico')throw new Error('Preço de serviço requer responsável autorizado.');lines.push(i);}}
    data={...data,itens:lines,...totals(lines,o.desconto,o.sinal),status:previous?.['status']??'Aguardando'};
    if(!old){const counter=await db.get('contadores',c,tx);const n=Number(counter?record(counter)['valor']:0)+1;extra.push(db.write('contadores',c,{valor:n},counter));data['numero']=String(n).padStart(4,'0');}
   }
   if(c==='compras'&&data['status']==='Recebida'&&previous?.['status']!=='Recebida')throw new Error('Use a operação de recebimento.');
   if(c==='compras'&&previous?.['status']==='Recebida')throw new Error('Compra recebida não pode ser alterada.');
  }
  data={...(previous??{}),...data,criadoEm:previous?.['criadoEm']??now,criadoPor:previous?.['criadoPor']??uid,atualizadoEm:now,atualizadoPor:uid};
  extra.push(db.write(c,id,data,old));extra.push(db.write('auditoria',crypto.randomUUID(),{colecao:c,registroId:id,acao:input.action,usuarioId:uid,data:now}));return {writes:extra,result:{...data,id}};
 });
}
