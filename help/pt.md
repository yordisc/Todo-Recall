# ToDo Recall — Guia de Ajuda

Idiomas: [English](./en.md) | [Español](./es.md) | **Português** | [Deutsch](./de.md) | [中文](./zh.md) | [Русский](./ru.md) | [हिन्दी](./hi.md)

## Primeiros passos e cofre criptografado
- **Primeiro uso:** Crie uma senha mestra (mínimo de **8 caracteres**) para inicializar seu cofre local criptografado.
- **Bloqueio automático:** Em **Opções**, defina quantos minutos de inatividade (1–1440, padrão 15) passam antes de bloquear o cofre automaticamente.
- **Bloqueio manual:** Clique em **Bloquear** em **Opções** para limpar imediatamente a chave de descriptografia da memória da sessão.
- **Limites de segurança importantes:** Se você esquecer sua senha mestra, os dados criptografados **não podem ser recuperados**. A criptografia local protege dados em repouso, mas não contra malware enquanto a extensão está desbloqueada.

## Criar e editar tarefas
Clique em **+** (`Ctrl+N`) para abrir o formulário:
- **Título e Descrição:** Campos obrigatórios para descrever a tarefa ou nota.
- **Cor da tarefa:** Destaca a tarefa na lista principal.
- **Adicionar URL:** Anexa um endereço web (`http://` ou `https://`). Use **Obter URL da aba ativa** para copiar o link atual ou a lixeira para limpar. Sugestões de favoritos são opcionais mediante permissão `bookmarks`.
- **Adicionar Senha:** Exige uma senha extra para visualizar, editar ou enviar essa tarefa para a lixeira.

## Temporizadores, alarmes e Pomodoro
Ative **Adicionar Temporizador** para agendar lembretes. Apenas tarefas no **Menu Principal** disparam alarmes (arquivadas ou na lixeira não disparam):
- **Temporizador Único:** Dispara uma única vez na data e hora selecionadas.
- **Temporizador Diário:** Repete todos os dias no horário escolhido.
- **Pomodoro:** Dentro de **Temporizador Diário**, repete a cada quantidade de minutos definida.
- **Autodestruição:** Exclui a tarefa automaticamente após o alarme ser executado.
- **Adiar (Snooze):** As notificações oferecem opção de adiar por **10 minutos** quando o navegador suporta.

## Ações automatizadas em abas
Em **Selecionar Ação**, defina o que acontece ao disparar o alarme:
- **Nenhuma:** Exibe apenas a notificação.
- **Abrir Link:** Abre a URL anexada em uma aba.
- **Fechar Aba:** Fecha abas que correspondem à URL. Use `*` no final para corresponder ao prefixo ou deixe vazio para fechar abas abertas.

## Tarefa rápida da aba ativa
Clique em **📎** no Menu Principal ou pressione `Ctrl+Shift+Y` (`Command+Shift+Y` no macOS) para criar uma tarefa preenchida com o título e a URL da aba ativa.

## Visualizações, perfis e aparência
- **Pesquisar (`Ctrl+Espaço`):** Filtra tarefas por título ou descrição. Pressione `Esc` para fechar.
- **Arquivadas (`Ctrl+A`) / Lixeira (`Ctrl+R`):** Guarde tarefas concluídas ou restaure/exclua permanentemente.
- **Visualização em tela cheia:** Clique no título **Menu Principal** para abrir em uma aba maior.
- **Modo escuro e cor do menu:** Personalize em **Opções**.
- **Perfis de usuário:** Gerencie contas locais e veja estatísticas em **Opções → Usuário**.

## Importar e exportar (CSV)
- **Importar CSV:** Carrega tarefas de um arquivo CSV validado.
- **Exportar CSV:** Salva tarefas em CSV. **Aviso:** O arquivo CSV exportado **não é criptografado**; guarde ou exclua com segurança.

## Atalhos de teclado
| Atalho | Ação |
| --- | --- |
| `Ctrl+N` | Nova tarefa |
| `Ctrl+Space` | Abrir/fechar pesquisa |
| `Ctrl+A` | Abrir Arquivadas |
| `Ctrl+R` | Abrir Lixeira |
| `Ctrl+S` | Abrir Opções |
| `Ctrl+Shift+Y` / `Command+Shift+Y` | Tarefa rápida da aba ativa |
| `Setas` | Navegar entre controles e tarefas |
| `Enter` / `Espaço` | Abrir tarefa selecionada |
| `Esc` | Fechar pesquisa ou voltar ao Menu Principal |

## Solução de problemas e privacidade
- **O alarme não disparou?** Confirme se a tarefa está no Menu Principal, com horário futuro e notificações permitidas no navegador.
- **Notificações com cofre bloqueado:** Com o cofre bloqueado, os lembretes exibem texto genérico sem expor títulos sensíveis.
- **Política de privacidade:** [PRIVACY.md](../PRIVACY.md)
- **Repositório e problemas:** [yordisc/Todo-Recall](https://github.com/yordisc/Todo-Recall)
