import { Component, inject, computed, output, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';
import { DatabaseConfigService } from '../../core/services/database-config.service';
import { Patient } from '../../core/models/dental.types';
import { PatientFormComponent } from './patient-form';

@Component({
  selector: 'app-patient-list',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, PatientFormComponent],
  template: `
    <div class="space-y-6">
      
      <!-- Top Action Bar -->
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 class="text-xl font-bold text-slate-900 flex items-center gap-2">
            <mat-icon class="text-blue-600">folder_shared</mat-icon>
            Dossiers Patients Électroniques
          </h2>
          <p class="text-xs text-slate-500 mt-0.5">
            {{ filteredPatients().length }} / {{ service.patients().length }} patient(s) répertorié(s) au cabinet
          </p>
        </div>

        <div class="flex items-center gap-2.5">
          <button
            type="button"
            (click)="exportPatientsCsv()"
            class="px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl border border-slate-200 flex items-center gap-1.5 transition-all cursor-pointer">
            <mat-icon class="text-base text-slate-500">download</mat-icon>
            Exporter (CSV)
          </button>

          <button
            type="button"
            (click)="openForm.emit()"
            class="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-600/20 flex items-center gap-2 transition-all cursor-pointer">
            <mat-icon class="text-base">person_add</mat-icon>
            + Nouveau Patient
          </button>
        </div>
      </div>

      <!-- Quick KPI Chips & Filters Toolbar -->
      <div class="bg-white p-4 rounded-2xl border border-slate-200 text-xs shadow-xs space-y-4">
        
        <!-- Search bar + Main selects -->
        <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <!-- Live Search -->
          <div class="relative sm:col-span-2">
            <mat-icon class="absolute left-3 top-2.5 text-slate-400 text-base">search</mat-icon>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              placeholder="Rechercher par Nom, Prénom, CIN, Massar, Tél, N° Dossier..."
              class="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600" />
          </div>

          <!-- Filter by Type -->
          <div>
            <select
              [(ngModel)]="typeFilter"
              class="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer">
              <option value="all">Tous les types de profils</option>
              <option value="adult">Adultes (CIN / CNIE)</option>
              <option value="minor">Mineurs / Enfants (Code Massar)</option>
              <option value="foreign">Patients Étrangers</option>
            </select>
          </div>

          <!-- Filter by Insurance -->
          <div>
            <select
              [(ngModel)]="insuranceFilter"
              class="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer">
              <option value="all">Toutes les couvertures AMO</option>
              <option value="CNSS">CNSS (AMO Secteur Privé)</option>
              <option value="CNOPS">CNOPS (AMO Secteur Public)</option>
              <option value="SAHAM_SANLAM">Saham / Sanlam</option>
              <option value="RMA">RMA Watanya</option>
              <option value="AUCUNE">Paiement Direct (Sans Mutuelle)</option>
            </select>
          </div>
        </div>

        <!-- Filter Tags Bar (Risk Alerts, Balance, Status) -->
        <div class="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          <span class="text-slate-400 text-[11px] font-medium mr-1">Filtres rapides :</span>
          
          <button
            type="button"
            (click)="toggleRiskFilter('diabetes')"
            [class.bg-red-50]="riskFilter === 'diabetes'"
            [class.border-red-300]="riskFilter === 'diabetes'"
            [class.text-red-700]="riskFilter === 'diabetes'"
            [class.bg-slate-50]="riskFilter !== 'diabetes'"
            [class.border-slate-200]="riskFilter !== 'diabetes'"
            [class.text-slate-600]="riskFilter !== 'diabetes'"
            class="px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all flex items-center gap-1 cursor-pointer">
            <span class="w-1.5 h-1.5 rounded-full bg-red-500"></span>
            Diabétiques
          </button>

          <button
            type="button"
            (click)="toggleRiskFilter('anticoagulant')"
            [class.bg-amber-50]="riskFilter === 'anticoagulant'"
            [class.border-amber-300]="riskFilter === 'anticoagulant'"
            [class.text-amber-800]="riskFilter === 'anticoagulant'"
            [class.bg-slate-50]="riskFilter !== 'anticoagulant'"
            [class.border-slate-200]="riskFilter !== 'anticoagulant'"
            [class.text-slate-600]="riskFilter !== 'anticoagulant'"
            class="px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all flex items-center gap-1 cursor-pointer">
            <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            Sous Anticoagulants
          </button>

          <button
            type="button"
            (click)="toggleRiskFilter('allergies')"
            [class.bg-purple-50]="riskFilter === 'allergies'"
            [class.border-purple-300]="riskFilter === 'allergies'"
            [class.text-purple-700]="riskFilter === 'allergies'"
            [class.bg-slate-50]="riskFilter !== 'allergies'"
            [class.border-slate-200]="riskFilter !== 'allergies'"
            [class.text-slate-600]="riskFilter !== 'allergies'"
            class="px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all flex items-center gap-1 cursor-pointer">
            <span class="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
            Allergies Signalées
          </button>

          <button
            type="button"
            (click)="toggleBalanceFilter('debt')"
            [class.bg-amber-50]="balanceFilter === 'debt'"
            [class.border-amber-400]="balanceFilter === 'debt'"
            [class.text-amber-800]="balanceFilter === 'debt'"
            [class.bg-slate-50]="balanceFilter !== 'debt'"
            [class.border-slate-200]="balanceFilter !== 'debt'"
            [class.text-slate-600]="balanceFilter !== 'debt'"
            class="px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-all flex items-center gap-1 cursor-pointer">
            <mat-icon class="text-xs">account_balance_wallet</mat-icon>
            Soldes Débiteurs (Impayés)
          </button>

          @if (riskFilter !== 'all' || balanceFilter !== 'all' || searchQuery || typeFilter !== 'all' || insuranceFilter !== 'all') {
            <button
              type="button"
              (click)="resetFilters()"
              class="px-2 py-1 text-slate-500 hover:text-red-600 text-[11px] font-medium underline ml-auto cursor-pointer">
              Réinitialiser les filtres
            </button>
          }
        </div>
      </div>

      <!-- Patients Grid / Table -->
      <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs text-slate-700">
            <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] border-b border-slate-200">
              <tr>
                <th class="p-3.5">N° Dossier</th>
                <th class="p-3.5">Patient & Coordonnées</th>
                <th class="p-3.5">Identification</th>
                <th class="p-3.5">Assurance AMO</th>
                <th class="p-3.5">Alertes Médicales</th>
                <th class="p-3.5">Dernière Visite</th>
                <th class="p-3.5 text-right">Solde</th>
                <th class="p-3.5 text-center">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (p of filteredPatients(); track p.id) {
                <tr
                  (click)="selectPatient.emit(p)"
                  class="hover:bg-blue-50/40 cursor-pointer transition-colors group">
                  
                  <td class="p-3.5 whitespace-nowrap">
                    <span class="px-2.5 py-1 font-mono font-bold text-[11px] rounded-lg bg-teal-50 text-teal-700 border border-teal-100 shadow-3xs dark:bg-slate-800/80 dark:text-teal-400 dark:border-teal-900/40">
                      {{ p.patientNumber }}
                    </span>
                  </td>

                  <td class="p-3.5">
                    <div class="flex items-center gap-3">
                      <div class="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 font-bold overflow-hidden text-xs shrink-0 shadow-2xs">
                        @if (p.photoUrl) {
                          <img [src]="p.photoUrl" class="w-full h-full object-cover" alt="photo" />
                        } @else {
                          {{ p.firstName[0] }}{{ p.lastName[0] }}
                        }
                      </div>
                      <div>
                        <div class="font-bold text-slate-900 group-hover:text-blue-600 transition-colors flex items-center gap-1.5">
                          <span>{{ p.firstName }} {{ p.lastName }}</span>
                          @if (p.arabicFirstName) {
                            <span class="text-[11px] text-slate-400 font-arabic font-normal">({{ p.arabicFirstName }} {{ p.arabicLastName }})</span>
                          }
                        </div>
                        <div class="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span class="font-semibold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded text-[10px] border border-teal-200/60">
                            {{ service.formatPatientAge(p.birthDate) }}
                          </span>
                          <span>•</span>
                          <span class="font-mono">{{ p.phone }}</span>
                          <span>•</span>
                          <span>{{ p.city }}</span>
                        </div>
                      </div>
                    </div>
                  </td>

                  <td class="p-3.5 font-mono text-xs">
                    @if (p.identification.type === 'minor') {
                      <span class="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold text-[10px]">
                        Massar: {{ p.identification.massarCode || 'Enfant' }}
                      </span>
                    } @else if (p.identification.type === 'foreign') {
                      <span class="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10px]">
                        Passeport: {{ p.identification.passportNumber || 'N/A' }}
                      </span>
                    } @else {
                      <span class="font-semibold text-slate-800 uppercase">
                        {{ p.identification.cin || 'Non renseigné' }}
                      </span>
                    }
                  </td>

                  <td class="p-3.5">
                    @if (p.insurance.provider !== 'AUCUNE') {
                      <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                        {{ p.insurance.provider }}
                      </span>
                      @if (p.insurance.immatriculation) {
                        <span class="block text-[10px] text-slate-500 font-mono mt-0.5">
                          N° {{ p.insurance.immatriculation }}
                        </span>
                      }
                    } @else {
                      <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-500">
                        Privé
                      </span>
                    }
                  </td>

                  <td class="p-3.5">
                    <div class="flex flex-wrap gap-1">
                      @if (p.medicalHistory.hasDiabetes) {
                        <span class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-red-100 text-red-700">Diabète</span>
                      }
                      @if (p.medicalHistory.takingAnticoagulants) {
                        <span class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800">Anticoag.</span>
                      }
                      @if (p.medicalHistory.allergies && p.medicalHistory.allergies.length > 0) {
                        <span class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-100 text-purple-700">Allergie</span>
                      }
                      @if (!p.medicalHistory.hasDiabetes && !p.medicalHistory.takingAnticoagulants && (!p.medicalHistory.allergies || p.medicalHistory.allergies.length === 0)) {
                        <span class="text-[10px] text-slate-400 italic">RAS</span>
                      }
                    </div>
                  </td>

                  <td class="p-3.5 text-slate-500">
                    {{ p.lastVisitDate || 'Première visite' }}
                  </td>

                  <td class="p-3.5 text-right font-mono font-bold">
                    @if (p.balance > 0) {
                      <span class="text-amber-700">+ {{ p.balance }} DH</span>
                    } @else {
                      <span class="text-emerald-600">0 DH</span>
                    }
                  </td>

                  <td class="p-3.5 text-center">
                    <div class="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        (click)="$event.stopPropagation(); selectPatient.emit(p)"
                        class="px-2.5 py-1.5 bg-slate-100 hover:bg-blue-600 text-slate-700 hover:text-white rounded-lg text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1">
                        <mat-icon class="text-xs">visibility</mat-icon>
                        Ouvrir
                      </button>
                      <button
                        type="button"
                        (click)="$event.stopPropagation(); openEditForm(p)"
                        class="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-600 text-amber-700 hover:text-white rounded-lg text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1">
                        <mat-icon class="text-xs">edit</mat-icon>
                        Modifier
                      </button>
                    </div>
                  </td>

                </tr>
              } @empty {
                <tr>
                  <td colspan="8" class="p-12 text-center text-slate-400">
                    <mat-icon class="text-3xl text-slate-300 mb-2">person_search</mat-icon>
                    <p class="text-xs font-semibold text-slate-600">Aucun patient ne correspond à vos critères de recherche.</p>
                    <p class="text-[11px] text-slate-400 mt-1">Vérifiez vos filtres ou créez un nouveau dossier.</p>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (showEditModal()) {
        <app-patient-form
          [patientToEdit]="patientToEdit()"
          (closeModal)="showEditModal.set(false)">
        </app-patient-form>
      }

    </div>
  `
})
export class PatientListComponent implements OnInit {
  service = inject(DentalDataService);
  dbConfigService = inject(DatabaseConfigService);

