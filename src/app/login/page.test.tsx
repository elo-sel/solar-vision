import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import LoginPage from './page';

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

// O Logo lê a identidade visual do BrandContext
jest.mock('@/contexts/BrandContext', () => ({
  useBrand: () => ({
    brand: { primaryColor: '#4f46e5', companyName: 'Solar Vision', logoUrl: '' },
  }),
}));

// Credenciais que o LoginForm falso envia ao clicar em "entrar"
const mockCredentials: { email: string; password?: string } = { email: '', password: '' };

// Mock do componente LoginForm para focar no teste da página
jest.mock('../../components/auth/LoginForm', () => {
  return function MockLoginForm({ onSubmit }: { onSubmit: (c: { email: string; password?: string }) => void }) {
    return (
      <div data-testid="login-form">
        Mock LoginForm
        <button type="button" onClick={() => onSubmit({ ...mockCredentials })}>entrar</button>
      </div>
    );
  };
});

/**
 * Substitui variáveis de ambiente só durante o teste (restauradas no afterEach).
 */
const setEnv = (vars: Record<string, string | undefined>): void => {
  jest.replaceProperty(process, 'env', { ...process.env, ...vars } as NodeJS.ProcessEnv);
};

const submitLogin = (email: string, password?: string): void => {
  mockCredentials.email = email;
  mockCredentials.password = password;
  fireEvent.click(screen.getByText('entrar'));
};

describe('LoginPage', () => {
  beforeEach(() => {
    localStorage.clear();
    mockPush.mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('deve renderizar o logo da Solar Vision e o formulário de login', () => {
    render(<LoginPage />);

    // Verifica a presença do logo (contendo Solar e Vision)
    expect(screen.getAllByText(/solar/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/vision/i).length).toBeGreaterThan(0);

    // Verifica se o formulário de login está presente
    expect(screen.getByTestId('login-form')).toBeInTheDocument();
  });

  it('deve ter o layout de fundo escuro (slate-900)', () => {
    const { container } = render(<LoginPage />);
    const mainWrapper = container.firstChild;

    // Verifica se a classe de fundo escuro do Tailwind está presente
    expect(mainWrapper).toHaveClass('bg-slate-900');
  });

  it('deve centralizar o card de login', () => {
    const { container } = render(<LoginPage />);
    const centeredContainer = container.querySelector('.flex.items-center.justify-center');

    expect(centeredContainer).toBeInTheDocument();
  });

  describe('bypass de desenvolvedor', () => {
    const DEV_ENV = {
      NODE_ENV: 'development',
      NEXT_PUBLIC_DEV_USER: 'dev-user',
      NEXT_PUBLIC_DEV_PASSWORD: 'dev-pass',
    };

    it('entra como ADMIN com as credenciais do ambiente em desenvolvimento', () => {
      setEnv(DEV_ENV);
      render(<LoginPage />);

      submitLogin('dev-user', 'dev-pass');

      expect(mockPush).toHaveBeenCalledWith('/dashboard');
      expect(JSON.parse(localStorage.getItem('solarvision-user') || '{}')).toMatchObject({ role: 'ADMIN' });
    });

    it('NÃO entra com as credenciais de dev fora de desenvolvimento', () => {
      setEnv({ ...DEV_ENV, NODE_ENV: 'production' });
      render(<LoginPage />);

      submitLogin('dev-user', 'dev-pass');

      expect(mockPush).not.toHaveBeenCalled();
      expect(screen.getByText(/usuário não encontrado/i)).toBeInTheDocument();
    });

    it('NÃO aceita mais um par fixo no código (só o das variáveis de ambiente)', () => {
      setEnv(DEV_ENV);
      render(<LoginPage />);

      submitLogin('dev', 'senha-fixa-antiga');

      expect(mockPush).not.toHaveBeenCalled();
      expect(screen.getByText(/usuário não encontrado/i)).toBeInTheDocument();
    });

    it('NÃO libera admin@solarvision.com sem senha quando o usuário não está cadastrado', () => {
      setEnv(DEV_ENV);
      render(<LoginPage />);

      submitLogin('admin@solarvision.com', '');

      expect(mockPush).not.toHaveBeenCalled();
      expect(localStorage.getItem('solarvision-user')).toBeNull();
      expect(screen.getByText(/usuário não encontrado/i)).toBeInTheDocument();
    });
  });

  // Obs.: o login por usuário cadastrado ainda é um mock em localStorage (sem Firebase Auth).
  describe('usuário cadastrado (mock em localStorage)', () => {
    const clientUser = {
      id: 'usr-2', name: 'Cliente Teste', email: 'cliente@empresa.com', role: 'CLIENT',
      status: 'ACTIVE', companyName: 'Empresa', plantAccess: ['p1'], createdAt: '2026-01-01',
    };

    beforeEach(() => {
      localStorage.setItem('solar_users', JSON.stringify([clientUser]));
    });

    it('entra no modo cliente quando o papel é CLIENT', () => {
      render(<LoginPage />);

      submitLogin('Cliente@Empresa.com', 'senha123');

      expect(localStorage.getItem('solarvision-viewmode')).toBe('client');
      expect(mockPush).toHaveBeenCalledWith('/dashboard');
    });

    it('recusa senha vazia ou curta demais', () => {
      render(<LoginPage />);

      submitLogin('cliente@empresa.com', 'ab');

      expect(mockPush).not.toHaveBeenCalled();
      expect(screen.getByText(/senha inválida/i)).toBeInTheDocument();
    });
  });
});
