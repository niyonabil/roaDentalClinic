const fs = require('fs');

let content = fs.readFileSync('src/app/core/services/dental-data.service.ts', 'utf8');

const badUpdateConsultation = `  updateConsultation(id: string, updates: Partial<Consultation>): void {
    const docRef = doc(this.firestore, 'consultations', id);
    updateDoc(docRef, updates);
    this.consultations.update(items => items.map(c => c.id === id ? { ...c, ...updates } : c));
  }`;

const goodUpdateConsultation = `  updateConsultation(id: string, updates: Partial<Consultation>): void {
    const existing = this.consultations().find(c => c.id === id);
    if (!existing) return;
    const updated = { ...existing, ...updates };
    this.consultations.update(items => items.map(c => c.id === id ? updated : c));
    this.saveDoc('consultations', id, updated);
  }`;

content = content.replace(badUpdateConsultation, goodUpdateConsultation);

fs.writeFileSync('src/app/core/services/dental-data.service.ts', content);
