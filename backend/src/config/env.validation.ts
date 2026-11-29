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
    then: Joi.string().invalid('missing-google-client-id').required(),
    otherwise: Joi.string().optional(),
  }),
  GOOGLE_CLIENT_SECRET: Joi.when('NODE_ENV', {
    is: 'production',
    then: Joi.string().invalid('missing-google-client-secret').required(),
    otherwise: Joi.string().optional(),
  }),
  GOOGLE_CALLBACK_URL: requiredInProduction(Joi.string().uri()),
  FRONTEND_URL: requiredInProduction(Joi.string().uri()),
}).unknown(true);

export const envValidationOptions = {
  allowUnknown: true,
  abortEarly: false,
};
