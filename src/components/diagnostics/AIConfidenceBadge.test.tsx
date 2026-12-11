import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import AIConfidenceBadge from './AIConfidenceBadge';

describe('AIConfidenceBadge (Regra 12)', () => {
  it('mostra o percentual de confiança para anomalias Pendente', () => {
    render(<AIConfidenceBadge status="Pendente" confidence={0.077} />);
    expect(screen.getByText(/sugestão da ia/i)).toBeInTheDocument();
    expect(screen.getByText(/8%/)).toBeInTheDocument();
  });

  it('não renderiza nada para anomalias já validadas', () => {
    const { container } = render(<AIConfidenceBadge status="Resolvido" confidence={0.9} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('não renderiza nada quando não há confidence (dado legado)', () => {
    const { container } = render(<AIConfidenceBadge status="Pendente" confidence={undefined} />);
    expect(container).toBeEmptyDOMElement();
  });
});
