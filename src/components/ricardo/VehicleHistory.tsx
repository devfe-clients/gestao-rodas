import { Link } from '@tanstack/react-router';
import { X, ChevronRight, ClipboardList } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useStore } from '@/lib/ricardo/store';
import { moneyBR, dataBR, totals, schemas, type RecordData } from '@/lib/ricardo/model';
import { Status } from './Page';

export function ResumoVeiculo({ veiculoId }: { veiculoId: string }) {
  const store = useStore();
  const ordens = store.data.ordens.filter(o => o['veiculoId'] === veiculoId);
  if (!ordens.length) return <span className="text-muted-foreground text-xs">Nenhum</span>;
  return (
    <span className="text-xs font-semibold">
      {ordens.length} {ordens.length === 1 ? 'OS' : 'OSs'}
    </span>
  );
}

export function VehicleHistory({ veiculo, onClose }: { veiculo: RecordData | null; onClose: () => void }) {
  const store = useStore();
  if (!veiculo) return null;

  const cliente = store.data.clientes.find(c => c.id === veiculo['clienteId']);
  const ordens = store.data.ordens.filter(o => o['veiculoId'] === veiculo.id);

  return (
    <Dialog open={!!veiculo} onOpenChange={v => { if (!v) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Histórico — {String(veiculo['placa'])} ({String(veiculo['modelo'])})</span>
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Cliente: <strong>{String(cliente?.['nome'] ?? 'Não informado')}</strong> · {ordens.length} atendimento(s)
          </p>
        </DialogHeader>

        <div className="space-y-3 mt-2">
          {!ordens.length ? (
            <div className="empty-state py-8">
              <ClipboardList size={28} />
              <p className="text-sm">Nenhum atendimento registrado para este veículo.</p>
            </div>
          ) : (
            ordens.map(o => {
              let total = 0;
              let parsedItens: Array<{ descricao: string; quantidade: number; valor: number }> = [];
              try {
                const parsed = schemas.ordens.parse(o);
                total = totals(parsed.itens, parsed.desconto, parsed.sinal).total;
                parsedItens = parsed.itens;
              } catch {
                total = 0;
              }

              return (
                <div key={o.id} className="border border-border rounded-lg p-3 bg-card space-y-2">
                  <div className="flex items-center justify-between border-b border-border/50 pb-2">
                    <div className="flex items-center gap-2">
                      <strong className="text-primary text-sm">OS #{String(o['numero'])}</strong>
                      <span className="text-xs text-muted-foreground">{dataBR(o['emissao'] ?? o['previsao'])}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Status value={o['status']} />
                      <Button asChild size="sm" variant="ghost" className="h-7 px-2">
                        <Link to="/os/$id" params={{ id: o.id }}>
                          Abrir <ChevronRight size={14} />
                        </Link>
                      </Button>
                    </div>
                  </div>

                  <div className="text-xs space-y-1">
                    {parsedItens.map((it, idx) => (
                      <div key={idx} className="flex justify-between text-muted-foreground">
                        <span>{it.quantidade}x {it.descricao}</span>
                        <span>{moneyBR(it.valor * it.quantidade)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end pt-1 border-t border-border/40 font-semibold text-xs">
                    <span>Total: {moneyBR(total)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
