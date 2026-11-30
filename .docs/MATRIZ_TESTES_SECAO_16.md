# Matriz de Testes — Requisitos da Seção 16

> **Especificação de Cobertura e Qualidade**  
> **Referência:** Seção 16 de [.docs/REQUISITOS_MAPA_NASCENTES_DO_CARIRI.md](.docs/REQUISITOS_MAPA_NASCENTES_DO_CARIRI.md) e Seção 16 de [.docs/ARQUITETURA_RECOMENDADA_NASCENTES_DO_CARIRI.md](.docs/ARQUITETURA_RECOMENDADA_NASCENTES_DO_CARIRI.md).  

---

## 1. Visão Geral

Este documento formaliza o mapeamento dos **23 cenários mínimos de testes** estipulados na Seção 16 da especificação de requisitos do projeto **Nascentes do Cariri**.

A matriz estabelece para cada requisito:
1. Camada da aplicação (**Backend** ou **Frontend**).
2. Nível de teste (**Unitário**, **Integração** ou **E2E**).
3. Módulo funcional responsável.
4. Arquivo de teste correspondente.
5. Estado de cobertura na suíte automatizada.

---

## 2. Matriz dos 23 Cenários da Seção 16

| ID | Cenário Mínimo (Seção 16) | Camada | Nível | Módulo Funcional | Arquivo de Teste | Cobertura |
|:---|:---|:---|:---|:---|:---|:---|
| **CT-BE-01** | Login válido e inválido | Backend | Integração | Autenticação | `src/tests/integration/auth/login.test.ts` | Ativo |
| **CT-BE-02** | Bloqueio de rota administrativa sem autenticação | Backend | Integração | Autenticação / Guarda | `src/tests/integration/auth/admin-guard.test.ts` | Ativo |
| **CT-BE-03** | Arquivo vazio | Backend | Unitário | Importação TXT | `src/tests/unit/import/file-validator.test.ts` | Ativo |
| **CT-BE-04** | Extensão inválida (diferente de `.txt`) | Backend | Unitário | Sanitização e Segurança | `src/tests/unit/security/sanitizer.test.ts` | Ativo |
| **CT-BE-05** | Arquivo acima do limite (5 MB) | Backend | Unitário | Sanitização e Segurança | `src/tests/unit/security/sanitizer.test.ts` | Ativo |
| **CT-BE-06** | Cabeçalho ausente ou incorreto | Backend | Unitário | Importação TXT | `src/tests/unit/import/txt-parser.test.ts` | Ativo |
| **CT-BE-07** | Coordenada fora dos limites (Cariri) | Backend | Unitário | Domínio e Validação | `src/tests/unit/domain/nascente-validation.test.ts` | Ativo |
| **CT-BE-08** | Data inválida | Backend | Unitário | Domínio e Validação | `src/tests/unit/domain/nascente-validation.test.ts` | Ativo |
| **CT-BE-09** | Vazão negativa ou não numérica | Backend | Unitário | Domínio e Validação | `src/tests/unit/domain/nascente-validation.test.ts` | Ativo |
| **CT-BE-10** | Campo obrigatório vazio | Backend | Unitário | Domínio e Validação | `src/tests/unit/domain/nascente-validation.test.ts` | Ativo |
| **CT-BE-11** | Linha duplicada (Unique Constraint) | Backend | Integração | Persistência / Banco | `src/tests/integration/database/constraints.test.ts` | Ativo |
| **CT-BE-12** | Rollback em caso de falha | Backend | Integração | Persistência / Transação | `src/tests/integration/database/transactions.test.ts` | Ativo |
| **CT-BE-13** | Adição de novos registros à base após confirmação | Backend | Integração | Importação TXT | `src/tests/integration/import/import-commit.test.ts` | Ativo |
| **CT-BE-14** | Preservação dos registros de importações anteriores | Backend | Integração | Persistência / Integridade | `src/tests/integration/database/database.test.ts` | Ativo |
| **CT-BE-15** | Preservação dos arquivos TXT originais | Backend | Unitário | Storage e Sanitização | `src/tests/unit/security/sanitizer.test.ts` | Ativo |
| **CT-BE-16** | Resposta da API somente com registros ativos | Backend | Integração | API Pública | `src/tests/integration/api/nascentes.test.ts` | Ativo |
| **CT-FE-01** | Criação correta dos marcadores | Frontend | Unitário/E2E | Mapa Interativo | `src/tests/unit/mapa/map-markers.test.ts` | Ativo |
| **CT-FE-02** | Tooltip no mouseover | Frontend | Unitário/E2E | Mapa Interativo | `src/tests/unit/mapa/tooltip.test.ts` | Ativo |
| **CT-FE-03** | Popup no clique e toque | Frontend | Unitário/E2E | Mapa Interativo | `src/tests/unit/mapa/popup.test.ts` | Ativo |
| **CT-FE-04** | Filtros de busca e município | Frontend | Unitário/E2E | Mapa Interativo | `src/tests/unit/mapa/filters.test.ts` | Ativo |
| **CT-FE-05** | Estado sem dados (Empty state) | Frontend | Unitário | Mapa Interativo | `src/tests/unit/mapa/empty-state.test.ts` | Ativo |
| **CT-FE-06** | Estado de erro da API | Frontend | Unitário | Resiliência de Erros | `src/tests/unit/errors/api-error-handler.test.ts` | Ativo |
| **CT-FE-07** | Carregamento responsivo dentro do iframe | Frontend | Unitário/E2E | Layout e Framing | `src/tests/unit/mapa/viewport-responsive.test.ts` | Ativo |

---

## 3. Detalhamento dos Cenários e Regras de Cobertura

