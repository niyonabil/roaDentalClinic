const fs = require('fs');

// 1. Fix DentalAct in creators
['src/app/features/invoicing/invoice-creator.ts', 'src/app/features/invoicing/note-honoraire-creator.ts'].forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/act\.basePrice/g, 'act.clinicPrice');
  fs.writeFileSync(file, content);
});

// 2. Fix status string literal in patient-detail.ts
let pDetail = fs.readFileSync('src/app/features/patients/patient-detail.ts', 'utf8');
pDetail = pDetail.replace(
  "status: 'non_facture'",
  "status: 'non_facture' as const"
);
fs.writeFileSync('src/app/features/patients/patient-detail.ts', pDetail);

// 3. Fix duplicate amountInWords in invoice-modal.ts
let invModal = fs.readFileSync('src/app/shared/components/devis-invoice/invoice-modal.ts', 'utf8');
const regex = /amountInWords = computed\(\(\) => numberToFrenchWords\(this\.invoice\(\)\.total\)\);/g;
const matches = [...invModal.matchAll(regex)];
if (matches.length > 1) {
  invModal = invModal.substring(0, matches[1].index) + invModal.substring(matches[1].index + matches[1][0].length);
}
fs.writeFileSync('src/app/shared/components/devis-invoice/invoice-modal.ts', invModal);

