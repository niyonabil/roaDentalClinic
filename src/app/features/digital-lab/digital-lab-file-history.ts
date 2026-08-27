import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LabCaseFile } from '../../core/models/dental.types';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';

@Component({
  selector: 'app-digital-lab-file-history',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="space-y-3">
      <h3 class="text-sm font-bold text-slate-700">Historique des fichiers</h3>
      <div class="space-y-2">
        @for (file of files(); track file.id) {
          <div class="p-3 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between">
            <div class="flex items-center gap-3">
              <mat-icon class="text-slate-400">description</mat-icon>
              <div>
                <p class="text-sm font-semibold text-slate-900">{{ file.name }}</p>
                <p class="text-xs text-slate-500">{{ file.uploadDate | date:'short' }} - {{ file.uploadedBy }}</p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <span class="px-2 py-0.5 rounded text-[10px] font-bold" 
                    [class.bg-blue-100]="file.version === 'V1'" [class.text-blue-800]="file.version === 'V1'"
                    [class.bg-purple-100]="file.version === 'V2'" [class.text-purple-800]="file.version === 'V2'"
                    [class.bg-emerald-100]="file.version === 'FINAL'" [class.text-emerald-800]="file.version === 'FINAL'">
                {{ file.version }}
              </span>
            </div>
          </div>
          @if (file.notes) {
            <p class="text-xs text-slate-600 px-3 pl-10 italic">{{ file.notes }}</p>
          }
        }
      </div>
    </div>
  `
})
export class DigitalLabFileHistoryComponent {
  @Input({ required: true }) files!: () => LabCaseFile[];
  service = inject(DentalDataService);
}