### 3.1. Sanitização, Segurança e Limites de Arquivo (`CT-BE-04`, `CT-BE-05`, `CT-BE-15`)
* **Arquivo:** `src/tests/unit/security/sanitizer.test.ts`
* **Regras Verificadas:**
  - Nomes de arquivo rejeitam extensões executáveis, caracteres de *path traversal* (`../`, `..\\`), bytes nulos e identificadores reservados do sistema operacional (ex: CON, PRN, AUX).
  - Normalização da extensão exclusivamente para `.txt`.
  - Geração de caminhos privados com timestamp e sufixo aleatório único para garantir a preservação de arquivos com o mesmo nome original sem risco de sobrescrita no storage.
  - Validação de limite máximo de upload em 5 MB (`MAX_UPLOAD_SIZE_BYTES`).

### 3.2. Regras de Domínio e Validações de Nascentes (`CT-BE-07`, `CT-BE-08`, `CT-BE-09`, `CT-BE-10`)
* **Arquivo:** `src/tests/unit/domain/nascente-validation.test.ts`
* **Regras Verificadas:**
  - Latitude: intervalo de validade $[-8.0, -6.5]$.
  - Longitude: intervalo de validade $[-40.5, -38.5]$.
  - Vazão Média: valor numérico $\ge 0$ (rejeita números negativos e `NaN`).
  - Data de Criação: formato cronológico válido no passado ou presente.
  - Campos obrigatórios: presença mandatória de `latitude`, `longitude`, `municipio` e `fonte`.

### 3.3. Integridade do Banco e Persistência (`CT-BE-11`, `CT-BE-12`, `CT-BE-14`)
* **Arquivos:**
  - `src/tests/integration/database/constraints.test.ts`
  - `src/tests/integration/database/transactions.test.ts`
  - `src/tests/integration/database/database.test.ts`
* **Regras Verificadas:**
  - Regra de duplicidade: Unique Constraint composta `[latitude, longitude, fonte]` rejeitando reinserções com erro `P2002`.
  - Integridade referencial: Restrição de exclusão (`onDelete: Restrict`) impedindo exclusão acidental de `Usuario` vinculado a `Importacao` e `Importacao` vinculada a `Nascente`.
  - Atomicidade transacional: Execuções via `prisma.$transaction` garantindo rollback integral quando ocorre erro intermediário no lote.

### 3.4. Resiliência de Erros, Responsividade e Isolamento de Framing (`CT-FE-06`, `CT-FE-07`)
* **Arquivos:**
  - `src/tests/unit/errors/api-error-handler.test.ts`
  - `src/tests/unit/mapa/viewport-responsive.test.ts`
  - `src/tests/unit/mapa/layout.test.ts`
  - `src/tests/unit/security/iframe-integration.test.ts`
* **Regras Verificadas:**
  - Respostas da API formatadas sem vazamento de detalhes internos ou stack traces em ambiente de produção.
  - Renderização fluida da rota pública `/mapa` sob simulação de viewports (Desktop 1920x1080 até Mobile compacto 320x568).
  - Isolamento estrito de framing com cabeçalhos CSP autorizando exclusivamente o domínio institucional da UFCA (`frame-ancestors 'self' https://nascentesdocariri.ufca.edu.br`) na rota pública `/mapa`.
  - Ausência de `X-Frame-Options: DENY` na rota `/mapa` para não quebrar a incorporação em iframe pelo portal da UFCA.
  - Bloqueio total de incorporação em iframes (`frame-ancestors 'none'` e `X-Frame-Options: DENY`) nas rotas sensíveis e administrativas.
  - Configuração de `Permissions-Policy` restringindo APIs de hardware sensíveis (`camera=(), microphone=(), geolocation=()`) dentro do iframe.
  - Injeção condicional de `Strict-Transport-Security` (HSTS) apenas em ambiente produtivo.

### 3.5. Monitoramento, Uptime e Resiliência da API (`/api/health`)
* **Arquivo:** `src/tests/integration/api/health.test.ts`
* **Regras Verificadas:**
  - Liveness/Readiness probe respondendo `200 OK` com `{"status": "ok", "database": "healthy"}` em condições normais de operação.
  - Fail-fast com timeout de 3.000 ms e retorno `503 Service Unavailable` com `{"status": "error", "database": "unhealthy"}` em caso de indisponibilidade ou lentidão do banco de dados.
  - Cabeçalho anti-cache `Cache-Control: no-store, no-cache, must-revalidate` impedindo que proxies e CDN mascarem o estado real do serviço.
  - Ocultação estrita de mensagens de erro internas ou stack traces em conformidade com as diretrizes de segurança da aplicação.

### 3.6. API Pública de Nascentes, Filtros e Registros Ativos (`CT-BE-16`)
* **Arquivos:**
  - `src/tests/integration/api/nascentes.test.ts`
  - `src/tests/unit/modules/nascentes/nascentes-schema.test.ts`
* **Regras Verificadas:**
  - Filtragem estrita de status: registros com `ativo = false` são excluídos do retorno e nunca constam no payload público da API.
  - Allowlist e segurança de dados: exclusão mandatória de campos administrativos (`usuarioId`, `importacaoId`, `caminhoPrivadoArquivo`, `hashArquivo`, `createdAt`).
  - Filtros públicos combinados: filtragem por município exato, busca textual `q` por termo contido na fonte ou na localidade.
  - Bounding Box geográfico: restrição espacial por coordenadas (`north`, `south`, `east`, `west`), validação de limites mundiais $[-90, 90]$ e $[-180, 180]$, consistência espacial (`north >= south` e `east >= west`) e rejeição de coordenadas parciais com status 400 (`VALIDATION_ERROR`).

### 3.7. Interatividade do Mapa, Tooltip, Popup e Acessibilidade (`CT-FE-02`, `CT-FE-03`)
* **Arquivos:**
  - `src/tests/unit/mapa/tooltip.test.ts`
  - `src/tests/unit/mapa/popup.test.ts`
