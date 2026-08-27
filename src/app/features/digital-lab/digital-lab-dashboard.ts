import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DentalDataService } from '../../core/services/dental-data.service';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-digital-lab-dashboard',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <!-- Top Overview Header -->
    <div
      [class.bg-white]="service.themeMode() === 'light-medical'"
      [class.border-slate-200]="service.themeMode() === 'light-medical'"
      [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
      [class.border-slate-800]="service.themeMode() === 'dark-medical'"
      class="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl border shadow-xs">
      <div>
        <h2
          [class.text-slate-900]="service.themeMode() === 'light-medical'"
          [class.text-white]="service.themeMode() === 'dark-medical'"
          class="text-base font-bold flex items-center gap-2">
          <mat-icon class="text-teal-600">biotech</mat-icon>
          Laboratoire Numérique & Prothèse Dentaire (CAD/CAM)
        </h2>
        <p
          [class.text-slate-500]="service.themeMode() === 'light-medical'"
          [class.text-slate-400]="service.themeMode() === 'dark-medical'"
          class="text-xs mt-1">
          Gérez le cycle réel complet de vos travaux de prothèse : de la numérisation STL/3D aux phases d'usinage, de frittage et de contrôle qualité clinique.
        </p>
      </div>
    </div>

    <!-- KPI Grid -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
      <div class="p-4 rounded-xl border border-slate-200 bg-white">
        <h3 class="text-xs font-bold text-slate-500 uppercase">Cas en cours</h3>
        <p class="text-3xl font-bold mt-2">{{ activeCases() }}</p>
      </div>
      <div class="p-4 rounded-xl border border-slate-200 bg-white">
        <h3 class="text-xs font-bold text-slate-500 uppercase">Taux de reprise</h3>
        <p class="text-3xl font-bold mt-2">{{ remakeRate() | number:'1.0-1' }}%</p>
      </div>
      <div class="p-4 rounded-xl border border-slate-200 bg-white">
        <h3 class="text-xs font-bold text-slate-500 uppercase">Bénéfice moyen / cas</h3>
        <p class="text-3xl font-bold mt-2">{{ averageProfit() | currency:'EUR':'symbol' }}</p>
      </div>
    </div>
  `
})
export class DigitalLabDashboardComponent {
  service = inject(DentalDataService);

  readonly cases = this.service.labCases;

  readonly activeCases = computed(() => 
    this.cases().filter(c => !['livre', 'rejete'].includes(c.status)).length
  );

  readonly remakeRate = computed(() => {
    const total = this.cases().length;
    if (total === 0) return 0;
    const remakes = this.cases().filter(c => c.revisions.length > 0 || c.status === 'a_retoucher').length;
    return (remakes / total) * 100;
  });

  readonly averageProfit = computed(() => {
    const total = this.cases().length;
    if (total === 0) return 0;
    const totalProfit = this.cases().reduce((sum, c) => sum + (c.patientCharge - c.cost), 0);
    return totalProfit / total;
  });
}
