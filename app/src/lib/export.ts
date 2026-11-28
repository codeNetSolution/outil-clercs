
/** Exporte un texte brut en document Word (.docx), en conservant les sauts de ligne. */
export async function exporterDocx(titre: string, texte: string) {
  const [{ Document, Packer, Paragraph, TextRun, AlignmentType }, { saveAs }] = await Promise.all([
    import('docx'),
    import('file-saver'),
  ]);
  const paragraphes = texte.split('\n').map((ligne) => {
    const estTitre = ligne.trim().length > 3 && ligne.trim() === ligne.trim().toUpperCase() && /[A-Z]/.test(ligne);
    return new Paragraph({
      alignment: estTitre ? AlignmentType.CENTER : AlignmentType.JUSTIFIED,
      spacing: { after: 120 },
      children: [new TextRun({ text: ligne, bold: estTitre, font: 'Times New Roman', size: 24 })],
    });
  });
  const doc = new Document({
    creator: 'Assistant Notariat',
    title: titre,
    sections: [{ properties: { page: { margin: { top: 1418, bottom: 1418, left: 1701, right: 1418 } } }, children: paragraphes }],
  });
  const blob = await Packer.toBlob(doc);
  saveAs(blob, `${titre.replace(/[^\w\- ]+/g, '').trim() || 'document'}.docx`);
}

/** Ouvre une fenêtre d'impression (permet aussi « Enregistrer en PDF »). */
export function imprimer(titre: string, texte: string) {
  const w = window.open('', '_blank');
  if (!w) return alert("La fenêtre d'impression a été bloquée par le navigateur.");
  const echap = texte.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${titre}</title>
<style>body{font:12pt/1.5 'Times New Roman',serif;margin:2.5cm 2.5cm 2.5cm 3cm;white-space:pre-wrap;text-align:justify}</style>
</head><body>${echap}</body></html>`);
  w.document.close();
  w.focus();
  w.print();
}
