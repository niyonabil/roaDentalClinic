import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { Patient, Invoice } from '../../../core/models/dental.types';

@Component({
  selector: 'app-patient-situation-print',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in overflow-y-auto print:p-0 print:bg-white print:block">
      <div class="bg-white text-slate-900 rounded-2xl max-w-4xl w-full p-8 shadow-2xl relative my-8 font-sans print:shadow-none print:my-0 print:rounded-none">
        
        <!-- Action Bar (Hidden in Print) -->
        <div class="flex items-center justify-between pb-4 mb-6 border-b border-slate-200 print:hidden">
          <div class="flex items-center gap-2">
            <mat-icon class="text-blue-600">account_balance_wallet</mat-icon>
            <h3 class="text-lg font-bold text-slate-800">
              Situation du Patient / Relevé de Compte
            </h3>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="printDoc()"
              class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md transition-all">
              <mat-icon class="text-base">print</mat-icon>
              Imprimer
            </button>
            <button
              type="button"
              (click)="closeModal.emit()"
              class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all">
              <mat-icon class="text-base">close</mat-icon>
              Fermer
            </button>
          </div>
        </div>

        <!-- Print Content -->
        <div class="print:block" id="situation-print-area">
          <div class="flex justify-between items-start mb-12">
            <div>
              <div class="flex items-center gap-2 mb-4">
                <div class="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xl shadow-lg shadow-blue-600/30">
                  <mat-icon>spa</mat-icon>
                </div>
                <div>
                  <h1 class="text-xl font-black tracking-tight text-slate-900">Cabinet Dentaire</h1>
                  <p class="text-xs font-semibold text-blue-600 tracking-wider uppercase">ROA Dental</p>
                </div>
              </div>
              <div class="text-sm text-slate-600 space-y-1">
                <p class="font-semibold text-slate-800">Dr. Amine Berrada</p>
                <p>123 Avenue Hassan II</p>
                <p>Casablanca, Maroc</p>
                <p>Tél : +212 5 22 00 00 00</p>
              </div>
            </div>
            
            <div class="text-right">
              <h2 class="text-3xl font-black text-slate-200 uppercase tracking-widest mb-4">RELEVÉ DE COMPTE</h2>
              <div class="inline-block text-left bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div class="flex justify-between gap-8">
                  <span class="text-xs text-slate-500">Date d'édition :</span>
                  <span class="text-sm font-bold text-slate-900">{{ today }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="mb-10 bg-blue-50/50 p-6 rounded-2xl border border-blue-100">
            <h3 class="text-xs font-bold text-blue-600 uppercase tracking-wider mb-4">Informations Patient</h3>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <p class="text-xs text-slate-500">Nom & Prénom</p>
                <p class="text-base font-bold text-slate-900">{{ patient().firstName }} {{ patient().lastName }}</p>
              </div>
              <div>
                <p class="text-xs text-slate-500">ID Patient</p>
                <p class="text-base font-medium text-slate-900">{{ patient().patientNumber }}</p>
              </div>
            </div>
          </div>

          <h3 class="text-sm font-bold text-slate-800 mb-4 border-b border-slate-200 pb-2">Historique des Opérations (Factures et Versements)</h3>
          
          <table class="w-full text-left mb-8 border-collapse">
            <thead>
              <tr class="border-b-2 border-slate-900 text-slate-900 text-xs uppercase tracking-wider font-bold">
                <th class="py-3 px-2">Date</th>
                <th class="py-3 px-2">Libellé / Réf</th>
                <th class="py-3 px-2 text-right">Débit (DH)</th>
                <th class="py-3 px-2 text-right">Crédit (DH)</th>
                <th class="py-3 px-2 text-right">Solde Cumulé (DH)</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-sm text-slate-700">
              @for (op of operations(); track op.id) {
                <tr class="group hover:bg-slate-50 transition-colors">
                  <td class="py-3 px-2 font-mono text-xs">{{ op.date }}</td>
                  <td class="py-3 px-2">
                    <p class="font-semibold text-slate-900">{{ op.type === 'invoice' ? 'Facture' : 'Versement (Avance/Paiement)' }}</p>
                    <p class="text-xs text-slate-500">{{ op.reference }}</p>
                  </td>
                  <td class="py-3 px-2 text-right text-red-600 font-medium">
                    {{ op.type === 'invoice' ? (op.amount | number:'1.2-2') : '-' }}
                  </td>
                  <td class="py-3 px-2 text-right text-emerald-600 font-medium">
                    {{ op.type === 'payment' ? (op.amount | number:'1.2-2') : '-' }}
                  </td>
                  <td class="py-3 px-2 text-right font-bold text-slate-900">{{ op.runningBalance | number:'1.2-2' }}</td>
                </tr>
              }
              @if (operations().length === 0) {
                <tr>
                  <td colspan="5" class="py-4 text-center text-slate-400 italic">Aucune opération trouvée</td>
                </tr>
              }
            </tbody>
          </table>

          <div class="flex justify-end mb-12">
            <div class="w-72 bg-slate-50 rounded-2xl p-6 border border-slate-100">
              <div class="flex justify-between items-center text-sm mb-2">
                <span class="text-slate-500">Total Facturé</span>
                <span class="font-medium text-slate-900">{{ totalBilled() | number:'1.2-2' }} DH</span>
              </div>
              <div class="flex justify-between items-center text-sm mb-4">
                <span class="text-slate-500">Total Versé</span>
                <span class="font-medium text-emerald-600">- {{ totalPaid() | number:'1.2-2' }} DH</span>
              </div>
              <div class="flex justify-between items-center text-lg font-black text-slate-900 pt-4 border-t border-slate-200">
                <span>Reste à Payer</span>
                <span [class.text-red-600]="remainingBalance() > 0">{{ remainingBalance() | number:'1.2-2' }} DH</span>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-8 mb-8 pt-8 border-t border-slate-200">
            <div>
              <p class="text-[10px] text-slate-500">
                Document généré le {{ today }}.<br>
                En cas de désaccord, merci de contacter le secrétariat.
              </p>
            </div>
            <div class="text-right">
              <p class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Cachet et signature</p>
              <div class="h-24 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 inline-block w-48"></div>
            </div>
          </div>
        </div>

      </div>
    </div>
  `
})
export class PatientSituationPrintComponent {
  patient = input.required<Patient>();
  invoices = input.required<Invoice[]>();
  closeModal = output<void>();

  today = new Date().toLocaleDateString('fr-FR');

  operations = computed(() => {
    let ops: { id: string; date: string; type: string; reference: string; amount: number; runningBalance?: number }[] = [];
    
    this.invoices().forEach(inv => {
      ops.push({
        id: inv.id,
        date: inv.date,
        type: 'invoice',
        reference: inv.invoiceNumber,
        amount: inv.total
      });
      
      inv.payments.forEach(pay => {
        ops.push({
          id: pay.id,
          date: pay.date,
          type: 'payment',
          reference: `${pay.receiptNumber} (${pay.method})`,
          amount: pay.amount
        });
      });
    });

    ops.sort((a, b) => a.date.localeCompare(b.date));
    
    let runningBalance = 0;
    ops = ops.map(op => {
      if (op.type === 'invoice') runningBalance += op.amount;
      if (op.type === 'payment') runningBalance -= op.amount;
      return { ...op, runningBalance };
    });

    return ops;
  });

  totalBilled = computed(() => {
    return this.invoices().reduce((sum, inv) => sum + inv.total, 0);
  });

  totalPaid = computed(() => {
    return this.invoices().reduce((sum, inv) => sum + inv.paidAmount, 0);
  });

  remainingBalance = computed(() => {
    return this.totalBilled() - this.totalPaid();
  });

  printDoc() {
    window.print();
  }
}
