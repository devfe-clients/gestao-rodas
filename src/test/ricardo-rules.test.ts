import {describe,it,expect} from 'vitest';
import {authorize,business,totals,schemas} from '@/lib/ricardo/model';
import {operationSchema} from '@/lib/ricardo/operations';
describe('Ricardo rules',()=>{
 it('keeps the 30 day collection term',()=>expect(business.avisoRetirada).toBe(30));
 it('allows more than two user records (no artificial account cap)',()=>{const users=Array.from({length:3},(_,i)=>schemas.usuarios.parse({nome:`Usuario ${i}`,email:`user${i}@example.com`,perfil:'administrativo',ativo:true}));expect(users).toHaveLength(3);});
 it('computes money without trusting a supplied total',()=>{const o=schemas.ordens.parse({clienteId:'c1',veiculoId:'v1',previsao:'2026-11-19',itens:[{descricao:'Pneu',quantidade:2,valor:329.9}],sinal:200,total:1});expect(totals(o.itens,o.desconto,o.sinal)).toEqual({subtotal:659.8,total:659.8,restante:459.8});expect('total' in o).toBe(false);});
 it('rejects an excessive deposit',()=>expect(()=>totals([{descricao:'Serviço',quantidade:1,valor:100}],0,101)).toThrow());
 it('rejects inactive users even with admin role',()=>expect(()=>authorize({ativo:false,perfil:'admin'},'estoque','save')).toThrow());
 it('rejects frontend role elevation payloads',()=>expect(()=>operationSchema.parse({collection:'usuarios',action:'save',perfil:'admin'})).toThrow());
 it('rejects unknown roles',()=>expect(()=>authorize({ativo:true,perfil:'owner-from-browser'},'usuarios','save')).toThrow());
 it('denies administrative stock adjustments',()=>expect(()=>authorize({ativo:true,perfil:'administrativo'},'estoque','adjust')).toThrow());
 it('allows active administrator to add users',()=>expect(()=>authorize({ativo:true,perfil:'admin'},'usuarios','save')).not.toThrow());
 it('rejects negative stock',()=>expect(()=>schemas.estoque.parse({nome:'Pneu',categoria:'Pneu',quantidade:-1,custo:100,preco:200})).toThrow());
 it('accepts specialized wheel dimensions',()=>{const p=schemas.estoque.parse({nome:'Roda',categoria:'Roda',furacao:'5x100',tala:'7',aro:'17',acabamento:'Diamantado',condicao:'Reformado',quantidade:4,custo:200,preco:300});expect([p.furacao,p.tala,p.aro,p.acabamento]).toEqual(['5x100','7','17','Diamantado']);});
});
