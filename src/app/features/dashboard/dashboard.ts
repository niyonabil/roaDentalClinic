import { Component, inject, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';
import { Patient } from '../../core/models/dental.types';
import { RevenueTrendChartComponent } from './components/revenue-trend-chart';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, MatIconModule, RevenueTrendChartComponent],
  template: `
    <div class="space-y-6">
      
      <!-- Top Welcome Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
            <span class="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
            ROA DENTAL - Cabinet Dentaire
          </div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900">
            Bonjour, {{ service.currentUser().name }}
          </h1>
          <p class="text-xs text-slate-500 mt-1">
            {{ service.clinicSettings().name }} • {{ todayFormatted }} • {{ service.clinicSettings().city }}
          </p>
        </div>

        <div class="flex items-center gap-3">
          <button
            type="button"
            (click)="quickPatientClick.emit()"
            class="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs flex items-center gap-2 transition-all cursor-pointer">
            <mat-icon class="text-base">person_add</mat-icon>
            + Nouveau Patient
          </button>
          <button
            type="button"
            (click)="quickAppointmentClick.emit()"
            class="px-4 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs border border-slate-200 flex items-center gap-2 transition-all cursor-pointer">
            <mat-icon class="text-base text-slate-500">event</mat-icon>
            + Prendre Rendez-vous
          </button>
        </div>
      </div>

      <!-- KEY PERFORMANCE INDICATORS (KPI) SUMMARY CARDS GRID -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        
        <!-- 1. RDV Aujourd'hui (Total Appointments for Today) -->
        <div
          (click)="navTo.emit('appointments')"
          class="bg-white p-5 rounded-xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500 uppercase tracking-wider">RDV Aujourd'hui</span>
              <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all shrink-0">
                <mat-icon class="text-xl">calendar_today</mat-icon>
              </div>
            </div>
            
            <div class="mt-2 flex items-baseline gap-2">
              <span class="text-3xl font-bold font-mono text-slate-900 tracking-tight">
                {{ todayAppointmentsCount() }}
              </span>
              <span class="text-xs text-slate-500 font-medium">consultations</span>
            </div>

            <!-- Breakdown badges -->
            <div class="mt-3 flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
              <span class="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-100">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                {{ todayArrivedCount() }} arrivés
              </span>
              <span class="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-100">
                <span class="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                {{ todayInConsultationCount() }} en cours
              </span>
              <span class="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                {{ todayScheduledCount() }} prévus
              </span>
            </div>
          </div>

          <div class="mt-3 text-[11px] text-blue-600 font-semibold flex items-center justify-between group-hover:underline">
            <span>Ouvrir l'agenda clinique</span>
            <mat-icon class="text-sm transition-transform group-hover:translate-x-0.5">chevron_right</mat-icon>
          </div>
        </div>

        <!-- 2. Patients Actifs (Active Patients) -->
        <div
          (click)="navTo.emit('patients')"
          class="bg-white p-5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500 uppercase tracking-wider">Patients Actifs</span>
              <div class="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all shrink-0">
                <mat-icon class="text-xl">groups</mat-icon>
              </div>
            </div>
            
            <div class="mt-2 flex items-baseline gap-2">
              <span class="text-3xl font-bold font-mono text-slate-900 tracking-tight">
                {{ activePatientsCount() }}
              </span>
              <span class="text-xs text-slate-500 font-medium">dossiers suivis</span>
            </div>

            <!-- Breakdown badges -->
            <div class="mt-3 flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
              <span class="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                <mat-icon class="text-xs">person</mat-icon>
                {{ adultPatientsCount() }} Adultes
              </span>
              <span class="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-100">
                <mat-icon class="text-xs">child_care</mat-icon>
                {{ pediatricPatientsCount() }} Enfants
              </span>
            </div>
          </div>

          <div class="mt-3 text-[11px] text-indigo-600 font-semibold flex items-center justify-between group-hover:underline">
            <span>Consulter le répertoire</span>
            <mat-icon class="text-sm transition-transform group-hover:translate-x-0.5">chevron_right</mat-icon>
          </div>
        </div>

        <!-- 3. Chiffre d'Affaires Mensuel (Monthly Revenue) -->
        <div
          (click)="navTo.emit('treasury')"
          class="bg-white p-5 rounded-xl border border-slate-200 hover:border-emerald-400 hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500 uppercase tracking-wider">CA Mensuel ({{ currentMonthName() }})</span>
              <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-all shrink-0">
                <mat-icon class="text-xl">trending_up</mat-icon>
              </div>
            </div>
            
            <div class="mt-2 flex items-baseline gap-1.5">
              <span class="text-3xl font-bold font-mono text-emerald-600 tracking-tight">
                {{ service.monthlyRevenue().toLocaleString('fr-FR') }}
              </span>
              <span class="text-xs font-bold text-emerald-700">DH</span>
            </div>

            <!-- Financial details -->
            <div class="mt-3 flex flex-wrap items-center justify-between text-[11px] pt-2 border-t border-slate-100 text-slate-600">
              <span>Dépenses : <strong class="text-rose-600 font-mono">{{ service.monthlyExpenses().toLocaleString('fr-FR') }} DH</strong></span>
              <span class="text-emerald-700 font-semibold">Net : {{ monthlyNetRevenue().toLocaleString('fr-FR') }} DH</span>
            </div>
          </div>

          <div class="mt-3 text-[11px] text-emerald-600 font-semibold flex items-center justify-between group-hover:underline">
            <span>Rapports de trésorerie</span>
            <mat-icon class="text-sm transition-transform group-hover:translate-x-0.5">chevron_right</mat-icon>
          </div>
        </div>

        <!-- 4. Recettes du Jour (Today's Revenue) -->
        <div
          (click)="navTo.emit('treasury')"
          class="bg-white p-5 rounded-xl border border-slate-200 hover:border-teal-400 hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500 uppercase tracking-wider">Recettes du Jour</span>
              <div class="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center group-hover:bg-teal-600 group-hover:text-white transition-all shrink-0">
                <mat-icon class="text-xl">payments</mat-icon>
              </div>
            </div>
            
            <div class="mt-2 flex items-baseline gap-1.5">
              <span class="text-3xl font-bold font-mono text-teal-600 tracking-tight">
                {{ service.todayRevenue().toLocaleString('fr-FR') }}
              </span>
              <span class="text-xs font-bold text-teal-700">DH</span>
            </div>

            <!-- Details -->
            <div class="mt-3 flex items-center justify-between text-[11px] pt-2 border-t border-slate-100 text-slate-600">
              <span>Encaissements enregistrés</span>
              <span class="font-mono font-bold text-teal-700">{{ todayTransactionsCount() }} reçus</span>
            </div>
          </div>

          <div class="mt-3 text-[11px] text-teal-600 font-semibold flex items-center justify-between group-hover:underline">
            <span>Détail des règlements</span>
            <mat-icon class="text-sm transition-transform group-hover:translate-x-0.5">chevron_right</mat-icon>
          </div>
        </div>

        <!-- 5. Créances & Reste à Recouvrer -->
        <div
          (click)="navTo.emit('invoices')"
          class="bg-white p-5 rounded-xl border border-slate-200 hover:border-amber-400 hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500 uppercase tracking-wider">Créances Patients</span>
              <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-all shrink-0">
                <mat-icon class="text-xl">account_balance_wallet</mat-icon>
              </div>
            </div>
            
            <div class="mt-2 flex items-baseline gap-1.5">
              <span class="text-3xl font-bold font-mono text-amber-600 tracking-tight">
                {{ service.totalUnpaidBalance().toLocaleString('fr-FR') }}
              </span>
              <span class="text-xs font-bold text-amber-700">DH</span>
            </div>

            <!-- Details -->
            <div class="mt-3 flex items-center justify-between text-[11px] pt-2 border-t border-slate-100 text-slate-600">
              <span>Patients avec solde</span>
              <span class="font-mono font-bold text-amber-700">{{ debtorPatientsCount() }} débiteurs</span>
            </div>
          </div>

          <div class="mt-3 text-[11px] text-amber-600 font-semibold flex items-center justify-between group-hover:underline">
            <span>Suivi des impayés</span>
            <mat-icon class="text-sm transition-transform group-hover:translate-x-0.5">chevron_right</mat-icon>
          </div>
        </div>

        <!-- 6. Fauteuils & Salle d'Attente -->
        <div
          (click)="navTo.emit('waiting-room')"
          class="bg-white p-5 rounded-xl border border-slate-200 hover:border-violet-400 hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-500 uppercase tracking-wider">Plateau Clinique</span>
              <div class="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center group-hover:bg-violet-600 group-hover:text-white transition-all shrink-0">
                <mat-icon class="text-xl">chair</mat-icon>
              </div>
            </div>
            
            <div class="mt-2 flex items-baseline gap-2">
              <span class="text-3xl font-bold font-mono text-slate-900 tracking-tight">
                {{ service.clinicSettings().chairs.length }}
              </span>
              <span class="text-xs text-slate-500 font-medium">fauteuils actifs</span>
            </div>

            <!-- Details -->
            <div class="mt-3 flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
              <span class="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 border border-violet-100">
                <mat-icon class="text-xs">medical_information</mat-icon>
                {{ service.dentalActs().length }} Actes nomenclature
              </span>
            </div>
          </div>

          <div class="mt-3 text-[11px] text-violet-600 font-semibold flex items-center justify-between group-hover:underline">
            <span>Moniteur salle d'attente</span>
            <mat-icon class="text-sm transition-transform group-hover:translate-x-0.5">chevron_right</mat-icon>
          </div>
        </div>

      </div>

      <!-- MONTHLY REVENUE TREND CHART -->
      <app-revenue-trend-chart></app-revenue-trend-chart>

      <!-- ALERTS SECTION (Stock & CNSS) -->
      @if (service.lowStockProducts().length || service.pendingCnssClaims().length) {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          @if (service.lowStockProducts().length) {
            <div class="bg-amber-50 border border-amber-200 p-4 rounded-xl text-amber-900 text-xs flex items-center justify-between shadow-xs">
              <div class="flex items-center gap-3">
                <div class="p-2 bg-amber-100 rounded-lg text-amber-700 shrink-0">
                  <mat-icon>warning</mat-icon>
                </div>
                <div>
                  <h4 class="font-bold text-slate-900 text-xs">Alerte Stock Faible ({{ service.lowStockProducts().length }})</h4>
                  <p class="text-amber-800 text-[11px] mt-0.5">
                    Produit critique : {{ service.lowStockProducts()[0].designation }}
                  </p>
                </div>
              </div>
              <button
                type="button"
                (click)="navTo.emit('stock')"
                class="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold text-[11px] shadow-xs cursor-pointer">
                Gérer Stock
              </button>
            </div>
          }

          @if (service.pendingCnssClaims().length) {
            <div class="bg-blue-50 border border-blue-200 p-4 rounded-xl text-blue-900 text-xs flex items-center justify-between shadow-xs">
              <div class="flex items-center gap-3">
                <div class="p-2 bg-blue-100 rounded-lg text-blue-700 shrink-0">
                  <mat-icon>verified</mat-icon>
                </div>
                <div>
                  <h4 class="font-bold text-slate-900 text-xs">Dossiers AMO / CNSS ({{ service.pendingCnssClaims().length }})</h4>
                  <p class="text-blue-800 text-[11px] mt-0.5">
                    Feuilles de soins prêtes à être transmises
                  </p>
                </div>
              </div>
              <button
                type="button"
                (click)="navTo.emit('insurance')"
                class="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-[11px] shadow-xs cursor-pointer">
                Voir Dossiers
              </button>
            </div>
          }
        </div>
      }

      <!-- MAIN DASHBOARD CONTENT: Today's Appointments & Quick Patients List -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <!-- Today Appointments Table (2 Cols) -->
        <div class="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div class="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <div>
              <h3 class="text-base font-bold text-slate-900 flex items-center gap-2">
                <mat-icon class="text-blue-600">event_available</mat-icon>
                Agenda du Jour
              </h3>
              <p class="text-xs text-slate-500">Planning des consultations et actes prévus aujourd'hui</p>
            </div>
            <button
              type="button"
              (click)="navTo.emit('appointments')"
              class="text-xs text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1 cursor-pointer">
              Agenda Complet
              <mat-icon class="text-sm">arrow_forward</mat-icon>
            </button>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs text-slate-700">
              <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] border-b border-slate-200">
                <tr>
                  <th class="p-3">Heure</th>
                  <th class="p-3">Patient</th>
                  <th class="p-3">Fauteuil</th>
                  <th class="p-3">Motif</th>
                  <th class="p-3 text-center">Statut</th>
                  <th class="p-3 text-center">Actions Rapides</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (appt of service.todayAppointments(); track appt.id) {
                  <tr class="hover:bg-slate-50 transition-colors">
                    <td class="p-3 font-mono font-bold text-blue-600">
                      {{ appt.startTime }} - {{ appt.endTime }}
                    </td>
                    <td class="p-3 font-semibold text-slate-900 cursor-pointer hover:text-blue-600" (click)="onPatientNameClick(appt.patientId)">
                      {{ appt.patientName }}
                      <span class="block text-[10px] text-slate-500 font-normal">{{ appt.patientPhone }}</span>
                    </td>
                    <td class="p-3 font-medium text-slate-600">
                      {{ getChairLabel(appt.chairId) }}
                    </td>
                    <td class="p-3 text-slate-600">
                      {{ appt.reason }}
                    </td>
                    <td class="p-3 text-center">
                      <span
                        class="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase border"
                        [class.bg-emerald-50]="appt.status === 'arrive'"
                        [class.text-emerald-700]="appt.status === 'arrive'"
                        [class.border-emerald-200]="appt.status === 'arrive'"
                        [class.bg-blue-50]="appt.status === 'confirme'"
                        [class.text-blue-700]="appt.status === 'confirme'"
                        [class.border-blue-200]="appt.status === 'confirme'"
                        [class.bg-purple-50]="appt.status === 'en_consultation'"
                        [class.text-purple-700]="appt.status === 'en_consultation'"
                        [class.border-purple-200]="appt.status === 'en_consultation'"
                        [class.bg-slate-100]="appt.status === 'prevu'"
                        [class.text-slate-600]="appt.status === 'prevu'"
                        [class.border-slate-200]="appt.status === 'prevu'">
                        {{ appt.status }}
                      </span>
                    </td>
                    <td class="p-3 text-center">
                      <div class="flex items-center justify-center gap-1">
                        @if (appt.status !== 'arrive' && appt.status !== 'en_consultation' && appt.status !== 'termine') {
                          <button
                            type="button"
                            (click)="updateApptStatus(appt.id, 'arrive')"
                            class="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded text-[10px] font-bold transition-all cursor-pointer"
                            title="Marquer arrivé en salle d'attente">
                            Arrivé
                          </button>
                        }
                        @if (appt.status === 'arrive') {
                          <button
                            type="button"
                            (click)="updateApptStatus(appt.id, 'en_consultation')"
                            class="px-2 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded text-[10px] font-bold transition-all cursor-pointer"
                            title="Prendre en consultation">
                            En Chair
                          </button>
                        }
                        @if (appt.status === 'en_consultation') {
                          <button
                            type="button"
                            (click)="updateApptStatus(appt.id, 'termine')"
                            class="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded text-[10px] font-bold transition-all cursor-pointer"
                            title="Terminer la séance">
                            Terminer
                          </button>
                        }
                        <button
                          type="button"
                          (click)="onPatientNameClick(appt.patientId)"
                          class="p-1 text-slate-400 hover:text-blue-600 rounded transition-colors cursor-pointer"
                          title="Consulter dossier">
                          <mat-icon class="text-sm">folder_open</mat-icon>
                        </button>
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="6" class="p-6 text-center text-slate-400 italic">
                      Aucun rendez-vous programmé pour aujourd'hui.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- Recent Patients Sidebar (1 Col) -->
        <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col">
          <div class="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <h3 class="text-base font-bold text-slate-900 flex items-center gap-2">
              <mat-icon class="text-blue-600">recent_actors</mat-icon>
              Derniers Patients
            </h3>
            <button
              type="button"
              (click)="navTo.emit('patients')"
              class="text-xs text-blue-600 hover:text-blue-700 font-semibold cursor-pointer">
              Tous ({{ service.totalPatients() }})
            </button>
          </div>

          <div class="space-y-2.5 flex-1 overflow-y-auto max-h-[380px] pr-1">
            @for (p of service.patients().slice(0, 5); track p.id) {
              <div
                (click)="selectPatient.emit(p)"
                class="p-3 rounded-lg bg-slate-50 border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/30 cursor-pointer transition-all flex items-center justify-between group">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-full bg-blue-100 border border-blue-200 overflow-hidden flex items-center justify-center text-blue-700 font-bold text-xs shrink-0">
                    @if (p.photoUrl) {
                      <img [src]="p.photoUrl" class="w-full h-full object-cover" alt="patient photo" />
                    } @else {
                      {{ p.firstName[0] }}{{ p.lastName[0] }}
                    }
                  </div>
                  <div>
                    <h4 class="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                      {{ p.firstName }} {{ p.lastName }}
                    </h4>
                    <p class="text-[10px] text-slate-500">
                      {{ p.patientNumber }} • {{ p.phone }}
                    </p>
                  </div>
                </div>

                <div class="text-right">
                  <span class="text-[10px] px-2 py-0.5 rounded font-semibold bg-slate-200 text-slate-700">
                    {{ p.dentitionType === 'pediatric' ? 'Enfant' : 'Adulte' }}
                  </span>
                  @if (p.balance > 0) {
                    <span class="block text-[10px] text-amber-700 font-bold mt-1">
                      Solde: {{ p.balance }} DH
                    </span>
                  }
                </div>
              </div>
            } @empty {
              <div class="p-6 text-center text-slate-400 italic text-xs">
                Aucun patient enregistré.
              </div>
            }
          </div>
        </div>

      </div>

    </div>
  `
})
export class DashboardComponent {
  service = inject(DentalDataService);

