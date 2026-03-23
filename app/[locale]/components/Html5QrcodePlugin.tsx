import { Html5QrcodeScanner } from 'html5-qrcode';
import { useEffect } from 'react';

interface Props {
  fps?: number;
  qrbox?: number;
  disableFlip?: boolean;
  qrCodeSuccessCallback: (decodedText: string) => void;
  qrCodeErrorCallback: (error: string) => void;
}

export default function Html5QrcodePlugin({
  fps = 10,
  qrbox = 250,
  disableFlip = false,
  qrCodeSuccessCallback,
  qrCodeErrorCallback,
}: Props) {
  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      {
        fps,
        qrbox,
        disableFlip,
        aspectRatio: 1,
      },
      false
    );

    scanner.render(qrCodeSuccessCallback, qrCodeErrorCallback);

    return () => {
      scanner.clear();
    };
  }, [fps, qrbox, disableFlip, qrCodeSuccessCallback, qrCodeErrorCallback]);

  return <div id="qr-reader" style={{ width: '100%' }} />;
}