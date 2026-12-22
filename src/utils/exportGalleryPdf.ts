import type { GalleryItem } from '../types/gallery';

/** Use the browser's PDF printer to preserve Unicode titles and image quality. */
export async function exportGalleryPdf(items: GalleryItem[]): Promise<void> {
  const preview = window.open('', '_blank');
  if (!preview) throw new Error('Allow pop-ups to open the PDF export.');
  const doc = preview.document;
  doc.title = 'Gallery - Images and Titles';
  const style = doc.createElement('style');
  style.textContent = `
    @page { size: A4; margin: 15mm; }
    * { box-sizing: border-box; }
    body { margin: 0; color: #172033; background: #eef0f5; font-family: Arial, "Nyala", sans-serif; }
    .toolbar { padding: 20px; text-align: center; background: white; }
    button { padding: 12px 22px; cursor: pointer; }
    article { width: 180mm; margin: 20px auto; padding: 10mm; background: white; break-after: page; }
    article:last-child { break-after: auto; }
    img { display: block; width: 100%; height: 205mm; object-fit: contain; }
    h1 { font-size: 20pt; text-align: center; overflow-wrap: anywhere; margin: 8mm 0 4mm; }
    .number { text-align: center; color: #667085; font-size: 10pt; }
    @media print {
      body { background: white; }
      .toolbar { display: none; }
      article { width: 100%; margin: 0; padding: 0; }
    }
  `;
  doc.head.append(style);
  const toolbar = doc.createElement('div');
  toolbar.className = 'toolbar';
  const status = doc.createElement('p');
  status.textContent = `Preparing all ${items.length} images…`;
  const printButton = doc.createElement('button');
  printButton.textContent = 'Save as PDF / Print';
  printButton.disabled = true;
  printButton.onclick = () => preview.print();
  toolbar.append(status, printButton);
  doc.body.append(toolbar);
  let failed = 0;
  const loading = items.map((item, index) => {
    const page = doc.createElement('article');
    const img = doc.createElement('img');
    img.alt = item.caption;
    const ready = new Promise<void>((resolve) => {
      const timeout = window.setTimeout(() => { failed++; resolve(); }, 30000);
      img.onload = () => { clearTimeout(timeout); resolve(); };
      img.onerror = () => { clearTimeout(timeout); failed++; resolve(); };
    });
    img.src = item.imageUrl;
    const title = doc.createElement('h1');
    title.textContent = item.caption || 'Untitled image';
    const number = doc.createElement('p');
    number.className = 'number';
    number.textContent = `${index + 1} / ${items.length}`;
    page.append(img, title, number);
    doc.body.append(page);
    return ready;
  });
  await Promise.all(loading);
  if (preview.closed) return;
  await doc.fonts.ready;
  if (failed) {
    status.textContent = `${failed} images could not load. Close this preview and retry before exporting.`;
    return;
  }
  status.textContent = `All ${items.length} images are ready. Choose “Save as PDF” in the print destination.`;
  printButton.disabled = false;
}
