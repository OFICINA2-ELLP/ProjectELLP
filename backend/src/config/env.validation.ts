import * as Joi from 'joi';

const POSTGRES_URL = /^postgres(ql)?:\/\//;

const postgresUrl = Joi.string().custom((value: string, helpers) => {
  if (!POSTGRES_URL.test(value)) {
    return helpers.error('any.invalid');
  }
  return value;
}, 'URL do Postgres');

/** Variáveis obrigatórias apenas quando a API roda em produção. */
function requiredInProduction(schema: Joi.AnySchema): Joi.AlternativesSchema {
  return Joi.when('NODE_ENV', {
    is: 'production',
    then: schema.required(),
    otherwise: schema.optional(),
  });
}

/**
 * Validação do `.env` na inicialização. Em desenvolvimento/teste os valores
 * podem faltar (a app sobe sem banco e sem credenciais do Google); em produção
 * uma configuração ausente ou de exemplo derruba o boot com mensagem clara.
 */
export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'test', 'production')
    .default('development'),
  PORT: Joi.number().integer().min(1).max(65535).default(3001),

  // #15: obrigatórias em produção; no dev o Prisma abre a conexão sob demanda.
  DATABASE_URL: requiredInProduction(postgresUrl),
  DIRECT_URL: requiredInProduction(postgresUrl),

  JWT_SECRET: Joi.when('NODE_ENV', {
    is: 'production',
    then: Joi.string()
      .min(32)
      .invalid('dev-only-change-me', 'troque-por-um-texto-longo-e-aleatorio')
      .required()
      .messages({
        'string.min':
          'JWT_SECRET deve ter pelo menos 32 caracteres em produção',
        'any.invalid':
          'JWT_SECRET não pode usar o valor de desenvolvimento/exemplo em produção',
        'any.required': 'JWT_SECRET é obrigatório em produção',
      }),
    otherwise: Joi.string().min(1).optional(),
  }),
  JWT_EXPIRES_IN: Joi.string().default('1d'),

  GOOGLE_CLIENT_ID: Joi.when('NODE_ENV', {
    is: 'production',
    then: Joi.string()
      .pattern(/^[A-Za-z0-9-]+\.apps\.googleusercontent\.com$/)
      .invalid('missing-google-client-id', '<id>.apps.googleusercontent.com')
      .required()
      .messages({
        'string.pattern.base':
          'GOOGLE_CLIENT_ID deve ser um ID de cliente OAuth real em produção',
        'any.invalid': 'GOOGLE_CLIENT_ID não pode usar placeholder em produção',
        'any.required': 'GOOGLE_CLIENT_ID é obrigatório em produção',
      }),
    otherwise: Joi.string().optional(),
  }),
  GOOGLE_CLIENT_SECRET: Joi.when('NODE_ENV', {
    is: 'production',
    then: Joi.string()
      .min(16)
      .pattern(/^[A-Za-z0-9_-]+$/)
      .invalid('missing-google-client-secret', '<segredo>')
      .required()
      .messages({
        'string.min': 'GOOGLE_CLIENT_SECRET inválido em produção (muito curto)',
        'string.pattern.base':
          'GOOGLE_CLIENT_SECRET deve ser um segredo real em produção',
        'any.invalid':
          'GOOGLE_CLIENT_SECRET não pode usar placeholder em produção',
        'any.required': 'GOOGLE_CLIENT_SECRET é obrigatório em produção',
      }),
    otherwise: Joi.string().optional(),
  }),
  GOOGLE_CALLBACK_URL: Joi.when('NODE_ENV', {
    is: 'production',
    then: Joi.string()
      .uri({ scheme: ['https'] })
      .pattern(/\/api\/auth\/google\/callback$/)
      .required()
      .messages({
        'string.uri': 'GOOGLE_CALLBACK_URL deve ser HTTPS em produção',
        'string.pattern.base':
          'GOOGLE_CALLBACK_URL deve terminar em /api/auth/google/callback',
        'any.required': 'GOOGLE_CALLBACK_URL é obrigatório em produção',
      }),
    otherwise: Joi.string().uri().optional(),
  }),
  FRONTEND_URL: requiredInProduction(Joi.string().uri()),
}).unknown(true);

export const envValidationOptions = {
  allowUnknown: true,
  abortEarly: false,
};