* **Regras Verificadas:**
  - **Tooltip (`CT-FE-02`):**
    - Construção de elemento com semântica acessível `role="tooltip"`, classe `.nascente-tooltip` e hierarquia visual (`.nascente-tooltip-title`, `.nascente-tooltip-location`, `.nascente-tooltip-flow`).
    - Imunidade total a ataques de XSS via atribuição estrita com `textContent` (rejeição de payloads maliciosos `<script>`, `<img>`, `<iframe>`, `<svg>`).
    - Fallbacks elegantes para ausência de fonte ("Nascente sem denominação"), localidade/município ("Cariri") e vazão ("Não informada").
    - Vinculação com Leaflet respeitando âncora `[14, -18]` e direção `right`.
  - **Popup e Acessibilidade (`CT-FE-03`):**
    - Construção semântica com `<article aria-labelledby="...">`, `<header>`, badge e lista de pares `<dl>`, `<dt>`, `<dd>`.
    - Formatadores puros determinísticos: vazão em pt-BR com 2 decimais, data civil em `DD/MM/AAAA` imune a fuso horário e coordenadas com 6 decimais cartográficas.
    - Suporte integral a navegação por teclado: abertura via teclas `Enter` e `Espaço` com interceptação de `preventDefault`.
    - Acessibilidade do botão de fechar (`.leaflet-popup-close-button`) com injeção dinâmica de `aria-label` e `title` descritivos contextualizados ao nome da nascente.
    - Degradação graciosa em ambientes SSR sem DOM global.

### 3.8. Marcadores, Clusterização e Filtros Combinados do Mapa (`CT-FE-01`, `CT-FE-04`)
* **Arquivos:**
  - `src/tests/unit/mapa/map-markers.test.ts`
  - `src/tests/unit/mapa/leaflet-bounds.test.ts`
  - `src/tests/unit/mapa/leaflet-lifecycle.test.ts`
  - `src/tests/unit/mapa/filters.test.ts`
  - `src/tests/unit/services/municipios-client.test.ts`
* **Regras Verificadas:**
  - **Criação de Marcadores e Clusterização (`CT-FE-01`):**
    - Instanciação singleton (`L.divIcon`) com SVG semântico temático (`#0284c7`) e âncoras cartográficas precisas (`iconSize: [28, 36]`, `iconAnchor: [14, 36]`, `popupAnchor: [0, -36]`, `tooltipAnchor: [14, -18]`).
    - Validação estrita de coordenadas geográficas $[-90, 90]$ e $[-180, 180]$, descartando registros malformados (`NaN`, `Infinity`) sem interromper o lote.
    - Agrupamento por proximidade (`L.markerClusterGroup`) com inserção síncrona (`chunkedLoading: false`) e proteção contra condições de corrida na desmontagem.
  - **Filtros de Município, Busca Textual, Debounce e Limpeza (`CT-FE-04`):**
    - Normalização de entradas (remoção de caracteres de controle, colapso de espaços múltiplos, truncamento seguro nos limites da API e comparação NFD insensível a acentos e caixa).
    - Filtragem isolada por município, isolada por busca textual `q` (em `fonte` ou `localidade`) e combinada (`municipio` + `q`), preservando a imutabilidade da coleção original.
    - Controlador determinístico de debounce (`500ms`) consolidando digitações sucessivas e permitindo cancelamento imediato ao acionar "Limpar filtros".
    - Controles acessíveis WAI-ARIA (`<form role="search">`, `role="combobox"`, `role="listbox"`, `<input type="search">` e botão de ação única "Limpar filtros").

### 3.9. Estado sem Dados, Contador Acessível e Limpeza Contextual (`CT-FE-05`)
* **Arquivos:**
  - `src/tests/unit/mapa/empty-state.test.ts`
  - `src/tests/unit/mapa/map-feedback.test.ts`
* **Regras Verificadas:**
  - **Contador de Nascentes (`MapCounter`):**
    - Exibição numérica uniforme da contagem visível sem filtros (`"62 nascentes no Cariri"`), com filtros parciais (`"14 de 62 nascentes"` + badge `FILTRADO`) e com zero resultados filtrados (`"0 de 62 nascentes"` + badge `FILTRADO`).
    - Região viva acessível (`role="status"`, `aria-live="polite"`, `aria-atomic="true"`) anunciando a contagem completa via leitor de tela (`srOnly`).
    - Isolamento de eventos sobre o canvas Leaflet (`stopPropagation` em `onClick`, `onDoubleClick`, `onMouseDown`, `onTouchStart` e `onWheel`).
  - **Estado Vazio e Limpeza Contextual (`MapFeedback` — `status === 'empty'`):**
    - Mensagem explícita quando os filtros aplicados não retornam registros (`"Nenhuma nascente encontrada para os filtros aplicados."`) e mensagem diferenciada quando a base não possui registros ativos (`"Nenhuma nascente ativa disponível no momento."`).
    - Persistência contínua do aviso enquanto não houver resultados.
    - Botão de ação contextual `"Limpar filtros"` exibido exclusivamente quando há filtro ativo (`isFilterActive === true`), acionando `onClearFilters` em clique único e restaurando os marcadores do mapa.
    - Distinção semântica rigorosa WAI-ARIA: `role="status"` + `aria-live="polite"` para carregamento e estado sem dados (`empty`), reservando `role="alert"` + `aria-live="assertive"` exclusivamente para falhas de comunicação com a API (`error`).

### 3.10. Interface Administrativa de Prévia, Resumo e Erros de Importação (`US-12` / `CT-FE-06`)
* **Arquivos:**
  - `src/tests/unit/admin/importacoes-ui.test.ts`
  - `src/tests/unit/services/importacoes-client.test.ts`
