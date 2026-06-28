const EXTENSION_MIME_MAP: Record<string, string[]> = {
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
  png: ['image/png'],
  gif: ['image/gif'],
  webp: ['image/webp'],
  svg: ['image/svg+xml'],
  pdf: ['application/pdf'],
  doc: ['application/msword'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  mp4: ['video/mp4'],
  mp3: ['audio/mpeg'],
};

export function buildDropzoneAccept(extensions: string[]): Record<string, string[]> | undefined {
  if (extensions.length === 0) {
    return undefined;
  }

  const accept: Record<string, string[]> = {};

  extensions.forEach((extension) => {
    const normalized = extension.toLowerCase().replace(/^\./, '');
    const mimeTypes = EXTENSION_MIME_MAP[normalized] ?? ['application/octet-stream'];

    mimeTypes.forEach((mimeType) => {
      if (!accept[mimeType]) {
        accept[mimeType] = [];
      }

      const dotted = `.${normalized}`;
      if (!accept[mimeType].includes(dotted)) {
        accept[mimeType].push(dotted);
      }
    });
  });

  return accept;
}
