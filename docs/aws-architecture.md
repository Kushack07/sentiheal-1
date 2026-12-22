# SentiHeal AWS Architecture

## Status and scope

The diagram documents the optional AWS chat backend included in this repository. The
backend infrastructure is **not deployed**. The frontend is currently built and
published to GitHub Pages by `.github/workflows/deploy.yml`; the workflow does not
provision AWS resources.

The SAM template provisions Amazon Cognito, AWS AppSync, an AWS Lambda resolver, and
permission for that function to invoke an Amazon Bedrock foundation model. This design
does not include a database, persistent chat transcripts, automated crisis detection
or dispatch, SMS/email notifications, S3/CloudFront hosting, or cross-account backups.
It is a prototype architecture, not a production or compliance certification.

## Architecture diagram

![SentiHeal AWS chat architecture](images/aws-architecture.svg)

## Components

| Component | Responsibility | Status |
| --- | --- | --- |
| GitHub Pages | Serves the Vite static frontend. | Current frontend hosting workflow |
| Amazon Cognito User Pools | Authenticates users for cloud chat. | Defined in SAM; not deployed |
| AWS AppSync | Cognito-authorized GraphQL API for chat requests. | Defined in SAM; not deployed |
| AWS Lambda | Validates message size and calls Bedrock server-side. | Defined in SAM; not deployed |
| Amazon Bedrock | Generates a short general-support response using Converse. | Model access and deployment required |
| Amazon CloudWatch | Receives AppSync error logs and Lambda operational errors. | Configured by template/runtime |
| AWS SAM / CloudFormation | Builds and provisions the backend resources. | Template is in `infra/template.yaml` |

No DynamoDB, S3, Step Functions, SNS, AWS Backup, KMS key, or dedicated VPC is
provisioned by this template. AWS-managed encryption and service defaults do not amount
to an application-level compliance or confidentiality guarantee.

## Request and data flow

1. A user opens the static frontend on GitHub Pages. The frontend configuration contains
   public AWS identifiers, not credentials.
2. Cognito authenticates the user. The browser sends the Cognito ID token to AppSync.
3. After the user accepts the disclosure, the browser sends only the current chat
   message to the `sendMessage` GraphQL mutation.
4. AppSync invokes the Lambda resolver. The function rejects empty or overlong messages,
   uses a server-side model ID, and sends the current message to Bedrock Converse.
5. Lambda returns the response through AppSync to the browser. The chat API does not
   store a transcript or add previous messages to later model requests.
6. On model errors, Lambda logs a request ID and error name only. AppSync is configured
   for error-level logs with verbose content excluded.

The absence of application transcript storage does not guarantee that no service-level
metadata is retained. Review AWS account logging, model configuration, regional
availability, and current AWS service terms before sending any sensitive information.

## Deployment

The frontend can stay on GitHub Pages while the backend runs in AWS:

```bash
sam build --template-file infra/template.yaml
sam deploy --guided --template-file .aws-sam/build/template.yaml --capabilities CAPABILITY_IAM
```

Provide a stack name, region, and `BedrockModelId` during guided deployment. Confirm
that the model is available to the account in that region and review the resources,
permissions, and potential costs before creating the stack.

After deployment, set these GitHub Actions **variables** so the Pages build can
configure the client: `VITE_AWS_REGION`, `VITE_APPSYNC_GRAPHQL_URL`,
`VITE_COGNITO_USER_POOL_ID`, `VITE_COGNITO_USER_POOL_CLIENT_ID`, and
`VITE_DEMO_MODE=false`. The first four are public identifiers and must not be treated as
secrets. Never expose AWS access keys or provider credentials to the browser.

For local cloud-chat testing, set the same values in an untracked `.env.local` file.
Use `VITE_DEMO_MODE=true` with the AWS values unset to use sample replies without a
network request.

## Security, privacy, and safety limits

- Cloud chat requires Cognito authentication and an explicit in-product consent action.
- Cognito stores the email address used to sign up. SentiHeal has no self-service
  account-deletion flow; an AWS administrator must remove the account or user pool.
- The browser and Lambda send only the current message; the application does not persist
  transcripts or mood/family/safety-plan data.
- Lambda limits the message to 2,000 characters, limits model output to 300 tokens, uses
  a fixed server-side system prompt, and caps reserved concurrent executions.
- The template does not configure per-user rate limits, bot/abuse controls, cost alarms,
  a web application firewall, or production incident response. Add and test these
  controls before making cloud chat publicly available.
- The system prompt is not a clinical safety control. The model does not assess risk,
  monitor users, or contact emergency services. The crisis screen offers user-initiated
  direct phone/text links only.
- Do not enter real health information or identifying details. This project makes no
  HIPAA, clinical-validation, end-to-end-encryption, or legal-compliance claim. AWS
  service selection alone does not establish compliance.

## Crisis resources

The in-app direct contact links are U.S.-specific. The user must initiate the call or
text; SentiHeal does not send anything automatically.

- [988 Suicide & Crisis Lifeline](https://988lifeline.org/get-help/)
- [Crisis Text Line](https://www.crisistextline.org/) — text HOME to 741741
- [NAMI HelpLine](https://www.nami.org/nami-helpline/)
- [SAMHSA National Helpline](https://www.samhsa.gov/find-help/helplines/national-helpline)
- [FindTreatment.gov](https://findtreatment.gov/)

For immediate danger in the United States, call 911. Outside the United States, contact
local emergency services or an appropriate local support service.
