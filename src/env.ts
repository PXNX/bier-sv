import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Public configuration. Everything here reaches the browser bundle, so never
 * put a secret in it. Set values in `.env` (see `.env.example`).
 */
export const variables = defineEnvVars({
  PUBLIC_GOOGLE_CLIENT_ID: {
    public: true,
    description: 'Google Identity Services client ID for "Sign in with Google". Empty disables sign-in.',
    // Optional: a build without a client id still runs, it just cannot sign in.
    schema: (value) => value ?? '',
  },
});