  openForm = output<void>();
  selectPatient = output<Patient>();

  searchQuery = '';
  typeFilter = 'all';
  insuranceFilter = 'all';
  riskFilter: 'all' | 'diabetes' | 'anticoagulant' | 'allergies' = 'all';
  balanceFilter: 'all' | 'debt' = 'all';

  showEditModal = signal<boolean>(false);
  patientToEdit = signal<Patient | null>(null);

  ngOnInit() {
    // Triggers direct fetch from the initialized DatabaseConfigService on boot to ensure list is populated
    const activeId = this.dbConfigService.activeCabinetId();
    if (activeId) {
      this.service.initFirestoreSync(activeId);
    }
  }

  openEditForm(patient: Patient) {
    this.patientToEdit.set(patient);
    this.showEditModal.set(true);
  }

  toggleRiskFilter(filter: 'diabetes' | 'anticoagulant' | 'allergies') {
    this.riskFilter = this.riskFilter === filter ? 'all' : filter;
  }

  toggleBalanceFilter(filter: 'debt') {
    this.balanceFilter = this.balanceFilter === filter ? 'all' : filter;
  }

  resetFilters() {
    this.searchQuery = '';
    this.typeFilter = 'all';
    this.insuranceFilter = 'all';
    this.riskFilter = 'all';
    this.balanceFilter = 'all';
  }

