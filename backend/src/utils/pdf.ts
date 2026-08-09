import PDFDocument from 'pdfkit';
import { qrBuffer } from './qr.js';

export interface TicketPdfData {
  ticket_no: string;
  qrPayload: string;
  event_title: string;
  date: string;
  time: string;
  visitor_name: string;
  booking_no: string;
  venue?: string | null;
}

export async function generateTicketPdf(data: TicketPdfData): Promise<Buffer> {
  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: [600, 340], margin: 24 });
      const chunks: Buffer[] = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.rect(0, 0, 600, 340).fill('#ffffff');
      doc.rect(0, 0, 600, 10).fill('#3CB371');
      doc.rect(0, 330, 600, 10).fill('#3CB371');

      doc.font('Helvetica-Bold').fontSize(18).fillColor('#1F2937').text('MUSEUM TICKET', 24, 34);
      doc.fontSize(10).fillColor('#6B7280').text(`Ticket No: ${data.ticket_no}`, 24, 58);

      doc.font('Helvetica-Bold').fontSize(14).fillColor('#111827').text(data.event_title, 24, 92);
      doc.font('Helvetica').fontSize(11).fillColor('#374151').text(`Date: ${data.date}   Time: ${data.time}`, 24, 116);
      if (data.venue) doc.fontSize(11).text(`Venue: ${data.venue}`, 24, 134);
      doc.fontSize(11).text(`Visitor: ${data.visitor_name}`, 24, 158);
      doc.fontSize(10).fillColor('#6B7280').text(`Booking: ${data.booking_no}`, 24, 182);

      const qr = await qrBuffer(data.qrPayload);
      doc.image(qr, 430, 80, { width: 140, height: 140 });

      doc.font('Helvetica').fontSize(9).fillColor('#9CA3AF').text('Present this QR code at the entrance for check-in.', 24, 300);

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
