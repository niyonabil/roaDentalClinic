import { Component, input, output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Patient, PatientAdvance } from '../../../core/models/dental.types';
import { DentalDataService } from '../../../core/services/dental-data.service';

@Component({
  selector: 'app-advance-creator-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in">
      <div class="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
        
        <!-- Header -->
        <div class="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div class="flex items-center gap-2">
            <div class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <mat-icon class="text-lg">account_balance_wallet</mat-icon>
            </div>
            <div>
              <h3 class="text-sm font-bold text-slate-900">Encaisser un Acompte / Avance</h3>
              <p class="text-[11px] text-slate-500">{{ patient().firstName }} {{ patient().lastName }} ({{ patient().patientNumber }})</p>
            </div>
          </div>
          <button (click)="closeModal.emit()" class="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer">
            <mat-icon class="text-lg">close</mat-icon>
          </button>
        </div>

        <p class="text-xs text-slate-600 mb-4 bg-emerald-50/50 p-2.5 rounded-xl border border-emerald-100">
          L'acompte sera crédité sur le compte du patient et pourra être imputé sur une facture future. Un reçu officiel sera généré.
        </p>

        <!-- Form -->
        <form [formGroup]="form" (ngSubmit)="submitAdvance()" class="space-y-3.5 text-xs">
          <div>
            <label class="block font-semibold text-slate-700 mb-1">Montant de l'Acompte (DH) *</label>
            <input
              type="number"
              step="0.01"
              min="1"
              formControlName="amount"
              placeholder="Ex: 500"
              class="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-500" />
            @if (form.get('amount')?.invalid && form.get('amount')?.touched) {
              <p class="text-rose-600 text-[10px] mt-1">Veuillez renseigner un montant valide supérieur à 0.</p>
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
              <label class="block font-semibold text-slate-700 mb-1">Date *</label>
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
                  placeholder="Ex: CHQ-554109"
                  class="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500" />
              </div>
              <div>
                <label class="block font-semibold text-slate-700 mb-1">Banque</label>
                <input
                  type="text"
                  formControlName="bankName"
                  placeholder="Ex: BMCE / CIH"
                  class="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500" />
              </div>
            </div>
          }

          <div>
            <label class="block font-semibold text-slate-700 mb-1">Motif / Soins Prévus (facultatif)</label>
            <input
              type="text"
              formControlName="notes"
              placeholder="Ex: Acompte pour pose couronne céramique"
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
              Enregistrer l'Acompte
            </button>
          </div>
        </form>

      </div>
    </div>
  `
})
export class AdvanceCreatorModalComponent {
  private fb = inject(FormBuilder);
  private service = inject(DentalDataService);

  patient = input.required<Patient>();
  closeModal = output<void>();
  advanceCreated = output<PatientAdvance>();

  form = this.fb.group({
    amount: [null as number | null, [Validators.required, Validators.min(1)]],
    method: ['especes' as const, Validators.required],
    date: [new Date().toISOString().split('T')[0], Validators.required],
    referenceNumber: [''],
    bankName: [''],
    notes: ['']
  });

  showReferenceFields(): boolean {
    const m = this.form.get('method')?.value;
    return (m as string) === 'cheque' || (m as string) === 'virement';
  }

  submitAdvance() {
    if (this.form.invalid) return;

    const val = this.form.value;
    const p = this.patient();

    const newAdvance = this.service.recordPatientAdvance({
      patientId: p.id,
      patientName: `${p.firstName} ${p.lastName}`,
      amount: Number(val.amount),
      method: (val.method || 'especes') as 'especes' | 'cheque' | 'virement' | 'carte_bancaire',
      date: val.date || new Date().toISOString().split('T')[0],
      referenceNumber: val.referenceNumber || undefined,
      bankName: val.bankName || undefined,
      notes: val.notes || undefined,
      receivedBy: this.service.currentUser().name
    });

    this.advanceCreated.emit(newAdvance);
    this.closeModal.emit();
  }
}