* **Regras Verificadas:**
  - **Resumo e Diagnóstico (`ImportSummaryCards`):**
    - Exibição dos 4 cards quantitativos (`Total Lido`, `Novas Nascentes`, `Duplicadas` e `Linhas com Erro`), metadados do arquivo e hash SHA-256 truncado visualmente e completo para leitores de tela (`srOnly`).
    - Banner de diagnóstico acessível (`role="status"`, `aria-live="polite"`) diferenciando lote válido (`valid`), lote com inconsistências (`invalid`) e lote sem novos registros (`empty`).
  - **Lista de Erros Impeditivos (`ImportErrorsList`):**
    - Região de alerta (`role="alert"`, `aria-live="assertive"`) detalhando linha, campo traduzido, motivo do erro e valor bruto informado (ou fallback acessível `"Não informado"`), com paginação para lotes extensos.
  - **Tabela de Prévia (`ImportPreviewTable`):**
    - Unificação e ordenação cronológica por linha dos registros novos e duplicados, abas WAI-ARIA (`role="tablist"`, `role="tab"`, `role="tabpanel"`), coordenadas com 6 decimais, datas em `DD/MM/AAAA` sem desvio de fuso e vazão média em `m³/s`.
  - **Regra de Habilitação da Confirmação e Estados da Barra de Ações (`ImportActionBar` / `canConfirmImportacao`):**
    - Botão de confirmação habilitado exclusivamente quando `canConfirm === true`, `totalInvalidas === 0`, `allErrors.length === 0` e `totalValidas > 0`.
    - Estados operacionais de cancelamento em curso (`isCanceling`, rótulo `"Cancelando..."` com travamento mútuo dos botões) e conclusão pós-confirmação (`isConfirmed`, rótulo `"Lote Validado"` travado e `"Enviar Novo Arquivo"` ativo).
  - **Cliente HTTP e Persistência Temporária de Prévia (`src/services/importacoes.client.ts`):**
    - `uploadAndValidateTxt`, `confirmImportacaoById` (`POST /api/admin/importacoes/[id]/confirmar`) e `cancelImportacaoById` (`DELETE /api/admin/importacoes/[id]`): validação de ID no cliente (`400 INVALID_IMPORTACAO_INPUT`), validação de esquema Zod (`INVALID_SERVER_RESPONSE`), propagação de `AbortError`, tratamento de falhas de rede e mapeamento seguro de erros HTTP 4xx/5xx.
    - Recuperação de prévia em `sessionStorage` (`savePreviewSession`, `loadPreviewSession`, `clearPreviewSession`): persistência restrita a estados recuperáveis (`AGUARDANDO_CONFIRMACAO`, `FALHOU`), limpeza automática de JSON corrompido ou estados finais e resiliência em ambiente SSR.

### 3.11. Persistência Transacional, Cancelamento, Rotas Admin, Rollback e Cache (`US-13` / `US-14` / `Task-25` / `Task-26` / `CT-BE-13` / `CT-BE-15`)
* **Arquivos:**
  - `src/tests/unit/modules/importacoes/importacoes-commit.service.test.ts`
  - `src/tests/unit/modules/importacoes/importacoes-confirm-cancel.route.test.ts`
  - `src/tests/integration/import/import-commit.test.ts`
* **Regras Verificadas:**
  - **Rotas Administrativas (`POST /api/admin/importacoes/[id]/confirmar` e `DELETE /api/admin/importacoes/[id]`):**
    - Bloqueio `405 Method Not Allowed` com cabeçalho `Allow` para métodos não suportados; guarda HMAC-SHA256 (`401 UNAUTHORIZED` e `403 FORBIDDEN_INACTIVE_USER`), suporte a Cookie HttpOnly e `Authorization: Bearer`, validação de parâmetro `[id]` (`parseImportacaoRouteId` -> `400 INVALID_IMPORTACAO_INPUT`), cabeçalhos anti-cache (`NO_STORE_HEADERS`), omissão estrita de caminhos privados (`caminhoPrivadoArquivo`, `storageUrl`), propagação de erros `403`/`404`/`409`/`422` e mascaramento `500 INTERNAL_SERVER_ERROR`.
  - **Adição Cumulativa, Ownership e Vínculo com `importacaoId` (`CT-BE-13` / `RF06`):**
    - Validação estrita de propriedade do lote (`403 IMPORTACAO_OWNERSHIP_FORBIDDEN`) em `confirmImportacao` e `cancelImportacao`.
    - Inserção atômica apenas dos registros novos com `importacaoId` e `ativo: true`, transição da importação para `CONCLUIDA` com preenchimento de `concluidaAt` e preservação integral dos registros e arquivos `.txt` de importações anteriores (`CT-BE-14`, `CT-BE-15`).
  - **Cancelamento Atômico e Auditoria (`cancelImportacao` / `CT-BE-15`):**
    - Transição compare-and-swap de `AGUARDANDO_CONFIRMACAO` para `StatusImportacao.CANCELADA` com preenchimento de `concluidaAt` e `mensagemErro`, preservação integral do arquivo TXT no storage privado, sem invalidação do cache público, e bloqueio cruzado de transições (`CANCELADA <-> CONCLUIDA`, `409 IMPORTACAO_ALREADY_PROCESSED`).
  - **Deduplicação Intratransacional (`CT-BE-11`):**
    - Rechecagem das chaves existentes `[latitude, longitude, fonte]` dentro da transação ativa (case-insensitive e accent-insensitive), ignorando registros já cadastrados sem reinserção e contabilizando `totalDuplicadas`.
  - **Rollback Tudo-ou-Nada (`CT-BE-12`):**
    - Falha forçada no meio da operação (`onAfterRowInsert`) reverte 100% das inserções parciais no MySQL, restaura o status `AGUARDANDO_CONFIRMACAO` e preserva dados e arquivos prévios.
  - **Invalidação de Cache Pós-Commit e Concorrência (`RNF04` / `RNF05`):**
    - Invalidação do cache público (`onImportacaoConcluida`) disparada exclusivamente após o commit bem-sucedido no banco, e trava atômica compare-and-swap (`updateMany`) bloqueando confirmações/cancelamentos simultâneos ou repetidos (`409 IMPORTACAO_ALREADY_PROCESSED`).

### 3.12. Consultas Administrativas do Histórico, Detalhe e Reconstrução de Prévia (`US-14` / `Task-27` / `RF07`)
* **Arquivos:**
  - `src/tests/unit/modules/importacoes/importacoes-history.service.test.ts`
  - `src/tests/unit/modules/importacoes/importacoes-history.route.test.ts`
  - `src/tests/unit/services/importacoes-client.test.ts`
  - `src/tests/integration/import/import-history.test.ts`
