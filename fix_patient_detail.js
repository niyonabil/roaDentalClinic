const fs = require('fs');

let content = fs.readFileSync('src/app/features/patients/patient-detail.ts', 'utf8');

// The problematic block that was left over
const badBlock = `        ],
      subtotal: 300,
      discountTotal: 0,
      taxAmount: 0,
      total: 300,
      status: 'validee'
    });
  }`;

content = content.replace(badBlock, '');

// The bottom of the file has return outside functions? Let's search for "return;"
fs.writeFileSync('src/app/features/patients/patient-detail.ts', content);
