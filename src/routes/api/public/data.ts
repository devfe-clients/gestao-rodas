import { createFileRoute } from '@tanstack/react-router';
async function handler({request}:{request:Request}) {
 try {
  if(request.method==='POST'){
   const origin=request.headers.get('Origin');if(!origin || origin!==new URL(request.url).origin)return Response.json({error:'Origem não autorizada.'},{status:403});
   if(!request.headers.get('Content-Type')?.includes('application/json'))return Response.json({error:'Formato inválido.'},{status:415});
   if(Number(request.headers.get('Content-Length')??0)>100000)return Response.json({error:'Solicitação muito grande.'},{status:413});
  }
  const {handleData}=await import('@/lib/ricardo/firebase.server');return Response.json(await handleData(request),{headers:{'Cache-Control':'private, no-store'}});
 } catch(error){
   const msg = error instanceof Error ? error.message : 'Operação recusada.';
   console.error('Data operation failed:', msg);
   const status = msg.includes('Entre na sua conta') || msg.includes('Sem permissão') || msg.includes('não cadastrado') ? 403 : 400;
   return Response.json({ error: msg }, { status, headers: { 'Cache-Control': 'no-store' } });
 }
}
export const Route=createFileRoute('/api/public/data')({server:{handlers:{GET:handler,POST:handler}}});
