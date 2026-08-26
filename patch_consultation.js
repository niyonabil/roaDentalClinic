const fs = require('fs');
let content = fs.readFileSync('src/app/features/patients/patient-detail.ts', 'utf8');

content = content.replace(
  'price: this.getActDisplayPrice(a)',
  "price: this.getActDisplayPrice(a),\n      status: 'non_facture'"
);

fs.writeFileSync('src/app/features/patients/patient-detail.ts', content);
