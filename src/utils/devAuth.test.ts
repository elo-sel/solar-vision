import { getDevCredentials, getDevAuthHeaders, isDevLogin } from './devAuth';

/**
 * Substitui variáveis de ambiente só durante o teste (restauradas no afterEach).
 */
const setEnv = (vars: Record<string, string | undefined>): void => {
  jest.replaceProperty(process, 'env', { ...process.env, ...vars } as NodeJS.ProcessEnv);
};

const DEV_ENV = {
  NODE_ENV: 'development',
  NEXT_PUBLIC_DEV_USER: 'dev-user',
  NEXT_PUBLIC_DEV_PASSWORD: 'dev-pass',
};

describe('devAuth', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('getDevCredentials', () => {
    it('retorna as credenciais em desenvolvimento quando usuário e senha estão definidos', () => {
      setEnv(DEV_ENV);

      expect(getDevCredentials()).toEqual({ user: 'dev-user', password: 'dev-pass' });
    });

    it('retorna null em produção, mesmo com as variáveis definidas', () => {
      setEnv({ ...DEV_ENV, NODE_ENV: 'production' });

      expect(getDevCredentials()).toBeNull();
    });

    it('retorna null em teste (NODE_ENV=test), mesmo com as variáveis definidas', () => {
      setEnv({ ...DEV_ENV, NODE_ENV: 'test' });

      expect(getDevCredentials()).toBeNull();
    });

    it('retorna null quando falta o usuário ou a senha', () => {
      setEnv({ ...DEV_ENV, NEXT_PUBLIC_DEV_USER: undefined });
      expect(getDevCredentials()).toBeNull();

      setEnv({ ...DEV_ENV, NEXT_PUBLIC_DEV_PASSWORD: '' });
      expect(getDevCredentials()).toBeNull();
    });
  });

  describe('getDevAuthHeaders', () => {
    it('monta os headers x-dev-* em desenvolvimento', () => {
      setEnv(DEV_ENV);

      expect(getDevAuthHeaders()).toEqual({
        'x-dev-user': 'dev-user',
        'x-dev-password': 'dev-pass',
      });
    });

    it('não envia nenhum header de dev em produção', () => {
      setEnv({ ...DEV_ENV, NODE_ENV: 'production' });

      expect(getDevAuthHeaders()).toEqual({});
    });
  });

  describe('isDevLogin', () => {
    it('aceita o par exato de usuário e senha do ambiente em desenvolvimento', () => {
      setEnv(DEV_ENV);

      expect(isDevLogin('dev-user', 'dev-pass')).toBe(true);
    });

    it('recusa senha incorreta', () => {
      setEnv(DEV_ENV);

      expect(isDevLogin('dev-user', 'errada')).toBe(false);
    });

    it('recusa qualquer login em produção', () => {
      setEnv({ ...DEV_ENV, NODE_ENV: 'production' });

      expect(isDevLogin('dev-user', 'dev-pass')).toBe(false);
    });

    it('recusa login vazio quando as variáveis não estão definidas', () => {
      setEnv({ NODE_ENV: 'development', NEXT_PUBLIC_DEV_USER: undefined, NEXT_PUBLIC_DEV_PASSWORD: undefined });

      expect(isDevLogin('', '')).toBe(false);
    });
  });
});
