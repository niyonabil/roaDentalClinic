import { Component, input, output, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Invoice } from '../../../core/models/dental.types';
import { DentalDataService } from '../../../core/services/dental-data.service';

@Component({
  selector: 'app-payment-collection-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in">
      <div class="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
        
        <!-- Header -->
        <div class="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div class="flex items-center gap-2">
            <div class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <mat-icon class="text-lg">payments</mat-icon>
            </div>
            <div>
              <h3 class="text-sm font-bold text-slate-900">Encaisser un Règlement</h3>
              <p class="text-[11px] text-slate-500 font-mono">{{ invoice().invoiceNumber }} • {{ invoice().patientName }}</p>
            </div>
          </div>
          <button (click)="closeModal.emit()" class="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer">
            <mat-icon class="text-lg">close</mat-icon>
          </button>
        </div>

        <!-- Invoice summary card -->
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 mb-4 text-xs space-y-1.5">
          <div class="flex justify-between text-slate-600">
            <span>Montant Total Facture :</span>
            <span class="font-bold font-mono text-slate-900">{{ invoice().total | number:'1.2-2' }} DH</span>
          </div>
          <div class="flex justify-between text-emerald-700">
            <span>Déjà Payé / Acomptes :</span>
            <span class="font-bold font-mono">- {{ invoice().paidAmount | number:'1.2-2' }} DH</span>
          </div>
          <div class="flex justify-between pt-1.5 border-t border-slate-200 font-bold text-slate-900">
            <span>Reste à Payer :</span>
            <span class="font-mono text-amber-700 text-sm">{{ invoice().remainingAmount | number:'1.2-2' }} DH</span>
          </div>
        </div>

        <!-- Form -->
        <form [formGroup]="form" (ngSubmit)="submitPayment()" class="space-y-3.5 text-xs">
          <div>
            <label class="block font-semibold text-slate-700 mb-1">Montant à Encaisser (DH) *</label>
            <div class="relative">
              <input
                type="number"
                step="0.01"
                min="0.01"
                [max]="invoice().remainingAmount"
                formControlName="amount"
                class="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-500 pr-10" />
              <button
                type="button"
                (click)="fillMax()"
                class="absolute right-2 top-2 text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-2 py-1 rounded cursor-pointer">
                TOTAL
              </button>
            </div>
            @if (form.get('amount')?.invalid && form.get('amount')?.touched) {
              <p class="text-rose-600 text-[10px] mt-1">Le montant doit être supérieur à 0 et inférieur ou égal au reste à payer.</p>
            }
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-700 mb-1">Mode de Règlement *</label>
              <select
                formControlName="method"
                class="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500">
                <option value="especes">Espèces</option>
                <option value="carte_bancaire">Carte Bancaire (TPE)</option>
                <option value="cheque">Chèque</option>
                <option value="virement">Virement Bancaire</option>
                <option value="autre">Autre</option>
              </select>
            </div>

            <div>
              <label class="block font-semibold text-slate-700 mb-1">Date d'Encaissement *</label>
              <input
                type="date"
                formControlName="date"
                class="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500" />
            </div>
          </div>

          @if (showReferenceFields()) {
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block font-semibold text-slate-700 mb-1">N° Chèque / Virement</label>
                <input
                  type="text"
                  formControlName="referenceNumber"
                  placeholder="Ex: CHQ-981203"
                  class="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500" />
              </div>
              <div>
                <label class="block font-semibold text-slate-700 mb-1">Banque Émettrice</label>
                <input
                  type="text"
                  formControlName="bankName"
                  placeholder="Ex: Attijariwafa / BCP"
                  class="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500" />
              </div>
            </div>
          }

          <div>
            <label class="block font-semibold text-slate-700 mb-1">Note / Observation (facultatif)</label>
            <input
              type="text"
              formControlName="notes"
              placeholder="Ex: Règlement 2ème tranche"
              class="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500" />
          </div>

          <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 mt-4">
            <button
              type="button"
              (click)="closeModal.emit()"
              class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold text-xs cursor-pointer">
              Annuler
            </button>
            <button
              type="submit"
              [disabled]="form.invalid"
              class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-semibold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer">
              <mat-icon class="text-sm">check</mat-icon>
              Valider l'Encaissement
            </button>
          </div>
        </form>

      </div>
    </div>
  `
})
export class PaymentCollectionModalComponent implements OnInit {
  private fb = inject(FormBuilder);
  private service = inject(DentalDataService);

  invoice = input.required<Invoice>();
  closeModal = output<void>();
  paymentDone = output<void>();

  form = this.fb.group({
    amount: [0, [Validators.required, Validators.min(0.01)]],
    method: ['especes' as const, Validators.required],
    date: [new Date().toISOString().split('T')[0], Validators.required],
    referenceNumber: [''],
    bankName: [''],
    notes: ['']
  });

  ngOnInit() {
    this.form.patchValue({
      amount: this.invoice().remainingAmount
    });
  }

  fillMax() {
    this.form.patchValue({
      amount: this.invoice().remainingAmount
    });
  }

  showReferenceFields(): boolean {
    const m = this.form.get('method')?.value;
    return (m as string) === 'cheque' || (m as string) === 'virement';
  }

  submitPayment() {
    if (this.form.invalid) return;

    const val = this.form.value;
    const inv = this.invoice();

    this.service.addPayment({
      invoiceId: inv.id,
      invoiceNumber: inv.invoiceNumber,
      patientId: inv.patientId,
      patientName: inv.patientName,
      amount: Number(val.amount),
      method: (val.method || 'especes') as 'especes' | 'cheque' | 'virement' | 'carte_bancaire',
      date: val.date || new Date().toISOString().split('T')[0],
      referenceNumber: val.referenceNumber || undefined,
      bankName: val.bankName || undefined,
      notes: val.notes || undefined,
      receivedBy: this.service.currentUser().name,
      type: 'reglement_facture'
    });

    this.paymentDone.emit();
    this.closeModal.emit();
  }
}
