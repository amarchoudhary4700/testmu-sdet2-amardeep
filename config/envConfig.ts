/**
 * envConfig — config-driven environment switching.
 *
 * Set ENV=staging | production | local when running tests.
 * Defaults to staging.
 *
 * Usage:
 *   import { envConfig } from '../config/envConfig';
 *   console.log(envConfig.apiBaseUrl);
 */

type Environment = 'local' | 'staging' | 'production';

interface EnvConfig {
  env: Environment;
  baseUrl: string;
  apiBaseUrl: string;
  defaultTimeout: number;
}

const configs: Record<Environment, EnvConfig> = {
  local: {
    env: 'local',
    baseUrl: 'http://localhost:3000',
    apiBaseUrl: 'http://localhost:8080',
    defaultTimeout: 30_000,
  },
  staging: {
    env: 'staging',
    baseUrl: process.env.BASE_URL ?? 'https://staging.testmu.ai',
    apiBaseUrl: process.env.API_BASE_URL ?? 'https://api.staging.testmu.ai',
    defaultTimeout: 15_000,
  },
  production: {
    env: 'production',
    baseUrl: 'https://app.testmu.ai',
    apiBaseUrl: 'https://api.testmu.ai',
    defaultTimeout: 10_000,
  },
};

const env = (process.env.ENV ?? 'staging') as Environment;

if (!configs[env]) {
  throw new Error(`[envConfig] Unknown environment: '${env}'. Valid: local | staging | production`);
}

export const envConfig: EnvConfig = configs[env];
