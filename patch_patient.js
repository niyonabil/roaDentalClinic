const fs = require('fs');
let content = fs.readFileSync('src/app/features/patients/patient-detail.ts', 'utf8');

// 1. Imports
const imports = `
import { InvoiceCreatorComponent } from '../invoicing/invoice-creator';
import { NoteHonoraireCreatorComponent } from '../invoicing/note-honoraire-creator';
import { PatientSituationPrintComponent } from '../../shared/components/devis-invoice/patient-situation-print';
import { NoteHonorairePrintComponent } from '../../shared/components/devis-invoice/note-honoraire-print';
import { NoteHonoraire } from '../../core/models/dental.types';
`;

content = content.replace('import { InvoiceModalComponent } from \'../../shared/components/devis-invoice/invoice-modal\';', 
  'import { InvoiceModalComponent } from \'../../shared/components/devis-invoice/invoice-modal\';\n' + imports);

// 2. Component imports array
content = content.replace('InvoiceModalComponent', 'InvoiceModalComponent, InvoiceCreatorComponent, NoteHonoraireCreatorComponent, PatientSituationPrintComponent, NoteHonorairePrintComponent');

// 3. State signals
const newSignals = `
  showNewInvoiceModal = signal<boolean>(false);
  showNewNoteModal = signal<boolean>(false);
  showPatientSituation = signal<boolean>(false);
  selectedNote = signal<NoteHonoraire | null>(null);

  patientNotesHonoraire = computed(() => {
    return this.service.notesHonoraire().filter(n => n.patientId === this.patientId());
  });
`;

content = content.replace('selectedInvoice = signal<Invoice | null>(null);', 'selectedInvoice = signal<Invoice | null>(null);\n' + newSignals);

// 4. Modals HTML
const modalsHtml = `
@if (showNewInvoiceModal()) {
  <app-invoice-creator
    [patientId]="patientId()"
    [patientName]="activePatient()?.firstName + ' ' + activePatient()?.lastName"
    [patientCin]="activePatient()?.identification?.cin"
    (closeModal)="showNewInvoiceModal.set(false)"
    (invoiceCreated)="showNewInvoiceModal.set(false); selectedInvoice.set($event)"
  ></app-invoice-creator>
}

@if (showNewNoteModal()) {
  <app-note-honoraire-creator
    [patientId]="patientId()"
    [patientName]="activePatient()?.firstName + ' ' + activePatient()?.lastName"
    (closeModal)="showNewNoteModal.set(false)"
    (noteCreated)="showNewNoteModal.set(false); selectedNote.set($event)"
  ></app-note-honoraire-creator>
}

@if (showPatientSituation()) {
  <app-patient-situation-print
    [patient]="activePatient()!"
    [invoices]="patientInvoices()"
    (close)="showPatientSituation.set(false)"
  ></app-patient-situation-print>
}

@if (selectedNote()) {
  <app-note-honoraire-print
    [note]="selectedNote()!"
    (close)="selectedNote.set(null)"
  ></app-note-honoraire-print>
}
`;

content = content.replace('<!-- INVOICE MODAL (Viewer) -->', modalsHtml + '\n<!-- INVOICE MODAL (Viewer) -->');

// 5. Update HTML buttons
content = content.replace('(click)="createNewInvoice()"', '(click)="showNewInvoiceModal.set(true)"');

const noteHonoraireSection = `
            <div class="mt-8 flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 class="text-sm font-bold text-slate-900">Notes d'Honoraires</h3>
                <p class="text-xs text-slate-500">Génération de notes pour les patients</p>
              </div>
              <button
                type="button"
                (click)="showNewNoteModal.set(true)"
                class="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all cursor-pointer">
                <mat-icon class="text-sm">add</mat-icon>
                + Nouvelle Note
              </button>
            </div>
            <div class="overflow-x-auto mt-4">
              <table class="w-full text-left text-xs text-slate-700">
                <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] border-b border-slate-200">
                  <tr>
                    <th class="p-3">Numéro</th>
                    <th class="p-3">Date</th>
                    <th class="p-3 text-right">Montant Total</th>
                    <th class="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (note of patientNotesHonoraire(); track note.id) {
                    <tr class="hover:bg-slate-50 transition-colors">
                      <td class="p-3 font-semibold text-slate-900">{{ note.noteNumber }}</td>
                      <td class="p-3">{{ note.date }}</td>
                      <td class="p-3 text-right font-mono font-bold">{{ note.total }} DH</td>
                      <td class="p-3 text-center">
                        <button type="button" (click)="selectedNote.set(note)" class="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg">
                          <mat-icon class="text-sm">print</mat-icon>
                        </button>
                      </td>
                    </tr>
                  }
                  @if (patientNotesHonoraire().length === 0) {
                    <tr><td colspan="4" class="p-6 text-center text-slate-400 italic">Aucune note d'honoraire</td></tr>
                  }
                </tbody>
              </table>
            </div>
`;

content = content.replace('<!-- Payment Modal -->', noteHonoraireSection + '\n<!-- Payment Modal -->');

const printSituationBtn = `
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  (click)="showPatientSituation.set(true)"
                  class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer">
                  <mat-icon class="text-sm">print</mat-icon>
                  Situation Solde
                </button>
                <button
                  type="button"
                  (click)="showNewInvoiceModal.set(true)"
                  class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-600/20 transition-all cursor-pointer">
                  <mat-icon class="text-sm">add</mat-icon>
                  + Nouvelle Facture
                </button>
              </div>
`;

// we need to replace the single invoice button with the flex container.
const oldButton = `<button
                type="button"
                (click)="showNewInvoiceModal.set(true)"
                class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-600/20 transition-all cursor-pointer">
                <mat-icon class="text-sm">add</mat-icon>
                + Nouvelle Facture
              </button>`;
content = content.replace(oldButton, printSituationBtn);

// 6. Fix "createNewInvoice()" removal
content = content.replace(/createNewInvoice\(\) \{[\s\S]*?\}\n/g, '');

// 7. Update addConsultation to NOT create invoice
content = content.replace(/this\.service\.createInvoice\(\{[\s\S]*?\}\);\n/g, '');

fs.writeFileSync('src/app/features/patients/patient-detail.ts', content);
