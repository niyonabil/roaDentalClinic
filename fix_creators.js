const fs = require('fs');

['src/app/features/invoicing/invoice-creator.ts', 'src/app/features/invoicing/note-honoraire-creator.ts'].forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/tarification\?\.prixCabinet/g, 'basePrice');
  fs.writeFileSync(file, content);
});

let serviceContent = fs.readFileSync('src/app/core/services/dental-data.service.ts', 'utf8');
if (!serviceContent.includes('updateConsultation')) {
  serviceContent = serviceContent.replace('addConsultation(consult: Consultation): Consultation {', 
`  updateConsultation(id: string, updates: Partial<Consultation>): void {
    const docRef = doc(this.firestore, 'consultations', id);
    updateDoc(docRef, updates);
    this.consultations.update(items => items.map(c => c.id === id ? { ...c, ...updates } : c));
  }

  addConsultation(consult: Consultation): Consultation {`);
  fs.writeFileSync('src/app/core/services/dental-data.service.ts', serviceContent);
}

