# Múltiplos planos por aluno — riscos e caminho seguro

> **Status: adiado.** Não implementar agora. Retomar com: “implementar múltiplos planos por aluno”.

## Overview

Hoje o sistema assume um único `planId` por aluno. Liberar vários planos sem redesenhar cobrança e on-demand quebra pagamentos, agenda e comissões.

**Caso comum (confirmado):** 1 plano mensal + vários on-demand.  
**Abordagem:** coleção `studentPlans`; não liberar só `planIds[]` na marra.  
**Fase 1:** web; mobile depois.

## Situação atual

Cada aluno (`users`, `role: student`) tem **um** campo `planId` apontando para `plans/{id}`. Quase tudo resolve por esse único vínculo:

- Cadastro admin: um `<select>` de plano (`src/views/admin/StudentsManagement.vue`)
- Join do plano: `src/stores/students.js` (`student.plan`)
- Mensalidade esperada / pendentes: `MonthlyPayments.vue`, `PaymentRegistration.vue` — **uma** cobrança por aluno/mês
- On-demand: se o plano é `onDemand`, força `professorId = 'rotation'` e agenda `once`
- Cor/título na agenda e comissão de presença: plano atual do aluno
- iOS/Android também modelam `planId` escalar

Não existe “créditos/aulas restantes” hoje — só preço, `sessionsPerWeek` (mensal) e flag on-demand.

```mermaid
flowchart LR
  student[users_student] -->|planId unico| plan[plans]
  plan --> payments[Mensalidade_e_avulso]
  plan --> schedule[Cor_e_recorrencia]
  plan --> earnings[Comissao_presenca]
```

## Perigos se implementar “na marra” (array de planIds)

1. **Cobrança errada** — “já pagou este mês?” e “pendentes” são por `studentId`.
2. **Conflito mensal vs on-demand** — um único `professorId` não serve aos dois modos ao mesmo tempo.
3. **Preço da aula avulsa** — lista on-demand usa um único `student.plan.price`.
4. **Comissão histórica** — presença usa o plano *atual*.
5. **Agenda** — uma cor/título por aluno.
6. **Mobile** — iOS/Android ficam inconsistentes se só a web mudar.
7. **Sobrescrita** — todo save substitui `planId`; sem histórico de matrícula.

**Conclusão:** o risco alto não é o Firestore — é a lógica de negócio acoplada a um plano.

## Abordagem segura (recomendada)

**Não** começar só com `planIds: []`.

Usar coleção de matrícula + manter `users.planId` como **plano principal** na migração:

```
studentPlans/{id}: {
  companyId, studentId, planId,
  status: active|ended,
  isPrimary: boolean,
  startedAt, endedAt?
}
```

### Regras de produto (caso mais comum)

- **1 plano mensal** ativo → gera a mensalidade (como hoje).
- **Vários planos on-demand** ativos (massagem, fisio avulsa, etc.) → preço/aula próprio; cobrança **por aula**.
- Vários mensais ao mesmo tempo: fora do v1.
- Aulas avulsas devem carregar o `planId` do serviço on-demand.
- `users.planId` = plano mensal (ou primary) para compatibilidade.
- Evolução/anamnese continuam por aluno.

## Registro de pagamento

### Mensalidade

Igual ao fluxo atual: preço do mensal × período + descontos. Pendentes = alunos com mensal ativo e sem pagamento do mês. Grava `planId` do mensal.

### Avulso (cada on-demand)

1. Escolher o aluno.
2. Listar aulas não pagas.
3. Cada aula com o `planId` on-demand correspondente (Massagem vs Fisio).
4. Valor = preço daquele plano.
5. Salvar com `scheduledClassId` + `planId` + `onDemand: true`.

```mermaid
flowchart TD
  student[Aluno]
  monthly[Plano_mensal_unico]
  od1[OnDemand_massagem]
  od2[OnDemand_fisio]
  payMonth[Pagamento_mensal]
  payClass[Pagamento_por_aula]
  student --> monthly --> payMonth
  student --> od1 --> payClass
  student --> od2 --> payClass
```

### O que o admin vê

- “Mensal: Pilates R$ 200 · Avulsos: Massagem R$ 80/aula, Fisio R$ 120/aula”
- Registrar mensalidade → só o mensal
- Registrar avulso → aula + plano on-demand

## Ordem de trabalho (quando for implementar)

1. Modelo `studentPlans` + dual-write (`planId` principal espelhado).
2. UI admin: adicionar/remover planos do aluno.
3. Pagamentos: mensal + avulso com `planId` por aula.
4. Agenda/presença: regra explícita (principal vs plano da aula).
5. Migração: criar `studentPlans` a partir do `planId` atual.
6. Mobile na fase seguinte.

## Checklist (adiado)

- [x] Confirmar caso comum: 1 mensal + vários on-demand
- [ ] `studentPlans` + dual-write
- [ ] Web: UI aluno + pagamentos
- [ ] Migrar `planId` existente
- [ ] iOS/Android após web estável
