import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Save, Printer, Check, Plus, Trash2, Download, LoaderCircle, ClipboardList, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useStore } from '@/lib/ricardo/store';
import { business, schemas, totals, moneyBR, dataBR, type RecordData } from '@/lib/ricardo/model';
import { PageHeading, Status } from './Page';
import { authHeaders } from '@/lib/ricardo/firebase-browser';
import { deliverFile } from '@/lib/ricardo/download';
export function OrderDetail({id}:{id:string}){const store=useStore();const saved=store.data.ordens.find(o=>o.id===id);const [draft,setDraft]=useState<RecordData|null>(null);const [tab,setTab]=useState('Resumo');const [generating,setGenerating]=useState(false);const [pdf,setPdf]=useState<{blob:Blob;filename:string}|null>(null);const order=draft??saved;if(!order)return <div className="empty-state"><ClipboardList/><h1>OS não encontrada</h1><Button asChild><Link to="/os">Voltar às ordens</Link></Button></div>;const parsed=schemas.ordens.parse(order);const t=totals(parsed.itens,parsed.desconto,parsed.sinal);const customer=store.data.clientes.find(c=>c.id===order['clienteId']);const vehicle=store.data.veiculos.find(v=>v.id===order['veiculoId']);const locked=order['finalizada']===true;function update(p:Record<string,unknown>){setPdf(null);setDraft({...order,...p} as RecordData);}
 async function preparePdf(){setGenerating(true);setPdf(null);try{if(draft){await store.save('ordens',draft);setDraft(null);}const response=await fetch(`/api/os-pdf?id=${encodeURIComponent(id)}`,{headers:await authHeaders(),cache:'no-store'});if(!response.ok){const payload=await response.json().catch(()=>({}));throw new Error(payload.error??'Não foi possível gerar o PDF.');}if(!response.headers.get('Content-Type')?.includes('application/pdf'))throw new Error('O servidor não devolveu um PDF válido.');const filename=response.headers.get('Content-Disposition')?.match(/filename="([a-zA-Z0-9_-]+\.pdf)"/)?.[1]??'OS.pdf';setPdf({blob:await response.blob(),filename});toast.success('PDF pronto para baixar.');}catch(error){toast.error(error instanceof Error?error.message:'Não foi possível gerar o PDF.');}finally{setGenerating(false);}}
 async function save(){try{if(!order)return;await store.save('ordens',order);setDraft(null);toast.success('OS salva.');}catch(e){toast.error((e as Error).message);}}
 return <><div className="back-link"><Link to="/os"><ArrowLeft size={15}/>Ordens de serviço</Link></div><PageHeading eyebrow="ATENDIMENTO" title={`Ordem de serviço #${String(order['numero'])}`} subtitle={`${String(customer?.['nome']??'')} · ${String(vehicle?.['modelo']??'')} · ${String(vehicle?.['placa']??'')}`} actions={<><Status value={order['status']}/><Button variant="outline" disabled={generating} onClick={()=>{if(pdf){void deliverFile(pdf.blob,pdf.filename).catch(()=>toast.error('Não foi possível baixar o PDF.'));}else{void preparePdf();}}}>{generating?<LoaderCircle className="animate-spin motion-reduce:animate-none"/>:<Download/>}{generating?'Gerando PDF…':pdf?'Baixar PDF':'Gerar PDF'}</Button><Button variant="outline" onClick={()=>{setTab('Documento');setTimeout(()=>window.print(),150);}}><Printer/>Imprimir</Button><Button disabled={locked||generating} onClick={save}><Save/>Salvar OS</Button></>}/><div className="section-tabs order-tabs">{['Resumo','Itens e serviços','Checklist','Documento'].map(s=><Button key={s} variant="ghost" className={tab===s?'selected':''} onClick={()=>setTab(s)}>{s==='Documento'?<FileText/>:s==='Resumo'?<ClipboardList/>:null}{s}</Button>)}</div>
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
 {tab==='Itens e serviços'&&<section className="order-items"><div className="section-heading"><h2>Produtos e serviços</h2><Button disabled={locked} variant="outline" onClick={()=>update({itens:[...parsed.itens,{descricao:'Novo serviço',quantidade:1,valor:0}]})}><Plus/>Adicionar item</Button></div><div className="table-wrap"><table className="data-table"><thead><tr><th>PRODUTO / SERVIÇO</th><th>QUANTIDADE</th><th>VALOR UNITÁRIO</th><th>TOTAL</th><th/></tr></thead><tbody>{parsed.itens.map((item,index)=><tr key={index}><td><select aria-label={`Produto do item ${index+1}`} disabled={locked} value={item.produtoId??''} onChange={e=>{const p=store.data.estoque.find(p=>p.id===e.target.value);update({itens:parsed.itens.map((i,n)=>n===index?{...i,produtoId:e.target.value,descricao:p?String(p['nome']):'Serviço',valor:p?Number(p['preco']):0}:i)});}}><option value="">Serviço avulso</option>{store.data.estoque.map(p=><option key={p.id} value={p.id}>{String(p['nome'])} · {String(p['medida'])}</option>)}</select><input aria-label={`Descrição do item ${index+1}`} disabled={locked||!!item.produtoId} value={item.descricao} onChange={e=>update({itens:parsed.itens.map((i,n)=>n===index?{...i,descricao:e.target.value}:i)})}/></td><td><input aria-label={`Quantidade do item ${index+1}`} type="number" min="1" disabled={locked} value={item.quantidade} onChange={e=>update({itens:parsed.itens.map((i,n)=>n===index?{...i,quantidade:Math.max(1,Number(e.target.value))}:i)})}/></td><td><input aria-label={`Valor do item ${index+1}`} type="number" min="0" step="0.01" disabled={locked||!!item.produtoId} value={item.valor} onChange={e=>update({itens:parsed.itens.map((i,n)=>n===index?{...i,valor:Number(e.target.value)}:i)})}/></td><td><strong>{moneyBR(item.valor*item.quantidade)}</strong></td><td><Button aria-label={`Excluir item ${index+1}`} size="icon" variant="ghost" disabled={locked||parsed.itens.length===1} onClick={()=>update({itens:parsed.itens.filter((_,n)=>n!==index)})}><Trash2/></Button></td></tr>)}</tbody></table></div><div className="items-total">Total <strong>{moneyBR(t.total)}</strong></div></section>}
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
          <small>{dataBR(order['emissao'])}</small>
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
