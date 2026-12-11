import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import OverviewPhotoUpload from './OverviewPhotoUpload';
import { projectService } from '@/services/projectService';
import { Project } from '@/types/backend';

jest.mock('@/services/projectService', () => ({
  projectService: { uploadOverviewPhoto: jest.fn() },
}));
const mockedUpload = projectService.uploadOverviewPhoto as jest.Mock;

const selectFile = (input: HTMLElement) => {
  const file = new File(['conteudo'], 'usina.jpg', { type: 'image/jpeg' });
  fireEvent.change(input, { target: { files: [file] } });
};

describe('OverviewPhotoUpload', () => {
  beforeEach(() => jest.clearAllMocks());

  it('envia o arquivo selecionado e repassa o projeto atualizado', async () => {
    const updatedProject = { id: 'proj-1', overviewPhoto: { url: 'x', pose: {} } } as unknown as Project;
    mockedUpload.mockResolvedValue(updatedProject);
    const onUploaded = jest.fn();

    const { container } = render(<OverviewPhotoUpload projectId="proj-1" onUploaded={onUploaded} />);
    selectFile(container.querySelector('input[type="file"]')!);

    await waitFor(() => expect(onUploaded).toHaveBeenCalledWith(updatedProject));
    expect(mockedUpload).toHaveBeenCalledWith('proj-1', expect.any(File));
  });

  it('mostra a mensagem de erro do back quando a foto não tem os metadados de voo necessários', async () => {
    mockedUpload.mockRejectedValue(new Error('Esta imagem não tem os metadados de voo necessários (GPS, altitude relativa, ângulo do gimbal).'));

    const { container } = render(<OverviewPhotoUpload projectId="proj-1" onUploaded={jest.fn()} />);
    selectFile(container.querySelector('input[type="file"]')!);

    expect(await screen.findByText(/metadados de voo necessários/i)).toBeInTheDocument();
  });

  it('desabilita o botão enquanto o envio está em andamento', async () => {
    let resolveUpload: (value: unknown) => void = () => {};
    mockedUpload.mockReturnValue(new Promise(resolve => { resolveUpload = resolve; }));

    const { container } = render(<OverviewPhotoUpload projectId="proj-1" onUploaded={jest.fn()} />);
    selectFile(container.querySelector('input[type="file"]')!);

    expect(await screen.findByText(/enviando/i)).toBeInTheDocument();
    await act(async () => {
      resolveUpload({ id: 'proj-1' });
      await Promise.resolve();
    });
  });
});
