import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, Save, Printer, Check, Plus, Trash2, Download, LoaderCircle, ClipboardList, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useStore } from '@/lib/ricardo/store';
import { business, schemas, totals, moneyBR, dataBR, type RecordData } from '@/lib/ricardo/model';
import { PageHeading, Status } from './Page';
import { OrderItems } from './OrderItems';
import { OrderWhatsApp } from './OrderWhatsApp';
import { authHeaders } from '@/lib/ricardo/firebase-browser';
import { deliverFile } from '@/lib/ricardo/download';
export function OrderDetail({id}:{id:string}){const navigate=useNavigate();const store=useStore();const isQuote=!store.data.ordens.some(o=>o.id===id)&&store.data.orcamentos.some(o=>o.id===id);
const saved=store.data.ordens.find(o=>o.id===id)??store.data.orcamentos.find(o=>o.id===id);const collection=isQuote?'orcamentos':'ordens';const [draft,setDraft]=useState<RecordData|null>(null);const [tab,setTab]=useState('Resumo');const [generating,setGenerating]=useState(false);const [pdf,setPdf]=useState<{blob:Blob;filename:string}|null>(null);const order=draft??saved;if(!order)return <div className="empty-state"><ClipboardList/><h1>{isQuote?'Orçamento não encontrado':'OS não encontrada'}</h1><Button asChild><Link to={isQuote?'/orcamentos':'/os'}>{isQuote?'Voltar aos orçamentos':'Voltar às ordens'}</Link></Button></div>;const parsed=schemas.ordens.parse(order);const t=totals(parsed.itens,parsed.desconto,parsed.sinal);const customer=store.data.clientes.find(c=>c.id===order['clienteId']);const vehicle=store.data.veiculos.find(v=>v.id===order['veiculoId']);const locked=order['finalizada']===true;function update(p:Record<string,unknown>){setPdf(null);setDraft({...order,...p} as RecordData);}
 async function preparePdf(){setGenerating(true);setPdf(null);try{if(draft){await store.save('ordens',draft);setDraft(null);}const response=await fetch(`/api/os-pdf?id=${encodeURIComponent(id)}`,{headers:await authHeaders(),cache:'no-store'});if(!response.ok){const payload=await response.json().catch(()=>({}));throw new Error(payload.error??'Não foi possível gerar o PDF.');}if(!response.headers.get('Content-Type')?.includes('application/pdf'))throw new Error('O servidor não devolveu um PDF válido.');const filename=response.headers.get('Content-Disposition')?.match(/filename="([a-zA-Z0-9_-]+\.pdf)"/)?.[1]??'OS.pdf';setPdf({blob:await response.blob(),filename});toast.success('PDF pronto para baixar.');}catch(error){toast.error(error instanceof Error?error.message:'Não foi possível gerar o PDF.');}finally{setGenerating(false);}}
 async function save(){try{if(!order)return;await store.save('ordens',order);setDraft(null);toast.success('OS salva.');}catch(e){toast.error((e as Error).message);}}
 return <><div className="back-link"><Link to="/os"><ArrowLeft size={15}/>Ordens de serviço</Link></div><PageHeading eyebrow="ATENDIMENTO" title={`Ordem de serviço #${String(order['numero'])}`} subtitle={`${String(customer?.['nome']??'')} · ${String(vehicle?.['modelo']??'')} · ${String(vehicle?.['placa']??'')}`} actions={<><Status value={order['status']}/><Button variant="outline" disabled={generating} onClick={()=>{if(pdf){void deliverFile(pdf.blob,pdf.filename).catch(()=>toast.error('Não foi possível baixar o PDF.'));}else{void preparePdf();}}}>{generating?<LoaderCircle className="animate-spin motion-reduce:animate-none"/>:<Download/>}{generating?'Gerando PDF…':pdf?'Baixar PDF':'Gerar PDF'}</Button><Button variant="outline" onClick={()=>{setTab('Documento');setTimeout(()=>window.print(),150);}}><Printer/>Imprimir</Button> <Button disabled={locked||generating} onClick={save}><Save/>{isQuote?'Salvar orçamento':'Salvar OS'}</Button><OrderWhatsApp order={order} customer={customer} vehicle={vehicle} dirty={draft!==null} isQuote={isQuote}/>{isQuote?<Button variant="outline" onClick={async()=>{try{await store.action('orcamentos',order.id,'convert');toast.success('Orçamento convertido em OS.');}catch(e){toast.error((e as Error).message);}}}>Virar OS</Button>:!locked?<Button variant="outline" onClick={async()=>{try{await store.action('ordens',order.id,'convert');toast.success('OS convertida em orçamento.');void navigate({to:'/orcamentos'});}catch(e){toast.error((e as Error).message);}}}>Virar orçamento</Button>:null}<Button variant="outline" className="text-destructive hover:text-destructive" onClick={async()=>{if(confirm(`Deseja excluir ${isQuote?'o orçamento':'a OS'} #${order['numero']}?`)){try{await store.action(collection,order.id,'delete');toast.success(isQuote?'Orçamento excluído.':'OS excluída.');void navigate({to:isQuote?'/orcamentos':'/os'});}catch(e){toast.error((e as Error).message);}}}}><Trash2/>Excluir</Button>

</>}
/><div className="section-tabs order-tabs">{['Resumo','Itens e serviços','Checklist','Documento'].map(s=><Button key={s} variant="ghost" className={tab===s?'selected':''} onClick={()=>setTab(s)}>{s==='Documento'?<FileText/>:s==='Resumo'?<ClipboardList/>:null}{s}</Button>)}</div>
 {tab==='Resumo'&&<div className="order-summary"><section><h2>Dados do atendimento</h2><div className="form-grid"><label>Cliente<input readOnly value={String(customer?.['nome']??'')}/></label><label>Veículo<input readOnly value={`${String(vehicle?.['modelo'])} · ${String(vehicle?.['placa'])}`}/></label><label>Previsão de entrega<input type="date" disabled={locked} value={parsed.previsao} onChange={e=>update({previsao:e.target.value})}/></label><label>Forma de pagamento<select value={parsed.pagamento} disabled={locked} onChange={e=>update({pagamento:e.target.value})}>{['PIX','Mercado Pago','Dinheiro','Cartão de Crédito'].map(p=><option key={p}>{p}</option>)}</select></label>            <label>
              Desconto (R$)
              <input
                type="number"
                min="0"
                step="0.01"
                disabled={locked}
                value={parsed.desconto === 0 ? '' : parsed.desconto}
                placeholder="0,00"
                onChange={e => {
                  const val = e.target.value === '' ? 0 : Number(e.target.value);
                  try {
                    totals(parsed.itens, val, parsed.sinal);
                    update({ desconto: val });
                  } catch {
                    toast.error('Desconto inválido.');
                  }
                }}
              />
            </label>
            <label>
              Sinal recebido (R$)
              <input
                type="number"
                min="0"
                step="0.01"
                disabled={locked}
                value={parsed.sinal === 0 ? '' : parsed.sinal}
                placeholder="0,00"
                onChange={e => {
                  const val = e.target.value === '' ? 0 : Number(e.target.value);
                  try {
                    totals(parsed.itens, parsed.desconto, val);
                    update({ sinal: val });
                  } catch {
                    toast.error('Sinal maior que o total.');
                  }
                }}
              />
            </label>
</div><label className="block-label">Observações<textarea disabled={locked} value={parsed.observacoes} onChange={e=>update({observacoes:e.target.value})}/></label></section><section className="order-totals"><h2>Resumo financeiro</h2><div><span>Produtos e serviços</span><strong>{moneyBR(t.subtotal)}</strong></div><div><span>Desconto</span><strong>{moneyBR(parsed.desconto)}</strong></div><div className="total-line"><span>Total da OS</span><strong>{moneyBR(t.total)}</strong></div><div><span>Sinal recebido</span><strong>{moneyBR(parsed.sinal)}</strong></div><div className="remaining-line"><span>Restante</span><strong>{moneyBR(t.restante)}</strong></div><Button disabled={locked} className="w-full" onClick={async()=>{try{if(draft)await store.save('ordens',draft);await store.action('ordens',id,'finalize');setDraft(null);toast.success('OS finalizada. Estoque e financeiro atualizados.');}catch(e){toast.error((e as Error).message);}}}><Check/>{locked?'OS finalizada':'Finalizar serviço'}</Button></section></div>}
 {tab==='Itens e serviços'&&<OrderItems itens={parsed.itens} locked={locked} onChange={itens=>update({itens})}/>}
{tab==='Checklist'&&<section className="checklist-section"><h2>Conferência de entrada e entrega</h2><div className="checklist-grid">{['Tampas','Anéis','Parafusos','Estepe','Pneus','Balanceamento'].map(k=><label key={k}><input type="checkbox" disabled={locked} checked={parsed.checklist[k]??false} onChange={e=>update({checklist:{...parsed.checklist,[k]:e.target.checked}})}/><span>{k}</span></label>)}</div><label className="block-label">Observações do recebimento<textarea disabled={locked} value={parsed.observacoes} onChange={e=>update({observacoes:e.target.value})}/></label></section>}
 {tab==='Documento'&&<div className="document-stage"><Document order={order} customer={customer} vehicle={vehicle} config={store.data.configuracoes[0]}/></div>}</>;
}
export function Document({order,customer,vehicle,config}:{order:RecordData;customer?:RecordData|undefined;vehicle?:RecordData|undefined;config?:RecordData|undefined}){
  const parsed = schemas.ordens.parse(order);
  const t = totals(parsed.itens, parsed.desconto, parsed.sinal);
  return (
    <article className="os-document">
      <header className="document-header">
        <div className="document-brand">
          <img
            src="/logo.png"
            alt="Ricardo Rodas e Pneus"
            className="h-14 w-14 rounded-full object-cover"
          />
          <div>
            <h2>RICARDO</h2>
            <strong>RODAS E PNEUS</strong>
            <small>Reforma de rodas · Pneus · Alinhamento</small>
          </div>
        </div>
        <div className="document-number">
          <span>ORDEM DE SERVIÇO</span>
          <strong>Nº {String(order['numero'])}</strong>
          <small>{dataBR(order['emissao']??order['criadoEm'])}</small>
        </div>
      </header>
      <div className="document-contact">
        <strong>{String(config?.['nome'] ?? business.nome)}</strong>
        <span>CNPJ {String(config?.['cnpj'] ?? business.cnpj)}</span>
        <span>{String(config?.['endereco'] ?? business.endereco)}</span>
        <span>{String(config?.['telefone'] ?? business.telefone)} / {business.telefone2}</span>
      </div>
      <div className="document-customer">
        <p><b>CLIENTE:</b> {String(customer?.['nome'] ?? '')}</p>
        <p><b>TELEFONE:</b> {String(customer?.['telefone'] ?? '')}</p>
        <p><b>ENDEREÇO:</b> {String(customer?.['endereco'] ?? '')}</p>
        <p><b>VEÍCULO:</b> {String(vehicle?.['modelo'] ?? '')}</p>
        <p><b>PLACA:</b> {String(vehicle?.['placa'] ?? '')}</p>
        <p><b>PREVISÃO:</b> {dataBR(parsed.previsao)}</p>
      </div>
<table><thead><tr><th>QTD.</th><th>DESCRIÇÃO DO SERVIÇO / PRODUTO</th><th>UNITÁRIO</th><th>VALOR</th></tr></thead><tbody>{parsed.itens.map((i,n)=><tr key={n}><td>{i.quantidade}</td><td>{i.descricao}</td><td>{moneyBR(i.valor)}</td><td>{moneyBR(i.valor*i.quantidade)}</td></tr>)}{Array.from({length:Math.max(0,7-parsed.itens.length)},(_,n)=><tr key={`empty-${n}`} className="blank-document-row"><td>&nbsp;</td><td/><td/><td/></tr>)}</tbody></table><div className="document-checklist">{['Tampas','Anéis','Parafusos','Estepe','Pneus','Balanceamento'].map(k=><span key={k}>{parsed.checklist[k]?'☑':'☐'} {k}</span>)}</div><div className="document-notes"><b>OBSERVAÇÕES:</b><p>{parsed.observacoes||'—'}</p></div><div className="document-totals"><div><span>SINAL</span><strong>{moneyBR(parsed.sinal)}</strong></div><div><span>RESTANTE</span><strong>{moneyBR(t.restante)}</strong></div><div><span>TOTAL</span><strong>{moneyBR(t.total)}</strong></div></div><div className="document-terms"><strong>ATENÇÃO</strong><p>Os produtos e serviços deverão ser retirados em até {String(config?.['avisoRetirada']??business.avisoRetirada)} dias. Confira os itens e as condições no momento da retirada.</p></div><div className="document-signatures"><span>Assinatura do cliente</span><span>Responsável pela entrega</span></div><div className="document-stub"><strong>COMPROVANTE DO CLIENTE · OS Nº {String(order['numero'])}</strong><p>{String(customer?.['nome']??'')} · {String(vehicle?.['placa']??'')} · Previsão: {dataBR(parsed.previsao)}</p><p>Sinal: {moneyBR(parsed.sinal)} &nbsp; Restante: {moneyBR(t.restante)} &nbsp; Total: {moneyBR(t.total)}</p><small>{business.telefone} · {business.telefone2}</small></div></article>
  );
}
