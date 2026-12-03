import { useState } from 'react';
import { MessageCircle, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { deliverFile } from '@/lib/ricardo/download';
import { authHeaders } from '@/lib/ricardo/firebase-browser';
import { whatsappUrl, formatarMensagemOS } from './whatsapp';
import type { RecordData } from '@/lib/ricardo/model';

interface OrderWhatsAppProps {
  order: RecordData;
  customer?: RecordData | undefined;
  vehicle?: RecordData | undefined;
  dirty?: boolean | undefined;
  isQuote?: boolean | undefined;
}

export function OrderWhatsApp({ order, customer, vehicle, dirty = false, isQuote = false }: OrderWhatsAppProps) {
  const [sending, setSending] = useState(false);

  async function handleWhatsApp() {
    if (dirty) {
      toast.warning('Salve as alterações antes de enviar por WhatsApp.');
      return;
    }

    if (!customer?.['telefone']) {
      toast.error('Cliente não possui telefone cadastrado.');
      return;
    }

    setSending(true);
    try {
      const response = await fetch(`/api/os-pdf?id=${encodeURIComponent(order.id)}`, {
        headers: await authHeaders(),
        cache: 'no-store',
      });
      if (!response.ok) {
        throw new Error('Não foi possível compilar o PDF.');
      }
      const blob = await response.blob();
      const filename = `${isQuote ? 'Orcamento' : 'OS'}_${String(order['numero'] ?? 'documento')}.pdf`;
      const mensagem = formatarMensagemOS(order, customer, vehicle, isQuote);
      const urlWhats = whatsappUrl(customer['telefone'], mensagem);

      const file = new File([blob], filename, { type: 'application/pdf' });

      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `${isQuote ? 'Orçamento' : 'OS'} #${order['numero']} - Ricardo Rodas`,
            text: mensagem,
          });
          toast.success('Compartilhamento aberto.');
          return;
        } catch (shareErr) {
          if ((shareErr as Error).name === 'AbortError') return;
        }
      }

      await deliverFile(blob, filename);
      window.open(urlWhats, '_blank', 'noopener,noreferrer');
      toast.success('WhatsApp aberto e PDF baixado para anexar na conversa!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao preparar WhatsApp.');
    } finally {
      setSending(false);
    }
  }

  return (
    <Button
      variant="outline"
      disabled={sending}
      onClick={handleWhatsApp}
      title="Enviar PDF e mensagem pelo WhatsApp"
    >
      {sending ? <LoaderCircle className="animate-spin motion-reduce:animate-none" /> : <MessageCircle className="text-emerald-500" />}
      WhatsApp
    </Button>
  );
}
