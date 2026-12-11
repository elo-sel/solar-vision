/**
 * Credenciais do bypass de desenvolvimento (apenas `next dev`).
 *
 * Variáveis NEXT_PUBLIC_* são embutidas no bundle do navegador em tempo de build.
 * Por isso o acesso a elas fica atrás da checagem de NODE_ENV: no build de produção
 * o Next troca `process.env.NODE_ENV` por "production", a função retorna cedo e o
 * minificador remove o resto — as credenciais não chegam ao navegador.
 * Nunca defina NEXT_PUBLIC_DEV_* nos ambientes de homologação/produção.
 */
export interface DevCredentials {
  user: string;
  password: string;
}

export const getDevCredentials = (): DevCredentials | null => {
  if (process.env.NODE_ENV !== 'development') return null;

  const user = process.env.NEXT_PUBLIC_DEV_USER;
  const password = process.env.NEXT_PUBLIC_DEV_PASSWORD;
  if (!user || !password) return null;

  return { user, password };
};

/**
 * Headers aceitos pelo bypass de dev do back-end. Vazio fora de desenvolvimento.
 */
export const getDevAuthHeaders = (): Record<string, string> => {
  const credentials = getDevCredentials();
  if (!credentials) return {};

  return {
    'x-dev-user': credentials.user,
    'x-dev-password': credentials.password,
  };
};

/**
 * Indica se o par informado na tela de login é o da conta de desenvolvimento.
 */
export const isDevLogin = (email: string, password?: string): boolean => {
  const credentials = getDevCredentials();
  if (!credentials) return false;

  return email === credentials.user && password === credentials.password;
};
