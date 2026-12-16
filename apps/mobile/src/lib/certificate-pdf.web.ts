/** PWA: abre a impressão do navegador só com o certificado ("Salvar como PDF"). */
export async function saveCertificatePdf(html: string) {
  const f = document.createElement('iframe');
  f.setAttribute('sandbox', 'allow-same-origin allow-modals'); // sem scripts
  Object.assign(f.style, { position: 'fixed', width: '1123px', height: '794px', left: '-9999px', top: '0', border: '0' });
  f.srcdoc = html;
  document.body.appendChild(f);
  await new Promise((r) => { f.onload = r; });
  const w = f.contentWindow;
  if (!w) { f.remove(); return; }
  w.onafterprint = () => f.remove();
  w.focus();
  w.print();
}
