# Passo a passo — regressão multiplos planos por aluno

Use este checklist depois de mudanças em `studentPlans`, cadastro de alunos, agenda ou pagamentos.  
Contas no `.env`: `VITE_TEST_USER_*` (admin), `VITE_TEST_RECEPTION_*`, `VITE_TEST_PROFESSOR_*`.

Pré-requisito: `yarn dev` rodando e, se ainda não migrou dados legados:

```bash
node scripts/migrate-student-plans.mjs --dry-run
node scripts/migrate-student-plans.mjs
```

---

## 1. Login e navegação

1. Abra `/login` e entre com a conta de teste.
2. Admin → `/admin` (Dashboard do Administrador). Recepção → `/reception`.
3. Confirme links/cards para **Alunos**, **Registrar pagamento** e **Agenda** (`/admin/students`, `/admin/payments/new`, `/admin/schedule`).

**Falha se:** login falha, tela em branco, ou cards não abrem as rotas.

---

## 2. Cadastro / edição de aluno (mensal + avulsos)

1. Vá em **Alunos** (`/admin/students`).
2. Confirme que a lista carrega e cada aluno mostra badge **Mensal:**, **Avulso:** e/ou **Sem plano**.
3. Clique em **Adicionar Aluno**.
4. Confirme os campos:
   - **Plano mensal** (select; opção “Nenhum (somente avulsos)”)
   - **Planos avulsos (sob demanda)** (checkboxes; vários permitidos)
5. Sem plano mensal + só avulsos: deve aparecer aviso de professor escolhido por aula (sem select obrigatório de professor).
6. Com plano mensal: select de professor fica obrigatório.
7. **Não grave** um aluno de teste se não for limpar depois — ou use um aluno temporário e desative ao final.
8. Em um aluno existente, clique **Editar**:
   - Mensal e checkboxes de avulsos devem refletir os planos atuais.
   - Altere só um avulso, salve, reabra e confirme persistência.
   - Desfaça a alteração se for ambiente compartilhado.

**Falha se:** só existe um select antigo de “plano”, checkboxes não aparecem, badges somem após refresh, ou salvar perde o mensal/`planId` principal.

---

## 3. Agenda — carimbo `planId` na aula

1. Abra **Agenda** (`/admin/schedule`).
2. Clique em um horário/dia vazio → modal **Agendar Nova Aula**.
3. Selecione um aluno com **mensal + pelo menos um avulso** (ou só avulsos).
4. Deve aparecer **Plano da aula** com opções rotuladas (Mensal) / (Avulso).
5. Escolha o plano avulso, professor, horário e agende **uma** aula de teste.
6. Na grade, a aula deve aparecer (cor/estilo coerente com o plano, se houver).
7. Abra de novo / inspecione no Firestore (opcional): `scheduledClasses` da aula com `planId` do avulso escolhido.
8. Marque **presença** nessa aula (necessário para pagamento avulso).
9. Apague a aula de teste ao final, se não for usá-la no passo 4.

**Falha se:** seletor não aparece para aluno multiplano, dá para salvar sem plano quando o seletor é obrigatório, ou a aula nasce sem `planId` quando um avulso foi escolhido.

---

## 4. Pagamentos — mensalidade vs avulso

### 4.1 Mensalidade

1. (Admin) Abra pagamentos mensais `/admin/payments/monthly` se tiver acesso; recepção usa **Registrar pagamento**.
2. Aluno com plano mensal: valor esperado = preço do **mensal** (não some preços dos avulsos).
3. Histórico/pendências não devem misturar pagamentos `onDemand` como mensalidade.

### 4.2 Avulso (sob demanda)

1. Vá em **Registrar pagamento** (`/admin/payments/new`).
2. Selecione o aluno do passo 3.
3. Em **Planos**, confira mensal e avulsos listados.
4. Em **Aulas para pagar**, a aula com presença deve aparecer com título/preço do plano avulso.
5. Clique **Marcar como pago** (uma vez).
6. A aula some da lista de pendentes e entra no histórico.
7. Recarregue a página: não deve reaparecer como pendente.

**Falha se:** aula sem presença aparece para pagar; preço errado; “marcar pago” não remove da lista; mensalidade usa preço de avulso.

---

## 5. Professor (smoke rápido)

1. Login como professor da empresa (se disponível).
2. Lista de alunos / dashboard: badges de mensal + avulsos.
3. Agenda do professor: ao agendar aluno multiplano, mesmo seletor **Plano da aula**.

**Falha se:** professor só vê o `planId` antigo e perde os avulsos.

---

## 6. PWA / mobile web

1. No Chrome, abra o app em modo PWA ou viewport mobile.
2. Repita smoke dos passos 2–4 (cadastro UI, agenda, pagamento).
3. O PWA é o mesmo Vue — não deve haver fluxo “só web” diferente para planos.

---

## 7. Automação E2E

```bash
yarn test:e2e
# só pagamentos multiplano (mensal + avulso + recepção):
yarn playwright test e2e/payments-multiplan.spec.js
```

Cobre login, UI multiplano, agenda, e pagamentos (valor mensal, aulas avulsas, marcar pago com `planId`, recepção).  
Artefatos E2E (`e2eMarker`) são limpos no fim da suíte de pagamentos.

---

## Sinais rápidos de regressão

| Área | Sintoma |
|------|---------|
| Dual-write | Aluno com mensal sem `users.planId` após salvar |
| Join | Lista sem badge / pagamento “Sem plano” com matrícula ativa |
| Agenda | Aula avulsa sem `planId` |
| Pagamento OD | Só aparece após presença; preço do plano carimbado |
| Mensalidade | Pendência ignora pagamentos `onDemand` |
