import { Component, input, output, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { PatientAdvance } from '../../../core/models/dental.types';
import { DentalDataService } from '../../../core/services/dental-data.service';
import { numberToFrenchWords } from '../../../core/utils/number-to-words';

@Component({
  selector: 'app-advance-receipt-modal',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in overflow-y-auto print:p-0 print:bg-white print:block">
      <div class="bg-white text-slate-900 rounded-2xl max-w-2xl w-full p-8 shadow-2xl relative my-8 font-sans print:shadow-none print:my-0 print:rounded-none">
        
        <!-- Action Bar (Hidden in Print) -->
        <div class="flex items-center justify-between pb-4 mb-6 border-b border-slate-200 print:hidden">
          <div class="flex items-center gap-2">
            <mat-icon class="text-emerald-600">receipt</mat-icon>
            <h3 class="text-base font-bold text-slate-800">
              Reçu d'Acompte N° {{ advance().receiptNumber }}
            </h3>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="printDoc()"
              class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md transition-all cursor-pointer">
              <mat-icon class="text-base">print</mat-icon>
              Imprimer Reçu
            </button>
            <button
              type="button"
              (click)="closeModal.emit()"
              class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer">
              <mat-icon class="text-base">close</mat-icon>
              Fermer
            </button>
          </div>
        </div>

        <!-- PRINTABLE RECEIPT -->
        <div id="receipt-print-area" class="border-2 border-slate-900 p-8 rounded-lg text-slate-900 leading-tight">
          
          <!-- Clinic Header -->
          <div class="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-6">
            <div>
              <h1 class="text-xl font-black tracking-tight text-slate-900">{{ settings().name }}</h1>
              <p class="text-xs font-bold text-emerald-700 mt-0.5">{{ settings().dentistName }} - {{ settings().specialty }}</p>
              <div class="text-[11px] font-mono text-slate-600 mt-2 space-y-0.5">
                <p>N° INPE : <span class="font-bold text-slate-900">{{ settings().inpeNumber }}</span></p>
                <p>ICE : {{ settings().iceNumber }} | IF : {{ settings().ifNumber }}</p>
                <p>{{ settings().address }}, {{ settings().city }}</p>
              </div>
            </div>

            <div class="text-right">
              <div class="inline-block bg-emerald-700 text-white px-3 py-1 text-xs font-bold rounded uppercase mb-2">
                REÇU D'ACOMPTE / AVANCE
              </div>
              <p class="text-xs font-bold font-mono text-slate-800">N° : {{ advance().receiptNumber }}</p>
              <p class="text-xs text-slate-600 mt-1">Date : {{ advance().date }}</p>
            </div>
          </div>

          <!-- Patient info & Payment details -->
          <div class="bg-slate-50 p-4 rounded border border-slate-200 text-xs mb-6 space-y-2">
            <div class="flex justify-between items-center">
              <div>
                <span class="text-slate-500 block text-[10px] uppercase font-bold">REÇU DE :</span>
                <span class="font-bold text-slate-900 text-sm">{{ advance().patientName }}</span>
              </div>
              <div class="text-right">
                <span class="text-slate-500 block text-[10px] uppercase font-bold">MODE DE RÈGLEMENT</span>
                <span class="font-bold text-slate-900 uppercase">{{ methodLabel() }}</span>
                @if (advance().referenceNumber) {
                  <span class="text-slate-500 text-[10px] block">Réf: {{ advance().referenceNumber }}</span>
                }
              </div>
            </div>
          </div>

          <!-- Amount box -->
          <div class="p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl mb-6 flex justify-between items-center">
            <div>
              <span class="text-xs text-emerald-800 font-semibold uppercase tracking-wider block">Montant Versé :</span>
              <span class="text-xs text-slate-600 italic mt-0.5">"{{ amountInWords() }} dirhams"</span>
            </div>
            <div class="text-2xl font-black font-mono text-emerald-800">
              {{ advance().amount | number:'1.2-2' }} DH
            </div>
          </div>

          <!-- Usage status -->
          <div class="text-xs space-y-1 mb-8 border border-slate-200 p-3 rounded-lg bg-slate-50">
            <div class="flex justify-between">
              <span class="text-slate-600">Montant total de l'acompte :</span>
              <span class="font-mono font-bold">{{ advance().amount | number:'1.2-2' }} DH</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-600">Montant déjà imputé sur factures :</span>
              <span class="font-mono text-amber-700 font-bold">- {{ advance().usedAmount | number:'1.2-2' }} DH</span>
            </div>
            <div class="flex justify-between pt-1 border-t border-slate-200 text-slate-900 font-bold">
              <span>Solde disponible restant :</span>
              <span class="font-mono text-emerald-700">{{ advance().remainingAmount | number:'1.2-2' }} DH</span>
            </div>
          </div>

          @if (advance().notes) {
            <div class="text-xs mb-6 text-slate-600">
              <span class="font-bold">Observations :</span> {{ advance().notes }}
            </div>
          }

          <!-- Stamp and Signature -->
          <div class="grid grid-cols-2 gap-8 border-t border-slate-300 pt-6 text-xs mt-6">
            <div>
              <p class="text-[10px] text-slate-500">
                Reçu délivré à titre d'acompte sur les soins dentaires prévus. Ce montant sera déduit lors de la facturation définitive.
              </p>
            </div>

            <div class="text-center">
              <p class="font-bold text-slate-900 mb-8">Cachet & Signature du Cabinet</p>
              <p class="text-[10px] font-mono text-slate-500">Reçu par : {{ advance().receivedBy }}</p>
            </div>
          </div>

        </div>

      </div>
    </div>
  `
})
export class AdvanceReceiptModalComponent {
  private service = inject(DentalDataService);

  advance = input.required<PatientAdvance>();
  closeModal = output<void>();

  settings = computed(() => this.service.clinicSettings());

  amountInWords = computed(() => {
    return numberToFrenchWords(this.advance().amount);
  });

  methodLabel = computed(() => {
    switch (this.advance().method) {
      case 'especes': return 'Espèces';
      case 'cheque': return 'Chèque';
      case 'carte_bancaire': return 'Carte Bancaire';
      case 'virement': return 'Virement Bancaire';
      default: return 'Autre';
    }
  });

  printDoc() {
    window.print();
  }
}
