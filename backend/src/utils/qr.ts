import QRCode from 'qrcode';

export async function qrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, { errorCorrectionLevel: 'M', width: 320, margin: 1 });
}

export async function qrBuffer(payload: string): Promise<Buffer> {
  return QRCode.toBuffer(payload, { errorCorrectionLevel: 'M', width: 320, margin: 1 });
}
