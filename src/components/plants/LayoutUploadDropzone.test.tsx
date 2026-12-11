import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import LayoutUploadDropzone from './LayoutUploadDropzone';
import { projectService } from '@/services/projectService';

jest.mock('@/services/projectService', () => ({
  projectService: { extractLayout: jest.fn() },
}));
const mockedExtractLayout = projectService.extractLayout as jest.Mock;

const selectFile = (input: Element) => {
  const file = new File(['conteudo'], 'layout.pdf', { type: 'application/pdf' });
  fireEvent.change(input, { target: { files: [file] } });
};

describe('LayoutUploadDropzone', () => {
  beforeEach(() => jest.clearAllMocks());

  it('envia o PDF e repassa o resultado com o nome do arquivo', async () => {
    const result = { layoutFileCloudinaryUrl: 'https://cloudinary.com/layout.pdf', extracted: { name: 'UFV Teste' } };
    mockedExtractLayout.mockResolvedValue(result);
    const onExtracted = jest.fn();

    const { container } = render(<LayoutUploadDropzone projectId="proj-1" onExtracted={onExtracted} />);
    selectFile(container.querySelector('input[type="file"]')!);

    await waitFor(() => expect(onExtracted).toHaveBeenCalledWith(result, 'layout.pdf'));
    expect(mockedExtractLayout).toHaveBeenCalledWith('proj-1', expect.any(File));
  });

  it('mostra erro quando o envio falha', async () => {
    mockedExtractLayout.mockRejectedValue(new Error('Falha de rede'));

    const { container } = render(<LayoutUploadDropzone projectId="proj-1" onExtracted={jest.fn()} />);
    selectFile(container.querySelector('input[type="file"]')!);

    expect(await screen.findByText(/falha de rede/i)).toBeInTheDocument();
  });

  it('desabilita o botão e avisa quando ainda não há projectId', () => {
    render(<LayoutUploadDropzone projectId={null} onExtracted={jest.fn()} />);

    expect(screen.getByRole('button', { name: /enviar pdf de layout/i })).toBeDisabled();
    expect(screen.getByText(/salve o nome do projeto/i)).toBeInTheDocument();
  });

  it('não chama o serviço se o projectId for nulo', () => {
    const { container } = render(<LayoutUploadDropzone projectId={null} onExtracted={jest.fn()} />);
    const input = container.querySelector('input[type="file"]')!;

    // Mesmo se o input disparar onChange (ex: manipulação externa), o handler deve ignorar sem projectId.
    selectFile(input);
    expect(mockedExtractLayout).not.toHaveBeenCalled();
  });
});
