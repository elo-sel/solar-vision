import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import OverviewPhotoPriorityCard from './OverviewPhotoPriorityCard';
import { projectService } from '@/services/projectService';

jest.mock('@/services/projectService', () => ({
  projectService: { getRawProject: jest.fn(), uploadOverviewPhoto: jest.fn() },
}));
const mockedGetRawProject = projectService.getRawProject as jest.Mock;

describe('OverviewPhotoPriorityCard', () => {
  it('mostra o prompt de envio quando o projeto ainda não tem foto de referência', async () => {
    mockedGetRawProject.mockResolvedValue({ id: 'proj-1' });
    render(<OverviewPhotoPriorityCard projectId="proj-1" />);

    expect(await screen.findByText(/prioridade: foto de referência/i)).toBeInTheDocument();
  });

  it('mostra a confirmação quando o projeto já tem foto de referência', async () => {
    mockedGetRawProject.mockResolvedValue({ id: 'proj-1', overviewPhoto: { url: 'x', pose: {} } });
    render(<OverviewPhotoPriorityCard projectId="proj-1" />);

    expect(await screen.findByText(/já tem uma foto de referência cadastrada/i)).toBeInTheDocument();
  });

  it('não renderiza nada enquanto o projeto está carregando', () => {
    mockedGetRawProject.mockReturnValue(new Promise(() => {})); // nunca resolve
    const { container } = render(<OverviewPhotoPriorityCard projectId="proj-1" />);

    expect(container).toBeEmptyDOMElement();
  });
});
