# SentiHeal

**A mental-wellness support interface prototype**

> **Safety and privacy:** SentiHeal is not a medical device, healthcare provider,
> crisis service, or substitute for professional care. The optional cloud chat is a
> general-purpose AI feature, not clinical advice and not monitored for emergencies.
> Do not include real health information or identifying details in chat. Cloud chat
> sign-in requires an email address stored by Amazon Cognito.

## Overview

SentiHeal is a React prototype for conversation, mood tracking, CBT-style exercises,
crisis resources, and family-support screens. Most screens use sample data and
browser-only state. An optional, authenticated chat path can call Amazon Bedrock after
the AWS backend is deployed and configured; it is disabled unless all required public
configuration values are present.

## What works today

- **Conversation:** local sample replies by default. When configured, users sign in
  with Amazon Cognito, accept an explicit disclosure, and send only the current message
  through AWS AppSync and Lambda to Amazon Bedrock. The chat API does not keep a
  conversation history.
- **Mood and CBT screens:** prototype interactions with sample or in-memory state;
  entries are not saved to an account.
- **Crisis resources:** direct call/text links for U.S. services and links to official
  resource websites. The app does not detect crises, contact anyone automatically, or
  dispatch emergency services.
- **Family Connect:** sample profiles and local UI controls. It does not send
  invitations or share updates with other people.
- **Voice input:** a UI demonstration; speech recognition is not connected.

The AWS resources are not deployed by this repository. A working cloud-chat deployment
requires an AWS account, a Bedrock model available to that account, and the setup below.
No database or chat transcript persistence is included.

## Application screenshots

The gallery reuses screenshots previously attached to this repository. They show the UI
only; sample content in them is illustrative and does not prove that AI, persistence,
clinical monitoring, privacy controls, or emergency integrations are active.

<p align="center">
  <img src="https://github.com/user-attachments/assets/b53fb75c-70a5-4c14-a86f-9341829223c9" width="48%" alt="SentiHeal application screenshot 1" />
  <img src="https://github.com/user-attachments/assets/443753b8-342b-4b42-9f0b-3e508cdcdb2c" width="48%" alt="SentiHeal application screenshot 2" />
</p>
<p align="center">
  <img src="https://github.com/user-attachments/assets/c083e652-de9d-4de0-a886-757e06c4e403" width="48%" alt="SentiHeal application screenshot 3" />
  <img src="https://github.com/user-attachments/assets/b7f55b5b-4faa-4964-88f5-c09ddf971941" width="48%" alt="SentiHeal application screenshot 4" />
</p>
<p align="center">
  <img src="https://github.com/user-attachments/assets/bb604c80-17be-406f-b3c4-829ac31144db" width="48%" alt="SentiHeal application screenshot 5" />
  <img src="https://github.com/user-attachments/assets/467ee12a-13a6-4bb5-b97c-c8220bf3414b" width="48%" alt="SentiHeal application screenshot 6" />
</p>
<p align="center">
  <img src="https://github.com/user-attachments/assets/77a8aad1-1e98-4adf-91dc-25c6625b7ce8" width="48%" alt="SentiHeal application screenshot 7" />
  <img src="https://github.com/user-attachments/assets/21a64ea9-ccd4-49a9-80bf-a01f314552fa" width="48%" alt="SentiHeal application screenshot 8" />
</p>

## Technology

| Area | Implementation |
| --- | --- |
| Frontend | React 18, TypeScript, Vite 5 |
| UI | Tailwind CSS, shadcn/ui, Radix UI |
| Authentication | Amazon Cognito User Pools (optional cloud chat) |
| API | AWS AppSync GraphQL with Cognito authorization |
| Chat runtime | AWS Lambda and Amazon Bedrock Converse |
| Persistence | No database; the chat resolver does not store transcripts |
| Static hosting | GitHub Pages workflow in `.github/workflows/deploy.yml` |
| Infrastructure | AWS SAM/CloudFormation template in `infra/template.yaml` |

## AWS architecture

![SentiHeal AWS architecture](docs/images/aws-architecture.svg)

The diagram shows the implemented cloud-chat design, not provisioned resources.
GitHub Pages is the current frontend host; S3/CloudFront are not deployed by this
repository. The backend template provisions Cognito, AppSync, Lambda, and the Lambda
permission to invoke a Bedrock foundation model. It intentionally does not include
DynamoDB, automated crisis workflows, SNS notifications, or cross-account backups.

See [AWS architecture and security notes](docs/aws-architecture.md) for the request
flow, deployment boundary, and limitations.

## Prerequisites

- Node.js 20 LTS and npm for the frontend.
- AWS CLI and AWS SAM CLI only if deploying the optional backend.
- An AWS account/region with access to the Bedrock model you intend to use.

## Local setup

```bash
git clone https://github.com/luvhac7/sentiheal.git
cd sentiheal
npm ci
cp .env.example .env.local
npm run dev
```

The checked-in example enables local demo mode. Vite prints the local URL after
startup; stop the server with `Ctrl+C`. Local demo chat replies are sample text and
are not sent to AWS.

