import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DentalDataService } from '../../core/services/dental-data.service';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-digital-lab-queue',
  standalone: true,
  imports: [CommonModule, MatIconModule, FormsModule],
  template: `
    <div class="space-y-4">
      <!-- Filters & Header Row -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-bold">
        <!-- Search field -->
        <div class="relative flex-1 max-w-sm">
          <mat-icon class="absolute left-3 top-2.5 text-slate-400 text-sm">search</mat-icon>
          <input
            type="text"
            placeholder="Rechercher par patient, praticien ou numéro..."
            [class.bg-white]="service.themeMode() === 'light-medical'"
            [class.border-slate-200]="service.themeMode() === 'light-medical'"
            [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
            [class.border-slate-800]="service.themeMode() === 'dark-medical'"
            class="w-full pl-9 pr-4 py-2.5 rounded-xl border focus:outline-none text-xs font-semibold" />
        </div>
      </div>
      <!-- Case list goes here -->
    </div>
  `
})
export class DigitalLabQueueComponent {
  service = inject(DentalDataService);
}
