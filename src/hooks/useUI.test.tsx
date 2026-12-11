import React from 'react';
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { UIProvider, useUI } from './useUI';

const STORAGE_KEY = 'solarvision-viewmode';

// Componente de apoio que expõe o contexto na tela
function Probe() {
  const { viewMode, isMenuOpen, setViewMode, toggleViewMode, toggleMenu } = useUI();
  return (
    <div>
      <span data-testid="mode">{viewMode}</span>
      <span data-testid="menu">{isMenuOpen ? 'aberto' : 'fechado'}</span>
      <button onClick={() => setViewMode('client')}>definir cliente</button>
      <button onClick={toggleViewMode}>alternar modo</button>
      <button onClick={toggleMenu}>alternar menu</button>
    </div>
  );
}

const renderProbe = () => render(<UIProvider><Probe /></UIProvider>);

describe('UIProvider / useUI', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('usa o modo "operator" por padrão quando nada foi salvo', () => {
    renderProbe();

    expect(screen.getByTestId('mode')).toHaveTextContent('operator');
  });

  it('restaura o modo salvo no localStorage', () => {
    localStorage.setItem(STORAGE_KEY, 'client');

    renderProbe();

    expect(screen.getByTestId('mode')).toHaveTextContent('client');
  });

  it('ignora valor inválido salvo e cai no padrão', () => {
    localStorage.setItem(STORAGE_KEY, 'qualquer-coisa');

    renderProbe();

    expect(screen.getByTestId('mode')).toHaveTextContent('operator');
  });

  it('persiste e atualiza a tela ao definir o modo', () => {
    renderProbe();

    act(() => screen.getByText('definir cliente').click());

    expect(screen.getByTestId('mode')).toHaveTextContent('client');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('client');
  });

  it('alterna entre operator e client', () => {
    renderProbe();

    act(() => screen.getByText('alternar modo').click());
    expect(screen.getByTestId('mode')).toHaveTextContent('client');

    act(() => screen.getByText('alternar modo').click());
    expect(screen.getByTestId('mode')).toHaveTextContent('operator');
  });

  it('fecha o menu ao mudar de modo', () => {
    renderProbe();

    act(() => screen.getByText('alternar menu').click());
    expect(screen.getByTestId('menu')).toHaveTextContent('aberto');

    act(() => screen.getByText('alternar modo').click());
    expect(screen.getByTestId('menu')).toHaveTextContent('fechado');
  });

  it('lança erro ao usar useUI fora do UIProvider', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<Probe />)).toThrow('useUI must be used within a UIProvider');
  });
});