* **Regras Verificadas:**
  - **Listagem Administrativa Paginada (`GET /api/admin/importacoes` — `RF07`):**
    - Bloqueio `405 Method Not Allowed` (`Allow: GET`), guarda HMAC-SHA256 (`401 UNAUTHORIZED` e `403 FORBIDDEN_INACTIVE_USER`), cabeçalhos anti-cache (`NO_STORE_HEADERS`), validação estrita de `page`, `pageSize`/`limit` (`<= 100`) e `status` (`400 INVALID_IMPORTACAO_INPUT`), ordenação determinística `createdAt DESC, id DESC` e resposta `{ data, meta }`.
  - **Detalhe Administrativo e Reconstrução de Prévia (`GET /api/admin/importacoes/[id]`):**
    - Metadados completos (`nascentesInseridasCount`, `isOwner`, autor `{ id, nome, email }`, totais, timestamps e mensagem segura) para estados `CONCLUIDA`, `FALHOU`, `CANCELADA`, `VALIDANDO`, `PROCESSANDO` e `AGUARDANDO_CONFIRMACAO`, além de `404 IMPORTACAO_NOT_FOUND` para IDs inexistentes.
    - Reconstrução sob demanda da prévia (`preview`) para lotes pendentes em `AGUARDANDO_CONFIRMACAO` a partir do arquivo TXT original no storage privado com verificação SHA-256 (`422 FILE_INTEGRITY_ERROR` / `INVALID_IMPORTACAO_CONTENT` em falha), recálculo atualizado de duplicidades no MySQL e trava de propriedade (`canConfirm = isOwner && parseResult.canConfirm`).
  - **Privacidade e Fronteira HTTP (`LGPD` / Zod `.strict()`):**
    - Omissão estrita de `caminhoPrivadoArquivo`, `storageUrl` e `passwordHash` na camada de persistência, nas respostas das rotas e na validação estrita do cliente HTTP (`fetchImportacoesHistory` e `fetchImportacaoDetailById`).

### 3.13. Interface Administrativa de Histórico, Detalhe, Navegação e Retomada (`US-14` / `Task-28` / `RF07`)
* **Arquivos:**
  - `src/tests/unit/admin/importacoes-history-detail-ui.test.ts`
  - `src/tests/unit/admin/importacoes-ui.test.ts`
  - `src/tests/unit/services/importacoes-client.test.ts`
  - `src/tests/unit/modules/importacoes/importacoes-validation.route.test.ts`
* **Regras Verificadas:**
  - **Navegação Dinâmica, App Router e Boundaries (`/admin/importacoes/historico`, `/admin/importacoes/[id]` e 404):**
    - Destaque dinâmico no menu (`AdminNav` / `isAdminNavItemActive`) diferenciando `/admin/importacoes` de `/admin/importacoes/historico` e mantendo `Histórico de Lotes` ativo na subrota de detalhe `/admin/importacoes/[id]`.
    - Metadados `robots: noindex, nofollow` e `force-dynamic`, leitura opcional não-bloqueante de sessão (`getOptionalAdminSession`), sanitização defensiva de query params (`page`, `pageSize`/`limit`, `status`) e validação estrita do parâmetro dinâmico `[id]` disparando `notFound()` para valores inválidos.
    - Boundaries de carregamento com skeleton (`role="status"`, `aria-busy="true"`), boundaries de erro (`role="alert"`, `aria-live="assertive"`) e páginas 404 centralizadas (`ImportacaoDetailNotFound` e `GlobalNotFound`) sem vazamento de identificadores internos ou `#id`.
  - **Visão do Histórico (`ImportacaoHistoryView`) e Seletor de Quantidade (`ImportPreviewTable`):**
    - Estados assíncronos distintos (skeleton loading, erro recuperável, vazio sem filtro, vazio com filtro e regressão de página fora do intervalo `meta.totalItems > 0 && data.length === 0` com retorno à página 1 sem intervalos invertidos).
    - Travas de ownership (`canBackToAnalyzeImportacao` / `canCancelPendingImportacao`) liberando `Reanalisar` e `Cancelar` apenas ao autor em `AGUARDANDO_CONFIRMACAO`, proibição estrita de confirmação direta na listagem, paginação numérica com reticências e comboboxes WAI-ARIA de filtro por status e itens por página.
    - Adaptação da tabela de prévia (`ImportPreviewTable`) com combobox acessível para seleção da quantidade de nascentes exibidas por página e sanitização de limites inválidos.
  - **Visão Detalhada (`ImportacaoDetailView`), Badge e Modal Acessível (`ImportStatusBadge` / `ImportCancelModal`):**
    - Badge semântico com ícone decorativo + rótulo em português para todos os 6 status oficiais (`VALIDANDO`, `AGUARDANDO_CONFIRMACAO`, `PROCESSANDO`, `CONCLUIDA`, `FALHOU`, `CANCELADA`).
    - Cartão de metadados `<dl>` com hash SHA-256 truncado e completo (`srOnly`), datas em fuso explícito `America/Fortaleza` (`formatDateTimePtBr`), banners específicos para `CONCLUIDA` (link ao `/mapa` e KPI `Nascentes Inseridas`), `FALHOU` (`role="alert"`) e `CANCELADA`, além de inspeção somente leitura da prévia e travamento de `Reanalisar` quando `preview === null`.
    - Modal acessível de cancelamento (`role="dialog"`, `aria-modal="true"`, travamento durante `isCanceling`, anúncio `role="alert"` em erro e fechamento condicional por `Escape`).
  - **Formatadores, Proteção 5xx e Retomada no Workspace (`src/services/importacoes.client.ts` / `ImportacaoWorkspace`):**
    - Regressão contra vazamento de erros internos 5xx em respostas JSON nas operações HTTP do cliente, remoção seletiva de prévia (`clearPreviewSessionIfId`) e interpretação estrita de `?importacaoId=<id>` (`parseImportacaoIdSearchParam`).

