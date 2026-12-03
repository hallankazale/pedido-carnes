import test from 'node:test';
import assert from 'node:assert/strict';
import {campaigns,deadline,parseDay,shiftDay,taskStatus,normalizeTask} from './domain.mjs';
test('Dia D em dezembro 2026 e separação da sexta',()=>{const list=campaigns('2026-12-02');assert.ok(list.some(c=>c.name==='Dia D'&&c.start==='2026-12-12'));assert.ok(list.some(c=>c.start==='2026-12-11'&&c.end==='2026-12-11'));});
test('campanha em andamento na terça',()=>assert.ok(campaigns('2026-12-08').some(c=>c.start==='2026-12-07'&&c.end==='2026-12-08')));
test('prazo cruza ano e valida antecedência',()=>{assert.equal(deadline('2027-01-02',3),'2026-12-30');assert.throws(()=>deadline('2027-01-02',-1));});
test('calendário rejeita datas inválidas e respeita bissexto',()=>{assert.throws(()=>parseDay('2026-02-30'));assert.equal(shiftDay('2028-02-28',1),'2028-02-29');});
test('estados de prioridade',()=>{const today='2026-12-02';assert.equal(taskStatus({due:'2026-12-01',done:false},today),'Atrasado');assert.equal(taskStatus({due:today,done:false},today),'Comprar hoje');assert.equal(taskStatus({due:'2026-12-03',done:false},today),'Comprar amanhã');assert.equal(taskStatus({due:'2026-12-01',done:true},today),'Concluído');});
test('dados da compra e unidade',()=>{const t={id:'1',product:'Costela',supplier:'',campaign:'Livre',quantity:25,unit:'kg',delivery:'2026-12-05',due:'2026-12-03',notes:'',done:false};assert.equal(normalizeTask(t).quantity,25);assert.throws(()=>normalizeTask({...t,quantity:0}));assert.throws(()=>normalizeTask({...t,due:'2026-12-06'}));});
