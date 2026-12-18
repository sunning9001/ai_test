import qrcode = require('../vendor/qrcode');

export interface QrMatrix {
  count: number;
  cells: boolean[][];
}

export function qrMatrix(text: string): QrMatrix {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const count = qr.getModuleCount();
  const cells: boolean[][] = [];
  for (let r = 0; r < count; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < count; c++) row.push(qr.isDark(r, c));
    cells.push(row);
  }
  return { count, cells };
}
