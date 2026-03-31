# 🚀 Planejamento de Futuras Melhorias

Este documento registra as melhorias e novas funcionalidades planejadas para o Sistema de Sorteio de Vagas Auditável.

---

## 🛠️ Melhorias Prioritárias

### 1. Validação de Consistência (Torre x Unidades)
**Objetivo:** Garantir que o sorteio ocorra sem erros de inventário.
- **Funcionalidade:** Antes de consolidar a lista final para o sorteio, o sistema deve gerar um check-up automático.
- **Regras:**
    - Verificar se o número de vagas disponíveis na torre coincide exatamente com o número de unidades vinculadas.
    - Alertar se houver unidades cadastradas "sobrando" (sem vaga correspondente).
    - Alertar se houver vagas "vazias" (sem unidade vinculada).
- **Relatório:** Esse check-up deve ser exportado e anexado ao Portal de Auditoria para transparência total.

### 2. Integração de E-mail (Resend) - Próximo Passo
**Objetivo:** Automação total do envio de senhas.
- Conectar a API real do Resend.
- Criar template de e-mail personalizado com o nome do condomínio.
- Log de envios para conferência de recebimento.

### 3. Melhoria na Edição de Unidades
**Objetivo:** Flexibilidade administrativa.
- Permitir editar e-mail ou categoria de uma unidade sem precisar excluí-la e recriá-la.

---

## 📅 Roadmap de Longo Prazo

- **Exportação de PDF Autenticado:** Gerar relatório de auditoria com assinatura digital ou QR code de verificação.
- **Interface de Mapa SVG:** Seleção de vagas via mapa visual clicável (especialmente para idosos e PCDs).
- **Log de Atividades do Admin:** Registro de quem cadastrou ou apagou cada unidade para controle interno.
- **Cadastro Dinâmico de Grupos:** Permitir que o administrador crie novos tipos de categorias (além de Geral, Idoso e PCD) e defina quotas específicas para cada um de forma dinâmica.
- **Configuração de Rodadas:** Possibilidade de definir o número de rodadas do sorteio e quais grupos participam de cada uma, tornando o processo 100% customizável.
- **Sistema de Privilégios:** Implementar 3 níveis de acesso:
    - **Admin**: Acesso total (Desenvolvedor).
    - **Gestor**: Funcionário do condomínio (CRUD de unidades, disparar senhas, executar sorteio).
    - **Morador**: Acesso restrito (Escolher preferências, ver auditoria, acompanhar sorteio).
