const fs = require('fs');
let content = fs.readFileSync('src/app/shared/components/devis-invoice/invoice-modal.ts', 'utf8');

if (!content.includes('amountInWords')) {
  content = content.replace(
    '  settings = this.dentalService.clinicSettings;',
    '  settings = this.dentalService.clinicSettings;\n\n  amountInWords = computed(() => {\n    return numberToFrenchWords(this.invoice().total);\n  });\n'
  );

  content = content.replace(
    '<!-- Stamp and Signature -->',
    '<div class="mb-4 text-sm font-semibold text-slate-800">Arrêtée la présente facture à la somme de : <span class="uppercase">{{ amountInWords() }}</span></div>\n\n          <!-- Stamp and Signature -->'
  );

  fs.writeFileSync('src/app/shared/components/devis-invoice/invoice-modal.ts', content);
}