  filteredPatients = computed(() => {
    const query = this.searchQuery.toLowerCase().trim();
    const type = this.typeFilter;
    const ins = this.insuranceFilter;
    const risk = this.riskFilter;
    const bal = this.balanceFilter;

    return this.service.patients().filter(p => {
      if (type !== 'all' && p.identification.type !== type) return false;
      if (ins !== 'all' && p.insurance.provider !== ins) return false;

      if (risk === 'diabetes' && !p.medicalHistory.hasDiabetes) return false;
      if (risk === 'anticoagulant' && !p.medicalHistory.takingAnticoagulants) return false;
      if (risk === 'allergies' && (!p.medicalHistory.allergies || p.medicalHistory.allergies.length === 0)) return false;

      if (bal === 'debt' && p.balance <= 0) return false;

      if (!query) return true;

      const full = `${p.firstName} ${p.lastName} ${p.arabicFirstName || ''} ${p.arabicLastName || ''} ${p.patientNumber} ${p.phone} ${p.identification.cin || ''} ${p.identification.massarCode || ''} ${p.insurance.immatriculation || ''}`.toLowerCase();
      return full.includes(query);
    });
  });

  exportPatientsCsv() {
    const patients = this.filteredPatients();
    if (patients.length === 0) return;

    const headers = ['N° Patient', 'Nom', 'Prénom', 'Sexe', 'Date Naissance', 'Téléphone', 'CIN/Massar', 'Organisme AMO', 'Immatriculation', 'Solde (DH)'];
    const rows = patients.map(p => [
      p.patientNumber,
      `"${p.lastName}"`,
      `"${p.firstName}"`,
      p.gender,
      p.birthDate,
      `"${p.phone}"`,
      `"${p.identification.cin || p.identification.massarCode || ''}"`,
      p.insurance.provider,
      `"${p.insurance.immatriculation || ''}"`,
      p.balance
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(';'), ...rows.map(e => e.join(';'))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `patients_roadental_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