### 3.14. Autenticação Administrativa, Sessões Persistidas, Rate Limit LGPD e Proxy (`US-15` / `Task-29` / `CT-BE-01` / `CT-BE-02`)
* **Arquivos:**
  - `src/tests/integration/auth/login.test.ts`
  - `src/tests/integration/auth/admin-guard.test.ts`
  - `src/tests/unit/modules/auth/auth-service.test.ts`
  - `src/tests/unit/modules/auth/auth-routes.test.ts`
  - `src/tests/unit/security/admin-guard.test.ts`
  - `src/tests/unit/security/proxy.test.ts`
  - `src/tests/unit/security/session-cookies.test.ts`
* **Regras Verificadas:**
  - **Login e Anti-Enumeração (`CT-BE-01` / `POST /api/admin/auth/login`):**
    - Autenticação por `email` e `password` (`.strict()`), equalização temporal com *bcrypt* (`DUMMY_BCRYPT_HASH`), resposta genérica unificada `401 INVALID_CREDENTIALS` para senha incorreta, e-mail inexistente ou conta inativa, emissão de cookie `HttpOnly` + `SameSite=Lax` (`__Host-` + `Secure` em produção) e atualização de `lastLoginAt`.
    - Persistência exclusiva de `tokenHash` (`SHA-256(sid)`) em `sessoes`, cabeçalhos `no-store` / `no-referrer` e omissão estrita de `passwordHash`, `tokenHash` e do JWT no corpo JSON.
  - **Rate Limit Persistido no MySQL e LGPD (`tentativas_login` / `RNF03`):**
    - Contadores por e-mail (5 falhas / 15 min) e por IP (15 falhas / 15 min) persistidos com chaves pseudonimizadas via `HMAC-SHA256`, retorno `429 RATE_LIMITED` com cabeçalho `Retry-After`, reset da chave de e-mail após login válido e limpeza oportunista de registros expirados (`> 24h`).
  - **Guarda Persistida e Defesa em Profundidade (`CT-BE-02` / `GET /api/admin/auth/me` / `src/proxy.ts`):**
    - Proxy oficial do Next.js `16.3.1` (`src/proxy.ts`) interceptando `/admin`, `/admin/:path*` e `/api/admin/:path*`: redirecionamento `307` sanitizado para `/admin/login?next=...` (proteção contra *Open Redirect* e loops) e bloqueio `401 JSON` em APIs sem token válido, mantendo `/mapa` e `/api/public/*` livres.
    - Verificação autoritativa no MySQL (`requireAdminSession` / `requireAdminPageSession`): bloqueio `401 UNAUTHORIZED` para sessão ausente, não persistida, expirada ou revogada (`revokedAt !== null`) — com suporte a revogação individual e em lote — e `403 FORBIDDEN_INACTIVE_USER` imediato para usuário desativado.

### 3.15. Tela de Login Acessível, Isolamento de Route Groups e Proteção Anti-Abuso (`US-15` / `Task-30` / `RF01` / `RNF01` / `RNF06`)
* **Arquivos:**
  - `src/tests/unit/admin/login-ui.test.ts`
  - `src/tests/unit/services/auth-client.test.ts`
  - `src/tests/unit/admin/importacoes-ui.test.ts`
* **Regras Verificadas:**
  - **Isolamento de Route Groups e Guarda Server-Side (`(auth)/login` vs. `(protected)`):**
    - Layout raiz transparente em `src/app/admin/layout.tsx` (`robots: noindex, nofollow`) sem vazamento de `AdminNav`, perfil administrativo ou botão `Sair` para visitantes em `/admin/login`.
    - Execução autoritativa de `requireAdminPageSession()` no layout protegido `src/app/admin/(protected)/layout.tsx` (`force-dynamic`), propagando redirecionamento em sessões ausentes, revogadas ou de contas inativas.
    - Redirecionamento automático no servidor em `/admin/login` (`getOptionalAdminPageSession`) para administradores já autenticados, respeitando `?next=` interno válido e bloqueando tentativas de *Open Redirect* ou loop para `/admin/login`.
  - **Acessibilidade, Navegação por Teclado e Feedback de Carregamento (`RNF06`):**
    - Associação explícita `<label htmlFor>` nos campos de e-mail (`type="email"`, `autocomplete="username"`) e senha (`type="password"`, `autocomplete="current-password"`), alternância acessível de visibilidade da senha (`aria-pressed`, alvo mínimo `44x44px`), submissão exclusiva via `POST`, erros vinculados por `aria-invalid` e `aria-describedby`, banner global focável (`role="alert"`, `tabIndex={-1}`) e estados acessíveis de envio (`"Entrando..."`) e redirecionamento (`"Redirecionando..."`) com travamento do botão (`aria-busy="true"`).
  - **Cliente HTTP Tipado, Anti-Enumeração e Proteção contra Abuso (`auth.client.ts` / `login-form-state.ts`):**
    - Validação local antecipada sem exposição de senha em erros ou `Web Storage`, mascaramento de falhas `5xx`, controle de timeout (`REQUEST_TIMEOUT`) e propagação de `AbortError`.
    - Mensagem genérica idêntica (`E-mail ou senha inválidos.`) para e-mail inexistente, senha incorreta ou conta inativa, controle de envios simultâneos, *backoff* progressivo a partir da 3ª falha consecutiva (`3s`, `6s`, `10s`) e *cooldown* com contagem regressiva (`aria-live="off"`) sincronizado ao cabeçalho `Retry-After` em respostas `429 RATE_LIMITED`.

### 3.16. Shell Administrativo Responsivo e Resumo Operacional do Painel (`US-16` / `Task-31` / `RNF06` / `CT-BE-02`)
* **Arquivos:**
  - `src/tests/unit/modules/painel/painel.service.test.ts`
  - `src/tests/unit/modules/painel/painel.route.test.ts`
  - `src/tests/unit/services/painel-client.test.ts`
  - `src/tests/unit/admin/dashboard-ui.test.ts`
  - `src/tests/unit/admin/importacoes-ui.test.ts`
  - `src/tests/unit/admin/importacoes-history-detail-ui.test.ts`
  - `src/tests/unit/admin/login-ui.test.ts`
  - `src/tests/integration/dashboard/admin-dashboard.test.ts`
  - `src/tests/integration/auth/admin-guard.test.ts`
  - `src/tests/unit/security/framing-headers.test.ts`
  - `src/tests/unit/security/proxy.test.ts`
  - `src/tests/unit/services/importacoes-client.test.ts`