## Build, tests, and lint

```bash
npm run test:backend
npm run build
npm run lint
```

`npm run build` writes the static site to `dist/`. `npm run preview` serves that build
locally. The backend tests use Node's built-in test runner and do not call AWS.

## Configure and deploy cloud chat

1. Authenticate the AWS CLI to the account and region where you will deploy. Confirm
   the Bedrock foundation model is available to your account in that region.
2. Build and deploy the SAM template:

   ```bash
   sam build --template-file infra/template.yaml
   sam deploy --guided --template-file .aws-sam/build/template.yaml --capabilities CAPABILITY_IAM
   ```

   Supply a stack name, region, and the `BedrockModelId` parameter when prompted.
   Review the resources and costs before approving deployment. Keep the stack outputs
   (`GraphQLUrl`, `UserPoolId`, `UserPoolClientId`, and `Region`) for frontend
   configuration.
3. For a GitHub Pages deployment, add these **repository Actions variables** under
   **Settings → Secrets and variables → Actions → Variables**:

   | Variable | Value |
   | --- | --- |
   | `VITE_AWS_REGION` | SAM output `Region` |
   | `VITE_APPSYNC_GRAPHQL_URL` | SAM output `GraphQLUrl` |
   | `VITE_COGNITO_USER_POOL_ID` | SAM output `UserPoolId` |
   | `VITE_COGNITO_USER_POOL_CLIENT_ID` | SAM output `UserPoolClientId` |
   | `VITE_DEMO_MODE` | `false` |

   These identifiers are public frontend configuration, not credentials. The frontend
   workflow reads them during its build. Never put AWS access keys, model secrets, or
   other credentials in `VITE_*` variables.
4. Run the GitHub Pages workflow from `main` or use **Actions → Deploy to GitHub
   Pages → Run workflow**. For a local cloud build, put the same values in
   `.env.local`; never commit that file.

To return to the local demonstration, clear the cloud values and set
`VITE_DEMO_MODE=true`. Deleting the stack deletes the Cognito user pool and its accounts.
Review AWS resources and costs before cleanup.

## Data handling and limitations

- Cloud chat sends the current message to AppSync, Lambda, and Bedrock only after sign-in
  and explicit consent. The client does not send prior messages; the Lambda resolver
  does not persist them.
- Cloud sign-up requires an email address stored in the Cognito user pool. The app has
  no self-service account deletion; an AWS administrator must delete an account or
  remove the user pool.
- Local chat, mood, CBT, safety-plan, and family UI state is not saved to an account.
  Safety-plan fields clear when leaving the screen.
- The Lambda logs only a request ID and provider error name on model failure; review
  AWS account-level logging, model availability, and provider terms for your deployment.
- The app does not provide crisis monitoring, risk assessment, automatic dispatch, or
  clinical recommendations. Crisis-screen phone and text actions open the device's
  dialer or messaging app; the user must choose to make contact.
- No HIPAA-compliance, encryption-at-rest, end-to-end-encryption, or clinical-validation
  claim is made. AWS service selection alone does not establish legal compliance.

## Crisis and medical safety

If there is immediate danger in the United States, call **911**. For emotional distress
or suicidal crisis in the United States, call or text **988**. The app does not initiate
these contacts. Official resources:

- [988 Suicide & Crisis Lifeline](https://988lifeline.org/get-help/)
- [Crisis Text Line](https://www.crisistextline.org/) — text HOME to 741741
- [NAMI HelpLine](https://www.nami.org/nami-helpline/)
- [SAMHSA National Helpline](https://www.samhsa.gov/find-help/helplines/national-helpline)
- [FindTreatment.gov](https://findtreatment.gov/)

These are U.S. services; availability and eligibility may vary. Outside the United
States, contact local emergency services or an appropriate local support service.

## Current deployment

The GitHub Actions workflow builds the Vite app and deploys `dist/` to GitHub Pages.
It does not provision AWS resources. Cloud chat is unavailable on the hosted site until
the SAM backend is deployed and the public frontend variables are configured.

## Project structure

```text
.
├── .github/workflows/deploy.yml
├── backend/chat/                 # Bedrock Lambda handler and tests
├── docs/
│   ├── README.template.md
│   ├── aws-architecture.md
│   └── images/aws-architecture.svg
├── infra/template.yaml           # AWS SAM/CloudFormation resources
├── src/
│   ├── components/
│   ├── hooks/
│   ├── lib/                      # AWS config and authenticated chat client
│   └── pages/
└── package.json
```

## Reusable product documentation

Use [`docs/README.template.md`](docs/README.template.md) as a starting point for related
projects. It separates implemented behavior from proposals and includes setup,
architecture, screenshots, and safety sections.

## Contributing

1. Create a focused branch from `main`.
2. Keep user-facing feature, privacy, and safety statements accurate to the code.
3. Run the backend tests and frontend build; run lint and report any existing failures.
4. Open a pull request with a concise summary and validation results.

## License

No root `LICENSE` file is present. Confirm the intended license before redistributing
the project.
