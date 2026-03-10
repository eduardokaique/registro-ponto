# Registro de Ponto

Sistema web de registro de ponto eletrônico para até 50 funcionários, com painel do gestor, geolocalização não-bloqueante e exportação de relatórios CSV.

## Stack

- **Next.js 14** (App Router)
- **PostgreSQL** via Docker + **Prisma ORM**
- **NextAuth.js** (JWT, sessão de 8h)
- **Tailwind CSS**
- **Playwright** (testes E2E)

## Pré-requisitos

- Node.js 18+
- Docker Desktop

## Setup

### 1. Instalar dependências

```bash
npm install
```

### 2. Subir o banco de dados

```bash
docker run -d \
  --name registro-ponto-db \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=registro_ponto \
  -p 5432:5432 \
  postgres:16
```

### 3. Configurar variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/registro_ponto"
NEXTAUTH_SECRET="seu-secret-aqui"
NEXTAUTH_URL="http://localhost:3000"
```

### 4. Criar o schema e popular o banco

```bash
npx prisma db push
npm run db:seed
```

### 5. Iniciar o servidor

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

## Credenciais de acesso (seed)

| Papel | E-mail | Senha |
|-------|--------|-------|
| Gestor | gestor@empresa.com | senha123 |
| Funcionário | joao@empresa.com | senha123 |

## Funcionalidades

### Funcionário (`/dashboard`)
- Registrar **Entrada**, **Saída**, **Início/Fim de Pausa**
- Captura de geolocalização (não-bloqueante — salva `null` se negada)
- Campo de observação opcional (máx. 200 caracteres)
- Exibição de horas trabalhadas no dia
- Histórico de registros do dia

### Gestor (`/admin`)
- Visão geral de todos os funcionários com status em tempo real
- Cards de resumo: Trabalhando / Em pausa / Saíram / Sem registro
- Gerenciar funcionários: criar, ativar/desativar
- Exportar relatório CSV por período

## Sequência de registros

```
NONE → IN → BREAK_START → BREAK_END → OUT → IN → ...
```

Registros fora de sequência são rejeitados pela API com status `409`.

## Scripts disponíveis

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run db:generate` | Gerar Prisma Client |
| `npm run db:studio` | Abrir Prisma Studio |
| `npm run db:seed` | Popular banco com dados iniciais |
| `npm run test:e2e` | Rodar testes E2E com Playwright |
| `npm run test:e2e:ui` | Rodar testes com interface visual |

## Estrutura do projeto

```
src/
├── app/
│   ├── (employee)/dashboard/   # Painel do funcionário
│   ├── (manager)/admin/        # Painel do gestor
│   ├── api/
│   │   ├── auth/               # NextAuth
│   │   ├── time-records/       # Registrar ponto
│   │   ├── users/              # Gerenciar funcionários
│   │   ├── reports/export/     # Exportar CSV
│   │   └── test/cleanup/       # Limpeza para testes (dev only)
│   └── login/
├── lib/
│   ├── auth.ts                 # Configuração NextAuth
│   ├── db.ts                   # Prisma client
│   └── time-records.ts         # Lógica de sequência e cálculo de horas
├── components/ui/
└── middleware.ts               # Proteção de rotas por role
prisma/
├── schema.prisma
└── seed.ts
e2e/                            # Testes Playwright
```

## Modelos de dados

**User**: `id`, `name`, `email`, `password` (bcrypt), `role` (EMPLOYEE | MANAGER), `department`, `active`

**TimeRecord**: `id`, `userId`, `type` (IN | OUT | BREAK_START | BREAK_END), `timestamp`, `lat`, `lng`, `ip`, `notes`
