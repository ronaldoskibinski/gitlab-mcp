# Attus MCP Servers

Coleção de servidores MCP (Model Context Protocol) para o projeto Attus.

## Estrutura do Projeto

```
mcp/
├── src/
│   └── servers/
│       └── gitlab/          # Servidor MCP do GitLab
│           └── index.ts
├── dist/                    # Arquivos JavaScript compilados
├── package.json
├── tsconfig.json
├── build.sh                 # Script de build
└── README.md
```

## Instalação

```bash
# Instalar dependências
npm install

# Build do projeto
npm run build

# Ou usar o script de build
chmod +x build.sh
./build.sh
```

## Servidor GitLab MCP

Servidor MCP para interagir com a API do GitLab, permitindo gerenciar merge requests, comentários e comparações entre repositórios.

### Configuração

O servidor requer as seguintes variáveis de ambiente:

- `GITLAB_TOKEN` (obrigatório): Token de acesso pessoal do GitLab
- `GITLAB_URL` (opcional): URL da instância GitLab (padrão: https://gitlab.com)

#### Criando um Token do GitLab

1. Acesse GitLab → Settings → Access Tokens
2. Crie um token com os seguintes escopos:
   - `api` - Acesso completo à API
   - `read_api` - Leitura da API
   - `write_repository` - Escrita no repositório

### Uso

#### Executar o servidor

```bash
# Definir variáveis de ambiente
export GITLAB_TOKEN="seu-token-aqui"
export GITLAB_URL="https://gitlab.com"  # opcional

# Executar o servidor
npm run start:gitlab
```

#### Configuração no Windsurf/Claude Desktop

Adicione ao arquivo de configuração MCP (`~/.config/windsurf/mcp.json` ou similar):

```json
{
  "mcpServers": {
    "gitlab": {
      "command": "node",
      "args": ["/caminho/absoluto/para/mcp/dist/servers/gitlab/index.js"],
      "env": {
        "GITLAB_TOKEN": "seu-token-aqui",
        "GITLAB_URL": "https://gitlab.com"
      }
    }
  }
}
```

### Ferramentas Disponíveis

#### 1. `update_merge_request_title`

Atualiza o título de um merge request.

**Parâmetros:**
- `project_id` (string): ID ou caminho do projeto GitLab (ex: '123' ou 'grupo/projeto')
- `merge_request_iid` (number): IID do merge request (número mostrado na UI do GitLab)
- `title` (string): Novo título

**Exemplo:**
```json
{
  "project_id": "grupo/projeto",
  "merge_request_iid": 42,
  "title": "feat: Nova funcionalidade implementada"
}
```

#### 2. `update_merge_request_description`

Atualiza a descrição de um merge request.

**Parâmetros:**
- `project_id` (string): ID ou caminho do projeto
- `merge_request_iid` (number): IID do merge request
- `description` (string): Nova descrição (suporta Markdown)

**Exemplo:**
```json
{
  "project_id": "grupo/projeto",
  "merge_request_iid": 42,
  "description": "## Mudanças\n\n- Implementada feature X\n- Corrigido bug Y"
}
```

#### 3. `get_merge_request_diffs`

Obtém os diffs de um merge request comparado com uma branch específica.

**Parâmetros:**
- `project_id` (string): ID ou caminho do projeto
- `merge_request_iid` (number): IID do merge request
- `target_branch` (string, opcional): Branch para comparação (padrão: 'master')

**Exemplo:**
```json
{
  "project_id": "grupo/projeto",
  "merge_request_iid": 42,
  "target_branch": "main"
}
```

**Retorno:**
- Informações do merge request
- Lista de mudanças em cada arquivo
- Estatísticas (adições, remoções, arquivos alterados)

#### 4. `get_merge_request_info`

Obtém informações detalhadas sobre um merge request.

**Parâmetros:**
- `project_id` (string): ID ou caminho do projeto
- `merge_request_iid` (number): IID do merge request

**Exemplo:**
```json
{
  "project_id": "grupo/projeto",
  "merge_request_iid": 42
}
```

**Retorno:**
- Título, descrição, estado
- Branches (source e target)
- Autor, assignees, reviewers
- Labels, datas de criação/atualização/merge
- URL web, status de conflitos, draft status

#### 5. `add_merge_request_comment`

Adiciona um comentário genérico ao merge request.

**Parâmetros:**
- `project_id` (string): ID ou caminho do projeto
- `merge_request_iid` (number): IID do merge request
- `comment` (string): Texto do comentário (suporta Markdown)

**Exemplo:**
```json
{
  "project_id": "grupo/projeto",
  "merge_request_iid": 42,
  "comment": "LGTM! :+1:"
}
```

#### 6. `add_merge_request_diff_comment`

Adiciona um comentário em uma linha específica de um arquivo no diff.

**Parâmetros:**
- `project_id` (string): ID ou caminho do projeto
- `merge_request_iid` (number): IID do merge request
- `comment` (string): Texto do comentário
- `file_path` (string): Caminho do arquivo no repositório
- `line_number` (number): Número da linha
- `line_type` (string, opcional): Tipo da linha - 'new' ou 'old' (padrão: 'new')

**Exemplo:**
```json
{
  "project_id": "grupo/projeto",
  "merge_request_iid": 42,
  "comment": "Considere usar const ao invés de let aqui",
  "file_path": "src/services/UserService.ts",
  "line_number": 25,
  "line_type": "new"
}
```

#### 7. `create_merge_request`

Cria um novo merge request.

**Parâmetros:**
- `project_id` (string): ID ou caminho do projeto
- `source_branch` (string): Nome da branch de origem
- `target_branch` (string): Nome da branch de destino
- `title` (string): Título do merge request
- `description` (string, opcional): Descrição
- `remove_source_branch` (boolean, opcional): Remover branch de origem após merge (padrão: false)

**Exemplo:**
```json
{
  "project_id": "grupo/projeto",
  "source_branch": "feature/nova-funcionalidade",
  "target_branch": "main",
  "title": "feat: Implementa nova funcionalidade",
  "description": "## Descrição\n\nImplementação da feature X",
  "remove_source_branch": true
}
```

#### 8. `compare_merge_requests`

Compara dois merge requests de repositórios diferentes. Útil quando se abstrai código de um microsserviço para uma biblioteca específica.

**Parâmetros:**
- `mr1_project_id` (string): ID do primeiro projeto
- `mr1_iid` (number): IID do primeiro merge request
- `mr2_project_id` (string): ID do segundo projeto
- `mr2_iid` (number): IID do segundo merge request

**Exemplo:**
```json
{
  "mr1_project_id": "grupo/microservico-a",
  "mr1_iid": 42,
  "mr2_project_id": "grupo/lib-comum",
  "mr2_iid": 15
}
```

**Retorno:**
- Informações completas de ambos os merge requests
- Mudanças (diffs) de cada um
- Estatísticas de arquivos alterados

**Caso de uso:**
Quando você move código de um microsserviço para uma biblioteca compartilhada, pode comparar o MR que remove o código do microsserviço com o MR que adiciona à biblioteca, verificando se toda a funcionalidade foi migrada corretamente.

## Desenvolvimento

### Estrutura para Adicionar Novos Servidores

Para adicionar um novo servidor MCP:

1. Crie um novo diretório em `src/servers/`:
```bash
mkdir -p src/servers/novo-servidor
```

2. Crie o arquivo `index.ts` seguindo o padrão:
```typescript
#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";

// Defina suas ferramentas
const tools: Tool[] = [
  // ... suas ferramentas
];

// Configure o servidor
const server = new Server(
  {
    name: "nome-do-servidor",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Implemente os handlers
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  // Implemente a lógica das ferramentas
});

// Inicie o servidor
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Servidor MCP rodando");
}

main().catch((error) => {
  console.error("Erro fatal:", error);
  process.exit(1);
});
```

3. Adicione o script de execução no `package.json`:
```json
{
  "scripts": {
    "start:novo-servidor": "node dist/servers/novo-servidor/index.js"
  }
}
```

4. Rebuild o projeto:
```bash
npm run build
```

### Scripts Disponíveis

- `npm run build` - Compila TypeScript para JavaScript
- `npm run build:watch` - Compila em modo watch
- `npm run clean` - Remove arquivos compilados
- `npm run rebuild` - Limpa e recompila
- `npm run start:gitlab` - Executa o servidor GitLab

### Tecnologias Utilizadas

- **TypeScript** - Linguagem principal
- **@modelcontextprotocol/sdk** - SDK do Model Context Protocol
- **@gitbeaker/rest** - Cliente REST da API do GitLab
- **Node.js** - Runtime

## Troubleshooting

### Erro: "GITLAB_TOKEN environment variable is required"

Certifique-se de que a variável de ambiente `GITLAB_TOKEN` está definida antes de executar o servidor.

### Erro de permissão ao executar build.sh

```bash
chmod +x build.sh
```

### Erro ao adicionar comentário em diff

Verifique se:
- O arquivo existe no merge request
- O número da linha é válido
- O merge request não foi mesclado ainda

### Servidor não aparece no Windsurf/Claude

1. Verifique se o caminho no arquivo de configuração está correto (caminho absoluto)
2. Certifique-se de que o build foi executado (`npm run build`)
3. Reinicie o Windsurf/Claude Desktop
4. Verifique os logs do servidor

## Licença

MIT

## Contribuindo

Para adicionar novas funcionalidades ao servidor GitLab ou criar novos servidores MCP, siga a estrutura estabelecida e mantenha a consistência com os padrões existentes.
