import { Amplify } from "aws-amplify";

const region = import.meta.env.VITE_AWS_REGION?.trim();
const graphqlEndpoint = import.meta.env.VITE_APPSYNC_GRAPHQL_URL?.trim();
const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID?.trim();
const userPoolClientId = import.meta.env.VITE_COGNITO_USER_POOL_CLIENT_ID?.trim();

export const cloudChatConfigured = Boolean(
  region && graphqlEndpoint && userPoolId && userPoolClientId,
);
export const demoMode = import.meta.env.VITE_DEMO_MODE === "true";

if (region && graphqlEndpoint && userPoolId && userPoolClientId) {
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId,
        userPoolClientId,
      },
    },
  });
}

export const appSyncEndpoint = graphqlEndpoint;
export const awsRegion = region;
