const fs = require('fs');

let content = fs.readFileSync('src/app/features/patients/patient-detail.ts', 'utf8');

content = content.replace(
  "price: 200\n      });",
  "price: 200,\n        status: 'non_facture' as const\n      });"
);

fs.writeFileSync('src/app/features/patients/patient-detail.ts', content);
