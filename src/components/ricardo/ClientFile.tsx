import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Car, FileText, MessageCircle, Pencil, Plus, ClipboardList, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useStore } from '@/lib/ricardo/store';
import { moneyBR, dataBR, formatDocumento, totals, schemas, type RecordData } from '@/lib/ricardo/model';
import { PageHeading, Status, EntityDialog } from './Page';
import { NewOrderDialog } from './Management';
import { VehicleHistory } from './VehicleHistory';
import { whatsappUrl } from '@/lib/ricardo/whatsapp';

export function ClientFile({ id }: { id: string }) {
  const store = useStore();
  const cliente = store.data.clientes.find(c => c.id === id);

  const [editClient, setEditClient] = useState<RecordData | null>(null);
  const [vehicleModal, setVehicleModal] = useState<RecordData | null>(null);
  const [vehicleHist, setVehicleHist] = useState<RecordData | null>(null);
  const [newOrder, setNewOrder] = useState<'os' | 'orcamento' | null>(null);

  if (!cliente) {
    return (
      <div className="empty-state">
        <ClipboardList />
        <h1>Cliente não encontrado</h1>
        <Button asChild><Link to="/clientes">Voltar aos clientes</Link></Button>
      </div>
    );
  }

  const veiculos = store.data.veiculos.filter(v => v['clienteId'] === id);
  const ordens = store.data.ordens.filter(o => o['clienteId'] === id);
  const orcamentos = store.data.orcamentos.filter(o => o['clienteId'] === id);

  return (
    <>
      <div className="back-link">
        <Link to="/clientes"><ArrowLeft size={15} />Clientes</Link>
      </div>

      <PageHeading
        eyebrow="FICHA DO CLIENTE"
        title={String(cliente['nome'])}
        subtitle={cliente['telefone'] ? String(cliente['telefone']) : 'Sem telefone cadastrado'}
        actions={
          <>
            <Button variant="outline" onClick={() => setEditClient(cliente)}>
              <Pencil />Editar
            </Button>
            {cliente['telefone'] && (
              <Button
                variant="outline"
                onClick={() => window.open(whatsappUrl(cliente['telefone'], `Olá ${cliente['nome']}, tudo bem?`), '_blank')}
              >
                <MessageCircle className="text-emerald-500" />WhatsApp
              </Button>
            )}
            <Button variant="outline" onClick={() => setVehicleModal({ id: crypto.randomUUID(), clienteId: id, placa: '', modelo: '', ano: 2026, cor: '', km: 0 })}>
              <Car /><Plus />Veículo
            </Button>
            <Button onClick={() => setNewOrder('os')}>
              <Plus />Nova OS
            </Button>
            <Button variant="outline" onClick={() => setNewOrder('orcamento')}>
              <Plus />Novo orçamento
            </Button>
          </>
        }
      />

      <div className="space-y-6">
        <section className="bg-card border border-border rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Dados cadastrais</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-xs text-muted-foreground block">CPF / CNPJ</span>
              <strong>{cliente['documento'] ? formatDocumento(cliente['documento']) : '—'}</strong>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Telefone</span>
              <strong>{String(cliente['telefone'] ?? '—')}</strong>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">E-mail</span>
              <span>{String(cliente['email'] || '—')}</span>
            </div>
            <div className="md:col-span-2">
              <span className="text-xs text-muted-foreground block">Endereço</span>
              <span>{String(cliente['endereco'] || '—')}</span>
            </div>
            {cliente['observacoes'] && (
              <div className="md:col-span-3">
                <span className="text-xs text-muted-foreground block">Observações</span>
                <p className="text-xs bg-muted/40 p-2 rounded">{String(cliente['observacoes'])}</p>
              </div>
            )}
          </div>
        </section>

        <section className="bg-card border border-border rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Veículos ({veiculos.length})
            </h2>
            <Button size="sm" variant="outline" onClick={() => setVehicleModal({ id: crypto.randomUUID(), clienteId: id, placa: '', modelo: '', ano: 2026, cor: '', km: 0 })}>
              <Plus size={14} />Cadastrar veículo
            </Button>
          </div>

          {!veiculos.length ? (
            <p className="text-xs text-muted-foreground py-2">Nenhum veículo vinculado a este cliente.</p>
          ) : (
            <div className="divide-y divide-border/50">
              {veiculos.map(v => (
                <div key={v.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <strong className="text-sm">{String(v['placa'])}</strong> — <span>{String(v['modelo'])}</span>
                    <small className="text-xs text-muted-foreground block">
                      Ano: {String(v['ano'] || '—')} · Cor: {String(v['cor'] || '—')} · KM: {String(v['km'] || '0')}
                    </small>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => setVehicleHist(v)}>
                      Histórico
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => setVehicleModal(v)}>
                      <Pencil size={15} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-card border border-border rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Ordens de serviço ({ordens.length})
            </h2>
            <Button size="sm" variant="outline" onClick={() => setNewOrder('os')}>
              <Plus size={14} />Nova OS
            </Button>
          </div>

          {!ordens.length ? (
            <p className="text-xs text-muted-foreground py-2">Nenhuma ordem de serviço cadastrada.</p>
          ) : (
            <div className="divide-y divide-border/50">
              {ordens.map(o => {
                let total = 0;
                try {
                  const p = schemas.ordens.parse(o);
                  total = totals(p.itens, p.desconto, p.sinal).total;
                } catch { total = 0; }
                const v = store.data.veiculos.find(vec => vec.id === o['veiculoId']);

                return (
                  <div key={o.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <strong className="text-sm text-primary">OS #{String(o['numero'])}</strong>
                      <span className="text-xs text-muted-foreground ml-2">
                        {dataBR(o['emissao'] ?? o['previsao'])} · {String(v?.['modelo'] ?? 'Veículo')} ({String(v?.['placa'] ?? '—')})
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Status value={o['status']} />
                      <strong className="text-sm">{moneyBR(total)}</strong>
                      <Button asChild size="sm" variant="ghost">
                        <Link to="/os/$id" params={{ id: o.id }}>
                          Abrir <ChevronRight size={14} />
                        </Link>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-card border border-border rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Orçamentos ({orcamentos.length})
            </h2>
            <Button size="sm" variant="outline" onClick={() => setNewOrder('orcamento')}>
              <Plus size={14} />Novo orçamento
            </Button>
          </div>

          {!orcamentos.length ? (
            <p className="text-xs text-muted-foreground py-2">Nenhum orçamento registrado.</p>
          ) : (
            <div className="divide-y divide-border/50">
              {orcamentos.map(o => {
                let total = 0;
                try {
                  const p = schemas.ordens.parse(o);
                  total = totals(p.itens, p.desconto, p.sinal).total;
                } catch { total = 0; }
                const v = store.data.veiculos.find(vec => vec.id === o['veiculoId']);

                return (
                  <div key={o.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <strong className="text-sm text-primary">Orçamento #{String(o['numero'])}</strong>
                      <span className="text-xs text-muted-foreground ml-2">
                        {dataBR(o['emissao'] ?? o['previsao'])} · {String(v?.['modelo'] ?? 'Veículo')} ({String(v?.['placa'] ?? '—')})
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Status value={o['status']} />
                      <strong className="text-sm">{moneyBR(total)}</strong>
                      <Button asChild size="sm" variant="ghost">
                        <Link to="/os/$id" params={{ id: o.id }}>
                          Abrir <ChevronRight size={14} />
                        </Link>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <EntityDialog
        collection="clientes"
        value={editClient}
        onClose={() => setEditClient(null)}
        onSave={async r => {
          await store.save('clientes', r);
          setEditClient(null);
          toast.success('Cliente atualizado.');
        }}
      />

      <EntityDialog
        collection="veiculos"
        value={vehicleModal}
        onClose={() => setVehicleModal(null)}
        onSave={async r => {
          await store.save('veiculos', r);
          setVehicleModal(null);
          toast.success('Veículo salvo.');
        }}
      />

      <VehicleHistory veiculo={vehicleHist} onClose={() => setVehicleHist(null)} />

      <NewOrderDialog
        open={!!newOrder}
        onClose={() => setNewOrder(null)}
        quotes={newOrder === 'orcamento'}
        clienteInicial={id}
      />
    </>
  );
}
