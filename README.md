# Qyou

An everyday-services marketplace connecting people who need help with assistants who can provide it.

**Website:** [Qyou](https://joinqyou.vercel.app)

## About

Qyou helps customers describe a task, receive quotes from assistants, and choose the offer that works for them.

Assistants can create profiles, list their services, and apply to join the marketplace.

## Features

- Customer registration, email verification, and account management
- Assistant profiles and onboarding applications
- Service categories, tasks, and service locations
- Customer service requests
- Assistant quotes and quote selection
- Administrative review of assistant applications

## Technology

- Next.js
- React
- NestJS
- PostgreSQL
- Prisma
- TypeScript
- pnpm workspaces

## Getting Started

### Prerequisites

Ensure you have the following installed:

- Node.js (use the version specified by the repository)
- pnpm (use the version specified by the repository)
- Git
- Docker and Docker Compose (if required by the local development environment)

### Installation

Clone the repository:

```bash
git clone <repository-url>
cd Qyou
```

Enable Corepack and install dependencies:

```bash
corepack enable
pnpm install
```

Start the local database, run migrations, and launch the development environment:

```bash
pnpm db:up
pnpm db:migrate
pnpm dev
```

### Environment Configuration

Use the checked-in environment example as the starting point.

Configure the following for your local environment:

- Database connection
- Web and API origins
- Authentication secrets
- Email provider settings

**Important:** Never commit `.env` files, credentials, API keys, or other secrets.

## Available Commands

| Command | Description |
|---|---|
| `pnpm dev` | Start the development applications. |
| `pnpm dev:api` | Start the API. |
| `pnpm dev:web` | Start the web application. |
| `pnpm db:up` | Start local database services. |
| `pnpm db:migrate` | Apply database migrations. |
| `pnpm check` | Run the project's quality checks. |
| `pnpm test:e2e` | Run browser end-to-end tests. |

For the complete and current command list, check the root and application-level `package.json` files.

## Documentation

See [`docs/PRODUCT.md`](docs/PRODUCT.md) and the [`docs/`](docs/) directory for:

- Product documentation
- Architecture details
- Additional development guidance

## Contributing

Contributions are welcome.

Before opening a pull request:

1. Review the project documentation and existing conventions.
2. Create a branch for your change.
3. Keep changes focused and include tests where appropriate.
4. Run the relevant lint, type-check, test, and build commands.
5. Update documentation whenever behaviour or setup instructions change.

Please open an issue to discuss significant changes before investing substantial effort.

## Security

Do not report security vulnerabilities in public issues.

Contact the project maintainers privately with a description of the issue and steps to reproduce it.

## License

See the repository's `LICENSE` file for the applicable license.

If no `LICENSE` file is present, all rights remain with the copyright holder, and reuse is not automatically permitted.