* **Regras Verificadas:**
  - **Serviço de Resumo, API Protegida e Contrato Zod v4 `.strict()` (`GET /api/admin/resumo`):**
    - Consultas paralelas no MySQL (`Promise.all`) contabilizando estritamente `nascentes` com `ativo = true` (ignorando inativas), limitando o histórico recente a 5 lotes ordenados por `(createdAt DESC, id DESC)` com *tie-breaker* determinístico e derivando `ultimaImportacao` do primeiro lote sem query adicional.
    - Projeção fechada (`ADMIN_RESUMO_IMPORTACAO_SELECT`) e validação `z.iso.datetime()` + `.strict()` impedindo vazamento de `caminhoPrivadoArquivo`, `hashArquivo`, `mensagemErro`, `passwordHash`, `tokenHash` e `usuario.email`.
    - Proteção `401` (sem sessão/revogada), `403` (conta inativa), `405 Method Not Allowed` (`Allow: GET`) e mascaramento `500`, todos com `Cache-Control: no-store, no-cache, must-revalidate, private` e `Pragma: no-cache`.
  - **Defesa em Profundidade, Framing e Roteamento (`/admin` e `/api/admin/resumo`):**
    - Execução autoritativa de `requireAdminPageSession({ nextPath: '/admin' })` também em `src/app/admin/(protected)/page.tsx` antes da consulta ao banco (protegendo *soft navigation* no App Router), `DEFAULT_ADMIN_REDIRECT_PATH = '/admin'`, cobertura `frame-ancestors 'none'` + `X-Frame-Options: DENY` em `/admin` e `/api/admin/resumo`, e interceptação de borda em `src/proxy.ts`.
  - **Shell Responsivo, Navegação Ativa, 4 Estados de UI e Acessibilidade (`RNF06`):**
    - Identidade real do administrador conectado (`nome`, `email`, iniciais Unicode/`pt-BR` e truncamento seguro) sem vazar `sessionId`, *skip link* (`#admin-main`), `<nav>` separado de `role="group"`, marca unificada `/admin`, botão `Sair` preservado em `aria-disabled="true"` (fronteira `Task-32`) e `scrollbar-gutter: stable` isolado ao shell administrativo.
    - `AdminNav` restrito aos 3 módulos do MVP (`Visão Geral`, `Importação de Dados`, `Histórico de Lotes`) com correspondência exata em `/admin` (exatamente 1 `aria-current="page"` por rota).
    - Cobertura SSR dos estados **carregamento** (skeletons CSS suaves sem spinners), **populado** (KPIs com `tabular-nums`, `ImportStatusBadge`, data `America/Fortaleza`, tabela desktop + cards mobile `360px`), **vazio** (total e parciais com CTA para primeira importação) e **erro** (`role="alert"`, retry recuperável e variante de sessão expirada sem detalhes técnicos).

### 3.17. Logout Administrativo, Remoção de `dev-session` e Guardas de Navegação (`US-16` / `Task-32` / `RF01` / `RNF03` / `RNF06` / `CT-BE-02`)
* **Arquivos:**
  - `src/tests/integration/auth/logout.test.ts`
  - `src/tests/unit/modules/auth/auth-routes.test.ts`
  - `src/tests/unit/security/session-cookies.test.ts`
  - `src/tests/unit/security/proxy.test.ts`
  - `src/tests/unit/security/admin-guard.test.ts`
  - `src/tests/unit/services/admin-session-events.test.ts`
  - `src/tests/unit/services/auth-client.test.ts`
  - `src/tests/unit/services/painel-client.test.ts`
  - `src/tests/unit/services/importacoes-client.test.ts`
  - `src/tests/unit/admin/session-guard-ui.test.ts`
  - `src/tests/unit/admin/login-ui.test.ts`
  - `src/tests/unit/admin/dashboard-ui.test.ts`
  - `src/tests/unit/admin/importacoes-ui.test.ts`
  - `src/tests/unit/admin/importacoes-history-detail-ui.test.ts`