  quickPatientClick = output<void>();
  quickAppointmentClick = output<void>();
  selectPatient = output<Patient>();
  navTo = output<string>();

  todayFormatted = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  // KPI Computations for Appointments
  readonly todayAppointmentsCount = computed(() => this.service.todayAppointments().length);
  readonly todayArrivedCount = computed(() => this.service.todayAppointments().filter(a => a.status === 'arrive').length);
  readonly todayInConsultationCount = computed(() => this.service.todayAppointments().filter(a => a.status === 'en_consultation').length);
  readonly todayScheduledCount = computed(() => this.service.todayAppointments().filter(a => a.status === 'prevu' || a.status === 'confirme').length);

  // KPI Computations for Patients
  readonly activePatientsCount = computed(() => this.service.totalPatients());
  readonly adultPatientsCount = computed(() => this.service.patients().filter(p => p.status === 'actif' && p.dentitionType !== 'pediatric').length);
  readonly pediatricPatientsCount = computed(() => this.service.patients().filter(p => p.status === 'actif' && p.dentitionType === 'pediatric').length);

  // Financial Computations
  readonly debtorPatientsCount = computed(() => this.service.patients().filter(p => p.balance > 0).length);
  
  readonly todayTransactionsCount = computed(() => {
    const today = new Date().toISOString().split('T')[0];
    return this.service.cashTransactions().filter(t => t.date === today && t.type === 'recette').length;
  });

  readonly monthlyNetRevenue = computed(() => {
    return Math.max(0, this.service.monthlyRevenue() - this.service.monthlyExpenses());
  });

  readonly currentMonthName = computed(() => {
    return new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  });

  getChairLabel(chairId: string): string {
    const chair = this.service.clinicSettings().chairs.find(c => c.id === chairId);
    return chair ? chair.name : 'Fauteuil 1';
  }

  onPatientNameClick(patientId: string) {
    const p = this.service.patients().find(pat => pat.id === patientId);
    if (p) {
      this.selectPatient.emit(p);
    }
  }

  updateApptStatus(apptId: string, status: 'prevu' | 'confirme' | 'arrive' | 'en_consultation' | 'termine' | 'annule') {
    this.service.appointments.update(list =>
      list.map(a => a.id === apptId ? { ...a, status } : a)
    );
  }
}

