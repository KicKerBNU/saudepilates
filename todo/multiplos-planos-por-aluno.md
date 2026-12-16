# Múltiplos planos por aluno — riscos e caminho seguro

> **Status: implementado (fase 1 web + PWA).**  
> O PWA é o mesmo app Vue (`vite-plugin-pwa`) — já usa multiplano.  
> Nativos iOS/Android ficam para depois.  
> Migrar dados legados: `node scripts/migrate-student-plans.mjs [--dry-run] <adminEmail> <password>`

## Overview

**Caso comum:** 1 plano mensal + vários on-demand.  
**Abordagem:** coleção `studentPlans`; dual-write de `users.planId` como plano principal.  
**Fase 1:** web + PWA (feita); apps nativos depois.

## Situação atual (pós fase 1)

Cada aluno pode ter matrículas em `studentPlans` (1 mensal + N on-demand). `users.planId` espelha o plano principal (mensal se houver).

- Cadastro admin/recepção: mensal + checkboxes avulsos
- Join: `students.js` + `utils/studentPlans.js`
- Mensalidade: preço do mensal; pendentes ignoram pagamentos `onDemand`
- On-demand: `scheduledClasses.planId` + pagamento por aula com `planId`
- Agenda (admin/professor/PWA): seletor de plano ao agendar
- Listas do professor: badges mensal + avulsos

## Modelo

```
studentPlans/{id}: {
  companyId, studentId, planId,
  status: active|ended,
  isPrimary: boolean,
  startedAt, endedAt?
}
```

## Checklist

- [x] Confirmar caso comum: 1 mensal + vários on-demand
- [x] `studentPlans` + dual-write
- [x] Web + PWA: UI aluno + pagamentos + agenda
- [x] Script migrar `planId` → `studentPlans`
- [ ] iOS/Android nativos após web estável
- [x] E2E Playwright (`yarn test:e2e`) + passo a passo em `e2e/PASSO-A-PASSO-MULTIPLANOS.md`