* **Regras Verificadas:**
  - **Endpoint de Logout, Revogação Persistida e Limpeza Dupla de Cookies (`POST /api/admin/auth/logout`):**
    - Revogação real no MySQL (`sessoes.revokedAt`) isolada à sessão atual (mantendo outras sessões simultâneas ativas), expiração simultânea dos cookies `__Host-nascentes.session-token` e `nascentes.session-token` (`serializeAllExpiredSessionCookies` com `Max-Age=0` e `Expires=Thu, 01 Jan 1970 00:00:00 GMT`), resposta validada por `logoutResponseSchema` (`{ loggedOut: true }`), cabeçalhos `no-store` / `no-referrer` e `405 Allow: POST`.
    - Proteção CSRF Same-Origin / `Sec-Fetch-Site` rejeitando origens externas, `null` ou malformadas com `403 FORBIDDEN_CROSS_ORIGIN` sem revogar a sessão no banco nem emitir `Set-Cookie`.
    - Execução idempotente e *best-effort* mesmo com cookie expirado/ausente (isentado no `src/proxy.ts`) ou erro transitório de banco (com log sanitizado sem vazamento de tokens).
  - **Defesa em Profundidade, Anti-Cache e Remoção de `dev-session` (`src/proxy.ts` e 4 páginas `(protected)`):**
    - Remoção integral de `/api/admin/dev-session`, `scripts/dev-session.ts` e script `auth:dev`, com bloqueio `401` da rota legada no proxy em todos os ambientes.
    - Cabeçalhos `NO_STORE_HEADERS` nas respostas das 4 rotas `/admin*` no proxy, `cache: 'no-store'` em `importacoes.client.ts`, e `force-dynamic` + `requireAdminPageSession()` em `/admin`, `/admin/importacoes`, `/admin/importacoes/historico` e `/admin/importacoes/[id]` (executado antes de `notFound()` para eliminar oráculo de IDs).
    - Allowlist fechada de motivos (`ADMIN_LOGIN_REASONS`: `logout` e `sessao_expirada`) anexando `?motivo=sessao_expirada` quando havia cookie inválido/revogado, sem abrir *Open Redirect*.
  - **Guardas de Navegador, Multi-Aba, BFCache e UX Acessível (`AdminSessionGuard` / `LogoutButton` / `AdminToast`):**
    - Barramento `admin-session-events.ts` isolando `BroadcastChannel('nascentes-admin-auth')`, limpeza de prévia (`clearPreviewSession()`), trava *single-flight* e `window.location.replace(...)` sem violar o guardrail de ausência de Web Storage em `auth.client.ts` e `LoginForm.tsx`.
    - Interceptação reativa em `painel.client.ts` (`401`/`403`) e `importacoes.client.ts` (`401` e `403 FORBIDDEN_INACTIVE_USER`, preservando `403 IMPORTACAO_OWNERSHIP_FORBIDDEN` sem deslogar).
    - Botão `Sair` ativo com clique direto (`"Saindo..."` sem spinner nem `opacity: 0.55`), alerta persistente `role="alert"` abaixo do header em falha de rede/`5xx`, cortina opaca anti-BFCache (`pageshow` `event.persisted`), revalidação com throttle de `15s` em `visibilitychange`/`focus` (ignorando falhas transitórias) e `AdminToast` acessível no canto superior esquerdo (entrada/saída respeitando `prefers-reduced-motion`) para confirmações finais de login e logout, preservando banner persistente para `?motivo=sessao_expirada`.

### 3.18. Alternância Opcional para Camada Satélite (`Esri World Imagery`), Contraste e Responsividade (`RF08` / `PR Extra`)
* **Arquivos:**
  - `src/tests/unit/mapa/map-layers.test.ts`
  - `src/tests/unit/mapa/leaflet-base.test.ts`
  - `src/tests/unit/mapa/leaflet-lifecycle.test.ts`
  - `src/tests/unit/mapa/map-markers.test.ts`
  - `src/tests/unit/mapa/viewport-responsive.test.ts`
  - `src/tests/unit/config/map.test.ts`
  - `src/tests/unit/config/env.test.ts`
  - `src/tests/unit/security/security-headers.test.ts`
  - `src/tests/unit/security/iframe-integration.test.ts`
  - `src/tests/unit/security/framing-headers.test.ts`
* **Regras Verificadas:**
  - **Configuração Isolada, Segurança HTTPS e Prefixo `NEXT_PUBLIC_MAP_SATELLITE_*` (`src/config/map.ts` / `src/config/env.ts`):**
    - Validação isolada (`satelliteConfigSchema`) garantindo que variáveis ausentes, vazias ou malformadas do modo satélite apliquem fallback apenas em `mapConfig.satellite`, sem invalidar uma configuração válida do OpenStreetMap.
    - Parsing booleano estrito (`'true'|'1'` vs `'false'|'0'`, sem `z.coerce.boolean()`), exigência de `https://` na URL de tiles de satélite, validação de `maxNativeZoom <= maxZoom` (`17 <= 19` padrão Esri World Imagery) e aderência ao guardrail `/^NEXT_PUBLIC_(TILE_|MAP_)/` no `.env.example`.
  - **Camada Padrão OpenStreetMap, Troca Simétrica e Ciclo de Vida Leaflet (`map-layers.ts` / `LeafletMap.tsx`):**
    - Manutenção estrita do OpenStreetMap como camada base inicial em `/mapa` (`DEFAULT_BASE_LAYER_ID = 'osm'`) e sanitização defensiva de estado (`sanitizeBaseLayerId`).
    - Troca limpa via `swapLeafletBaseLayer`: remoção simétrica de handlers (`tileerror`/`tileload`) e da camada anterior, atualização de `maxZoom`, adição da nova camada com `maxNativeZoom` (evitando tiles placeholder em áreas rurais do Cariri) e chamada `bringToBack()`, preservando instância única `L.map`, zoom, centro, filtros, clusters e popup aberto.
    - Ordem estável de hooks/effects e desmontagem StrictMode-safe no cleanup (`leaflet-lifecycle.test.ts`).
  - **Seletor `<MapLayerSwitcher />`, Acessibilidade, Contraste e Responsividade (`CT-FE-07`):**
    - Controle semântico (`role="group"`, botões nativos `type="button"` **Mapa** e **Satélite**, `aria-pressed`), isolamento de eventos sobre o canvas Leaflet sem bloquear ativação por teclado e área de toque expandida (`44px` no mobile via `::after`) sem spinners CSS e com suporte a `prefers-reduced-motion`.
    - Alinhamento vertical dos controles `+/-` com `MapFilters` e posicionamento do seletor logo abaixo dos controles/filtros em desktop (`> 900px`), tablet (`641px–900px`), mobile (`<= 640px`) e `iframe` estreito (`<= 380px`), preservando folga da escala e atribuição multi-linha da Esri.
    - Contraste WCAG AA reforçado sobre imagem aérea (atribuição `0.95` + links `#0369a1` + `:focus-visible`, escala com `border: 2px solid #334155; border-top: none`, sombra nos pins e borda branca + `tabular-nums` nos clusters) sem alterar constantes/SVG travados por `map-markers.test.ts`, mantendo intacta a política `frame-ancestors` de `/mapa`.

---

## 4. Scripts Automatizados

```bash
# Suíte completa
npm test

# Modo interativo (watch)
npm run test:watch

# Testes unitários (sem dependência do MySQL)
npm run test:unit

# Testes de integração (requer MySQL local/Docker)
npm run test:integration
```
