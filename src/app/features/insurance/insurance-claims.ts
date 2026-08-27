import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';
import { InsuranceClaim, Patient } from '../../core/models/dental.types';
import { FeuilleSoinsModalComponent } from '../../shared/components/feuille-soins/feuille-soins-modal';

@Component({
  selector: 'app-insurance-claims',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, FeuilleSoinsModalComponent],
  template: `
    <div class="space-y-6">
      
      <!-- Top Header -->
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 class="text-lg font-bold text-slate-900 flex items-center gap-2">
            <mat-icon class="text-emerald-600">verified</mat-icon>
            Dossiers Assurance Maladie Obligatoire (AMO / CNSS / CNOPS)
          </h2>
          <p class="text-xs text-slate-500 mt-0.5">
            Génération de Feuilles de Soins Dentaires & Suivi des Demandes de Remboursement
          </p>
        </div>

        <button
          type="button"
          (click)="showPatientPicker.set(true)"
          class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer">
          <mat-icon class="text-base">print</mat-icon>
          + Éditer Feuille Soins CNSS
        </button>
      </div>

      <!-- Claims Table -->
      <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs text-slate-700">
            <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] border-b border-slate-200">
              <tr>
                <th class="p-3.5">N° Feuille / Dossier</th>
                <th class="p-3.5">Organisme</th>
                <th class="p-3.5">Patient / Bénéficiaire</th>
                <th class="p-3.5 font-mono">Immatriculation</th>
                <th class="p-3.5 text-right font-mono">Total TNR</th>
                <th class="p-3.5 text-right font-mono">Total Facturé</th>
                <th class="p-3.5 text-center">Statut</th>
                <th class="p-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (claim of service.insuranceClaims(); track claim.id) {
                <tr class="hover:bg-slate-50/80 transition-colors">
                  <td class="p-3.5 font-mono font-bold text-blue-600">{{ claim.claimNumber }}</td>
                  <td class="p-3.5 font-bold text-slate-900">{{ claim.insuranceProvider }}</td>
                  <td class="p-3.5 font-semibold text-slate-800">
                    <div>{{ claim.patientName }}</div>
                    @if (getPatientAgeLabel(claim.patientId); as age) {
                      <div class="text-[10px] text-slate-500 font-normal mt-0.5">Âge : {{ age }}</div>
                    }
                  </td>
                  <td class="p-3.5 font-mono text-slate-500">{{ claim.immatriculation }}</td>
                  <td class="p-3.5 text-right font-mono font-bold text-emerald-600">{{ claim.totalClaimed }} DH</td>
                  <td class="p-3.5 text-right font-mono text-slate-800">{{ claim.totalClaimed }} DH</td>
                  <td class="p-3.5 text-center">
                    <span
                      class="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border"
                      [class.bg-emerald-50]="claim.status === 'rembourse'"
                      [class.border-emerald-200]="claim.status === 'rembourse'"
                      [class.text-emerald-700]="claim.status === 'rembourse'"
                      [class.bg-amber-50]="claim.status === 'soumis'"
                      [class.border-amber-200]="claim.status === 'soumis'"
                      [class.text-amber-800]="claim.status === 'soumis'"
                      [class.bg-slate-100]="claim.status === 'a_preparer'"
                      [class.border-slate-200]="claim.status === 'a_preparer'"
                      [class.text-slate-700]="claim.status === 'a_preparer'">
                      {{ claim.status }}
                    </span>
                  </td>
                  <td class="p-3.5 text-center">
                    <div class="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        (click)="selectedClaim.set(claim); showFeuilleModal.set(true)"
                        class="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer flex items-center gap-1">
                        <mat-icon class="text-xs">print</mat-icon>
                        Imprimer
                      </button>
                      @if (claim.status === 'a_preparer') {
                        <button
                          type="button"
                          (click)="updateClaimStatus(claim.id, 'soumis')"
                          class="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                          title="Marquer comme déposé à la CNSS">
                          Soumis
                        </button>
                      }
                      @if (claim.status === 'soumis') {
                        <button
                          type="button"
                          (click)="updateClaimStatus(claim.id, 'rembourse')"
                          class="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                          title="Marquer comme remboursé">
                          Remboursé
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="8" class="p-8 text-center text-slate-400 italic">
                    Aucun dossier d'assurance enregistré.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Patient Picker Modal -->
      @if (showPatientPicker()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in">
          <div class="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div class="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 class="text-base font-bold text-slate-900 flex items-center gap-2">
                <mat-icon class="text-emerald-600">person_search</mat-icon>
                Sélectionner le Patient
              </h3>
              <button (click)="showPatientPicker.set(false)" class="p-1 text-slate-400 hover:text-slate-700 rounded-full cursor-pointer">
                <mat-icon class="text-lg">close</mat-icon>
              </button>
            </div>

            <p class="text-xs text-slate-500 mb-3">
              Choisissez le patient pour lequel imprimer la feuille de soins dentaires normalisée CNSS :
            </p>

            <div class="space-y-2 max-h-60 overflow-y-auto mb-2">
              @for (p of service.patients(); track p.id) {
                <button
                  type="button"
                  (click)="openForPatient(p)"
                  class="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition-all flex items-center justify-between cursor-pointer">
                  <div>
                    <span class="font-bold text-xs text-slate-900 block">{{ p.firstName }} {{ p.lastName }}</span>
                    <span class="text-[10px] text-slate-500">{{ p.patientNumber }} • Organisme : {{ p.insurance.provider || 'CNSS' }}</span>
                  </div>
                  <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">
                    {{ p.insurance.immatriculation || 'Non renseigné' }}
                  </span>
                </button>
              }
            </div>
          </div>
        </div>
      }

      <!-- Feuille Soins Modal -->
      @if (showFeuilleModal() && getModalPatient()) {
        <app-feuille-soins-modal
          [patient]="getModalPatient()!"
          [claim]="selectedClaim() || undefined"
          (closeModal)="showFeuilleModal.set(false)">
        </app-feuille-soins-modal>
      }

    </div>
  `
})
export class InsuranceClaimsComponent {
  service = inject(DentalDataService);

  showFeuilleModal = signal<boolean>(false);
  showPatientPicker = signal<boolean>(false);
  selectedClaim = signal<InsuranceClaim | null>(null);
  selectedPatientForModal = signal<Patient | null>(null);

  openForPatient(p: Patient) {
    this.selectedPatientForModal.set(p);
    this.selectedClaim.set(null);
    this.showPatientPicker.set(false);
    this.showFeuilleModal.set(true);
  }

  updateClaimStatus(claimId: string, status: 'a_preparer' | 'soumis' | 'rembourse' | 'rejete') {
    this.service.insuranceClaims.update(list =>
      list.map(c => c.id === claimId ? { ...c, status } : c)
    );
  }

  getModalPatient(): Patient | undefined {
    if (this.selectedPatientForModal()) {
      return this.selectedPatientForModal()!;
    }
    const claim = this.selectedClaim();
    if (claim) {
      return this.service.patients().find(p => p.id === claim.patientId) || this.service.patients()[0];
    }
    return this.service.patients()[0];
  }

  getPatientAgeLabel(patientId?: string): string | null {
    if (!patientId) return null;
    const p = this.service.patients().find(pt => pt.id === patientId);
    if (!p || !p.birthDate) return null;
    return this.service.formatPatientAge(p.birthDate, '');
  }
}
