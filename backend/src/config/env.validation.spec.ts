import * as Joi from 'joi';
import { envValidationOptions, envValidationSchema } from './env.validation';

const validProductionEnv = {
  NODE_ENV: 'production',
  PORT: '3001',
  DATABASE_URL:
    'postgresql://postgres.ref:senha@aws-0-sa-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1',
  DIRECT_URL:
    'postgresql://postgres.ref:senha@aws-0-sa-east-1.pooler.supabase.com:5432/postgres',
  JWT_SECRET: 'uma-chave-longa-e-aleatoria-com-mais-de-32-caracteres',
  JWT_EXPIRES_IN: '1d',
  GOOGLE_CLIENT_ID: 'real-client-id.apps.googleusercontent.com',
  GOOGLE_CLIENT_SECRET: 'real-client-secret',
  GOOGLE_CALLBACK_URL: 'https://app.vercel.app/api/auth/google/callback',
  FRONTEND_URL: 'https://app.vercel.app',
};

function validate(
  env: Record<string, string>,
): Joi.ValidationResult<Record<string, unknown>> {
  return envValidationSchema.validate(env, envValidationOptions);
}

describe('validação das variáveis de ambiente', () => {
  it('permite dev sem .env (health check continua funcionando)', () => {
    const result = validate({});

    expect(result.error).toBeUndefined();
    expect(result.value).toMatchObject({ NODE_ENV: 'development', PORT: 3001 });
  });

  it('aceita valores de exemplo fora de produção', () => {
    const { error } = validate({
      JWT_SECRET: 'dev-only-change-me',
      GOOGLE_CLIENT_ID: 'missing-google-client-id',
    });

    expect(error).toBeUndefined();
  });

  it('exige todas as variáveis em produção, com mensagem clara', () => {
    const { error } = validate({ NODE_ENV: 'production' });
    const message = error?.message ?? '';

    expect(message).toContain('JWT_SECRET');
    expect(message).toContain('DATABASE_URL');
    expect(message).toContain('DIRECT_URL');
    expect(message).toContain('GOOGLE_CLIENT_ID');
    expect(message).toContain('GOOGLE_CLIENT_SECRET');
    expect(message).toContain('GOOGLE_CALLBACK_URL');
    expect(message).toContain('FRONTEND_URL');
  });

  it('rejeita segredos conhecidos e curtos em produção', () => {
    const example = validate({
      ...validProductionEnv,
      JWT_SECRET: 'troque-por-um-texto-longo-e-aleatorio',
    });
    const short = validate({ ...validProductionEnv, JWT_SECRET: 'curto' });

    expect(example.error?.message).toContain(
      'valor de desenvolvimento/exemplo',
    );
    expect(short.error?.message).toContain('32 caracteres');
  });

  it('rejeita placeholders do Google em produção', () => {
    const missingId = validate({
      ...validProductionEnv,
      GOOGLE_CLIENT_ID: 'missing-google-client-id',
    });
    const exampleId = validate({
      ...validProductionEnv,
      GOOGLE_CLIENT_ID: '<id>.apps.googleusercontent.com',
    });
    const exampleSecret = validate({
      ...validProductionEnv,
      GOOGLE_CLIENT_SECRET: '<segredo>',
    });

    expect(missingId.error?.message).toContain('GOOGLE_CLIENT_ID');
    expect(exampleId.error?.message).toContain('GOOGLE_CLIENT_ID');
    expect(exampleSecret.error?.message).toContain('GOOGLE_CLIENT_SECRET');
  });

  it('rejeita callback HTTP em produção', () => {
    const { error } = validate({
      ...validProductionEnv,
      GOOGLE_CALLBACK_URL: 'http://localhost:3001/auth/google/callback',
    });

    expect(error?.message).toContain('GOOGLE_CALLBACK_URL');
  });

  it('rejeita JWT_SECRET vazio em produção', () => {
    const { error } = validate({
      ...validProductionEnv,
      JWT_SECRET: '',
    });

    expect(error?.message).toContain('JWT_SECRET');
  });

  it('rejeita URL de banco que não seja Postgres', () => {
    const { error } = validate({
      ...validProductionEnv,
      DATABASE_URL: 'mysql://localhost:3306/ellp',
    });

    expect(error?.message).toContain('DATABASE_URL');
  });

  it('aceita uma configuração de produção completa', () => {
    const { error } = validate(validProductionEnv);

    expect(error).toBeUndefined();
  });
});
