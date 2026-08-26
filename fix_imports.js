const fs = require('fs');
let content = fs.readFileSync('src/app/features/patients/patient-detail.ts', 'utf8');

content = content.replace(
  "import { InvoiceModalComponent, InvoiceCreatorComponent, NoteHonoraireCreatorComponent, PatientSituationPrintComponent, NoteHonorairePrintComponent } from '../../shared/components/devis-invoice/invoice-modal';",
  "import { InvoiceModalComponent } from '../../shared/components/devis-invoice/invoice-modal';"
);

fs.writeFileSync('src/app/features/patients/patient-detail.ts', content);
