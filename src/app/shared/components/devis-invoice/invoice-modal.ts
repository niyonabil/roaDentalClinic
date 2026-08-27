import { Component, input, output, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { Invoice, Patient } from '../../../core/models/dental.types';
import { DentalDataService } from '../../../core/services/dental-data.service';
import { numberToFrenchWords } from '../../../core/utils/number-to-words';

@Component({
  selector: 'app-invoice-modal',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div
      (click)="closeModal.emit()"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in overflow-y-auto print:p-0 print:bg-white print:block">
      <div
        (click)="$event.stopPropagation()"
        class="bg-white text-slate-900 rounded-2xl max-w-3xl w-full p-8 shadow-2xl relative my-8 font-sans print:shadow-none print:my-0 print:rounded-none">
        
        <!-- Action Bar (Hidden in Print) -->
        <div class="flex items-center justify-between pb-4 mb-6 border-b border-slate-200 print:hidden">
          <div class="flex items-center gap-2">
            <mat-icon class="text-blue-600">receipt_long</mat-icon>
            <h3 class="text-base font-bold text-slate-800">
              Facture Clinique N° {{ invoice().invoiceNumber }}
            </h3>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="printDoc()"
              class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md transition-all cursor-pointer">
              <mat-icon class="text-base">print</mat-icon>
              Imprimer Facture
            </button>
            <button
              type="button"
              (click)="closeModal.emit()"
              class="p-2 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer">
              <mat-icon>close</mat-icon>
            </button>
          </div>
        </div>

        <!-- PRINTABLE INVOICE -->
        <div id="invoice-print-area" class="border-2 border-slate-900 p-8 rounded-lg text-slate-900 leading-tight">
          
          <!-- Clinic Header -->
          <div class="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-6">
            <div>
              <h1 class="text-2xl font-black tracking-tight text-slate-900">{{ settings().name }}</h1>
              <p class="text-xs font-bold text-blue-700 mt-0.5">{{ settings().dentistName }} - {{ settings().specialty }}</p>
              <div class="text-[11px] font-mono text-slate-600 mt-2 space-y-0.5">
                <p>N° INPE : <span class="font-bold text-slate-900">{{ settings().inpeNumber }}</span></p>
                <p>ICE : {{ settings().iceNumber }} | IF : {{ settings().ifNumber }} | RC : {{ settings().rcNumber }}</p>
                <p>{{ settings().address }}, {{ settings().city }}</p>
              </div>
            </div>

            <div class="text-right">
              <div class="inline-block bg-blue-900 text-white px-3 py-1 text-xs font-bold rounded uppercase mb-2">
                FACTURE CLINIQUE
              </div>
              <p class="text-xs font-bold font-mono text-slate-800">N° : {{ invoice().invoiceNumber }}</p>
              <p class="text-xs text-slate-600 mt-1">Date : {{ invoice().date }}</p>
            </div>
          </div>

          <!-- Patient info banner -->
          <div class="bg-slate-50 p-4 rounded border border-slate-300 text-xs mb-6 flex justify-between items-center">
            <div>
              <span class="text-slate-500 block text-[10px] uppercase font-bold">CLIENT / PATIENT</span>
              <span class="font-bold text-slate-900 text-sm">{{ invoice().patientName }}</span>
              <span class="text-slate-600 block mt-0.5">CIN: {{ invoice().patientCin || 'N/A' }}</span>
            </div>
            <div class="text-right">
              <span class="text-slate-500 block text-[10px] uppercase font-bold">STATUT DU RÈGLEMENT</span>
              <span
                class="inline-block px-2.5 py-0.5 rounded text-[11px] font-bold mt-0.5 uppercase"
                [class.bg-emerald-100]="invoice().status === 'payee'"
                [class.text-emerald-800]="invoice().status === 'payee'"
                [class.bg-amber-100]="invoice().status === 'partiellement_payee'"
                [class.text-amber-800]="invoice().status === 'partiellement_payee'"
                [class.bg-slate-100]="invoice().status === 'validee'"
                [class.text-slate-800]="invoice().status === 'validee'"
                [class.bg-rose-100]="invoice().status === 'annulee'"
                [class.text-rose-800]="invoice().status === 'annulee'">
                {{ invoice().status === 'payee' ? 'PAYÉE EN TOTALITÉ' : (invoice().status === 'partiellement_payee' ? 'ACOMPTE / PARTIEL' : (invoice().status === 'annulee' ? 'ANNULÉE' : 'EN ATTENTE DE RÈGLEMENT')) }}
              </span>
            </div>
          </div>

          <!-- Itemized Lines Table -->
          <table class="w-full text-xs border-collapse border border-slate-300 mb-6">
            <thead>
              <tr class="bg-slate-100 text-slate-800 font-bold uppercase text-[11px]">
                <th class="border border-slate-300 p-2 text-left">Désignation des soins / Actes</th>
                <th class="border border-slate-300 p-2 text-center">Dent N°</th>
                <th class="border border-slate-300 p-2 text-center">Qté</th>
                <th class="border border-slate-300 p-2 text-right">Prix Unitaire</th>
                <th class="border border-slate-300 p-2 text-right">Total (DH)</th>
              </tr>
            </thead>
            <tbody>
              @for (line of invoice().lines; track line.id) {
                <tr>
                  <td class="border border-slate-300 p-2 font-medium">{{ line.description }}</td>
                  <td class="border border-slate-300 p-2 text-center font-bold">{{ line.toothNumber || '-' }}</td>
                  <td class="border border-slate-300 p-2 text-center">{{ line.quantity }}</td>
                  <td class="border border-slate-300 p-2 text-right font-mono">{{ line.unitPrice | number:'1.2-2' }} DH</td>
                  <td class="border border-slate-300 p-2 text-right font-mono font-bold">{{ line.total | number:'1.2-2' }} DH</td>
                </tr>
              }
            </tbody>
          </table>

          <!-- Totals & Payment Summary -->
          <div class="flex justify-between items-start mb-8 text-xs">
            <div class="w-1/2 bg-slate-50 p-3 rounded border border-slate-200">
              <h4 class="font-bold text-slate-800 mb-1 border-b border-slate-200 pb-0.5">Détail des règlements & acomptes :</h4>
              
              <!-- Advance deductions -->
              @if (invoice().advanceDeductions && invoice().advanceDeductions!.length > 0) {
                @for (adv of invoice().advanceDeductions; track adv.advanceId) {
                  <p class="text-[11px] text-purple-800 flex justify-between py-0.5">
                    <span>Acompte déduit (Reçu {{ adv.receiptNumber }})</span>
                    <span class="font-mono font-bold">- {{ adv.amount | number:'1.2-2' }} DH</span>
                  </p>
                }
              }

              <!-- Direct payments -->
              @if (invoice().payments.length) {
                @for (pay of invoice().payments; track pay.id) {
                  <p class="text-[11px] text-slate-700 flex justify-between py-0.5">
                    <span>{{ pay.date }} - {{ pay.method | uppercase }} ({{ pay.receiptNumber }})</span>
                    <span class="font-mono font-bold text-emerald-700">+ {{ pay.amount | number:'1.2-2' }} DH</span>
                  </p>
                }
              }

              @if ((!invoice().payments || invoice().payments.length === 0) && (!invoice().advanceDeductions || invoice().advanceDeductions!.length === 0)) {
                <p class="text-[11px] text-slate-500 italic">Aucun règlement enregistré à ce jour.</p>
              }
            </div>

            <div class="w-1/3 space-y-1 text-right">
              <div class="flex justify-between py-1 border-b border-slate-200 font-semibold">
                <span class="text-slate-600">Total TTC :</span>
                <span class="font-mono text-slate-900 font-bold">{{ invoice().total | number:'1.2-2' }} DH</span>
              </div>
              <div class="flex justify-between py-1 border-b border-slate-200 text-emerald-700 font-semibold">
                <span>Total Réglé :</span>
                <span class="font-mono font-bold">- {{ invoice().paidAmount | number:'1.2-2' }} DH</span>
              </div>
              <div class="flex justify-between py-1.5 bg-slate-900 text-white px-2 rounded font-bold text-sm">
                <span>Solde Dû :</span>
                <span class="font-mono">{{ invoice().remainingAmount | number:'1.2-2' }} DH</span>
              </div>
            </div>
          </div>

          <div class="mb-6 text-xs text-slate-700">
            <span class="font-semibold">Arrêtée la présente facture à la somme de :</span>
            <p class="font-bold text-slate-900 uppercase mt-0.5">"{{ amountInWords() }} dirhams"</p>
          </div>

          <!-- Stamp and Signature -->
          <div class="grid grid-cols-2 gap-8 border-t border-slate-300 pt-6 text-xs">
            <div>
              <p class="font-bold text-slate-800">Mentions Légales :</p>
              <p class="text-[10px] text-slate-500 mt-1">
                Facture émise conformément aux dispositions fiscales en vigueur.
              </p>
            </div>

            <div class="text-center">
              <p class="font-bold text-slate-900 mb-10">Cachet & Signature du Praticien</p>
              <p class="text-[10px] font-mono text-slate-500">INPE: {{ settings().inpeNumber }}</p>
            </div>
          </div>

        </div>

      </div>
    </div>
  `
})
export class InvoiceModalComponent {
  private dentalService = inject(DentalDataService);

  invoice = input.required<Invoice>();
  patient = input<Patient>();
  closeModal = output<void>();

  settings = this.dentalService.clinicSettings;

  amountInWords = computed(() => numberToFrenchWords(this.invoice().total));

  printDoc() {
    window.print();
  }
}
