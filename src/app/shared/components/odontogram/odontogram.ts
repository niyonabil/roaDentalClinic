import { Component, input, output, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { ToothData, ToothCondition, ToothSurface } from '../../../core/models/dental.types';

@Component({
  selector: 'app-odontogram',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="bg-white text-slate-800 rounded-xl p-6 shadow-xs border border-slate-200">
      <!-- Header / Controls -->
      <div class="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
        <div>
          <h3 class="text-lg font-bold flex items-center gap-2 text-slate-900">
            <mat-icon class="text-blue-600">medical_information</mat-icon>
            Odontogramme Interactif (Dentition {{ mode() === 'adult' ? 'Adulte' : 'Pédiatrique' }})
          </h3>
          <p class="text-xs text-slate-500 mt-0.5">
            Cliquez sur une dent ou une surface pour définir l'état ou consulter l'historique
          </p>
        </div>

        <!-- Mode selector & Legend -->
        <div class="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
          <button
            type="button"
            (click)="setMode('adult')"
            [class.bg-blue-600]="mode() === 'adult'"
            [class.text-white]="mode() === 'adult'"
            [class.text-slate-600]="mode() !== 'adult'"
            class="px-3 py-1.5 rounded-md text-xs font-semibold transition-all">
            Adulte (Permanente)
          </button>
          <button
            type="button"
            (click)="setMode('pediatric')"
            [class.bg-blue-600]="mode() === 'pediatric'"
            [class.text-white]="mode() === 'pediatric'"
            [class.text-slate-600]="mode() !== 'pediatric'"
            class="px-3 py-1.5 rounded-md text-xs font-semibold transition-all">
            Enfant (Temporaire)
          </button>
        </div>
      </div>

      <!-- Color Legend -->
      <div class="flex flex-wrap items-center gap-3 mb-6 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-700">
        <span class="font-semibold text-slate-500 mr-1">Légende :</span>
        <div class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-emerald-500"></span> <span>Saine</span></div>
        <div class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-red-500"></span> <span>Carie</span></div>
        <div class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-blue-500"></span> <span>Plombage/Composite</span></div>
        <div class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-amber-400"></span> <span>Couronne</span></div>
        <div class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-purple-500"></span> <span>Soin Endodontique</span></div>
        <div class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-orange-500"></span> <span>Extraction Prévue</span></div>
        <div class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-slate-600"></span> <span>Dent Extraite</span></div>
        <div class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-teal-500"></span> <span>Implant</span></div>
      </div>

      <!-- TEETH CANVAS GRID -->
      <div class="overflow-x-auto pb-4">
        @if (mode() === 'adult') {
          <!-- ADULT DENTITION -->
          <div class="min-w-[800px] flex flex-col gap-8">
            <!-- Upper Jaw (Maxillaire) -->
            <div>
              <div class="text-center text-xs font-bold uppercase tracking-wider text-blue-600 mb-3">
                MAXILLAIRE SUPÉRIEUR (Secteur 1 | Secteur 2)
              </div>
              <div class="flex justify-center items-center gap-2">
                <!-- Sector 1: 18 -> 11 -->
                <div class="flex gap-1.5">
                  @for (num of upperRightAdult; track num) {
                    <ng-container *ngTemplateOutlet="toothCard; context: { $implicit: num }"></ng-container>
                  }
                </div>
                <div class="w-0.5 h-16 bg-blue-200 mx-2"></div>
                <!-- Sector 2: 21 -> 28 -->
                <div class="flex gap-1.5">
                  @for (num of upperLeftAdult; track num) {
                    <ng-container *ngTemplateOutlet="toothCard; context: { $implicit: num }"></ng-container>
                  }
                </div>
              </div>
            </div>

            <!-- Jaw divider -->
            <div class="flex items-center justify-center gap-4 text-xs font-semibold text-slate-400">
              <span class="h-px bg-slate-200 flex-1"></span>
              <span>LIGNE D'OCCLUSION</span>
              <span class="h-px bg-slate-200 flex-1"></span>
            </div>

            <!-- Lower Jaw (Mandibule) -->
            <div>
              <div class="flex justify-center items-center gap-2 mb-3">
                <!-- Sector 4: 48 -> 41 -->
                <div class="flex gap-1.5">
                  @for (num of lowerRightAdult; track num) {
                    <ng-container *ngTemplateOutlet="toothCard; context: { $implicit: num }"></ng-container>
                  }
                </div>
                <div class="w-0.5 h-16 bg-blue-200 mx-2"></div>
                <!-- Sector 3: 31 -> 38 -->
                <div class="flex gap-1.5">
                  @for (num of lowerLeftAdult; track num) {
                    <ng-container *ngTemplateOutlet="toothCard; context: { $implicit: num }"></ng-container>
                  }
                </div>
              </div>
              <div class="text-center text-xs font-bold uppercase tracking-wider text-blue-600">
                MANDIBULE INFÉRIEURE (Secteur 4 | Secteur 3)
              </div>
            </div>
          </div>
        } @else {
          <!-- PEDIATRIC DENTITION -->
          <div class="min-w-[600px] flex flex-col gap-8">
            <!-- Upper Jaw (Pédiatrique) -->
            <div>
              <div class="text-center text-xs font-bold uppercase tracking-wider text-blue-600 mb-3">
                MAXILLAIRE PÉDIATRIQUE (Secteur 5 | Secteur 6)
              </div>
              <div class="flex justify-center items-center gap-2">
                <div class="flex gap-2">
                  @for (num of upperRightPediatric; track num) {
                    <ng-container *ngTemplateOutlet="toothCard; context: { $implicit: num }"></ng-container>
                  }
                </div>
                <div class="w-0.5 h-16 bg-blue-200 mx-2"></div>
                <div class="flex gap-2">
                  @for (num of upperLeftPediatric; track num) {
                    <ng-container *ngTemplateOutlet="toothCard; context: { $implicit: num }"></ng-container>
                  }
                </div>
              </div>
            </div>

            <!-- Lower Jaw (Pédiatrique) -->
            <div>
              <div class="flex justify-center items-center gap-2 mb-3">
                <div class="flex gap-2">
                  @for (num of lowerRightPediatric; track num) {
                    <ng-container *ngTemplateOutlet="toothCard; context: { $implicit: num }"></ng-container>
                  }
                </div>
                <div class="w-0.5 h-16 bg-blue-200 mx-2"></div>
                <div class="flex gap-2">
                  @for (num of lowerLeftPediatric; track num) {
                    <ng-container *ngTemplateOutlet="toothCard; context: { $implicit: num }"></ng-container>
                  }
                </div>
              </div>
              <div class="text-center text-xs font-bold uppercase tracking-wider text-blue-600">
                MANDIBULE PÉDIATRIQUE (Secteur 8 | Secteur 7)
              </div>
            </div>
          </div>
        }
      </div>

      <!-- TOOTH CARD TEMPLATE -->
      <ng-template #toothCard let-num>
        @let t = teethData()[num];
        <div
          (click)="onToothClick(num)"
          class="group relative flex flex-col items-center bg-slate-50 p-2 rounded-xl border border-slate-200 hover:border-blue-400 cursor-pointer transition-all hover:scale-105 hover:z-10 shadow-xs">
          <!-- Tooth FDI Number Badge -->
          <span class="text-[11px] font-bold text-slate-700 group-hover:text-blue-600 mb-1.5">
            {{ num }}
          </span>

          <!-- 5-Surface Anatomical Diagram (SVG) -->
          <div class="relative w-10 h-10">
            <svg viewBox="0 0 40 40" class="w-full h-full drop-shadow-xs">
              <!-- Top surface (V/L depending on arch) -->
              <polygon
                points="5,5 35,5 28,12 12,12"
                [attr.fill]="getSurfaceColor(t, 'V')"
                stroke="#cbd5e1"
                stroke-width="1.5"
                class="transition-colors hover:opacity-80" />
              <!-- Bottom surface -->
              <polygon
                points="5,35 35,35 28,28 12,28"
                [attr.fill]="getSurfaceColor(t, 'L')"
                stroke="#cbd5e1"
                stroke-width="1.5"
                class="transition-colors hover:opacity-80" />
              <!-- Left surface (Mesial) -->
              <polygon
                points="5,5 12,12 12,28 5,35"
                [attr.fill]="getSurfaceColor(t, 'M')"
                stroke="#cbd5e1"
                stroke-width="1.5"
                class="transition-colors hover:opacity-80" />
              <!-- Right surface (Distal) -->
              <polygon
                points="35,5 28,12 28,28 35,35"
                [attr.fill]="getSurfaceColor(t, 'D')"
                stroke="#cbd5e1"
                stroke-width="1.5"
                class="transition-colors hover:opacity-80" />
              <!-- Center surface (Occlusal / Incisal) -->
              <rect
                x="12"
                y="12"
                width="16"
                height="16"
                [attr.fill]="getSurfaceColor(t, 'O')"
                stroke="#cbd5e1"
                stroke-width="1.5"
                class="transition-colors hover:opacity-80" />
            </svg>

            @if (t?.overallCondition === 'dent_extraite') {
              <div class="absolute inset-0 flex items-center justify-center text-red-600 font-black text-xl">
                ✕
              </div>
            } @else if (t?.overallCondition === 'implant') {
              <div class="absolute inset-0 flex items-center justify-center text-teal-600 font-bold text-xs">
                IMP
              </div>
            }
          </div>

          <!-- Overall Condition Label -->
          <span
            class="text-[9px] font-semibold mt-1 px-1 rounded truncate max-w-[48px]"
            [style.color]="getConditionColor(t?.overallCondition || 'saine')">
            {{ getShortConditionName(t?.overallCondition || 'saine') }}
          </span>
        </div>
      </ng-template>
    </div>
  `
})
export class OdontogramComponent implements OnInit {
  teethData = input.required<Record<number, ToothData>>();
  dentistMode = input<'adult' | 'pediatric'>('adult');

  toothSelected = output<number>();

  mode = signal<'adult' | 'pediatric'>('adult');

  // Adult FDI Tooth Codes
  upperRightAdult = [18, 17, 16, 15, 14, 13, 12, 11];
  upperLeftAdult = [21, 22, 23, 24, 25, 26, 27, 28];
  lowerRightAdult = [48, 47, 46, 45, 44, 43, 42, 41];
  lowerLeftAdult = [31, 32, 33, 34, 35, 36, 37, 38];

  // Pediatric FDI Tooth Codes
  upperRightPediatric = [55, 54, 53, 52, 51];
  upperLeftPediatric = [61, 62, 63, 64, 65];
  lowerRightPediatric = [85, 84, 83, 82, 81];
  lowerLeftPediatric = [71, 72, 73, 74, 75];

  ngOnInit() {
    this.mode.set(this.dentistMode());
  }

  setMode(m: 'adult' | 'pediatric') {
    this.mode.set(m);
  }

  onToothClick(toothNum: number) {
    this.toothSelected.emit(toothNum);
  }

  getSurfaceColor(t: ToothData | undefined, surface: ToothSurface): string {
    if (!t) return '#0f172a'; // Default slate-900
    const surfaceCond = t.surfaces?.[surface] || t.overallCondition || 'saine';
    return this.getConditionHexColor(surfaceCond);
  }

  getConditionHexColor(cond: ToothCondition): string {
    switch (cond) {
      case 'carie': return '#ef4444'; // Red
      case 'plombage': return '#3b82f6'; // Blue
      case 'couronne': return '#fbbf24'; // Yellow
      case 'endo': return '#a855f7'; // Purple
      case 'extraction_prevue': return '#f97316'; // Orange
      case 'dent_extraite': return '#475569'; // Dark Slate
      case 'implant': return '#2dd4bf'; // Teal
      case 'fracture': return '#ec4899'; // Pink
      case 'bridge': return '#6366f1'; // Indigo
      case 'saine': default: return '#10b981'; // Emerald
    }
  }

  getConditionColor(cond: ToothCondition): string {
    return this.getConditionHexColor(cond);
  }

  getShortConditionName(cond: ToothCondition): string {
    switch (cond) {
      case 'carie': return 'Carie';
      case 'plombage': return 'Plomb';
      case 'couronne': return 'Couronne';
      case 'endo': return 'Endo';
      case 'extraction_prevue': return 'Extr. P.';
      case 'dent_extraite': return 'Extraite';
      case 'implant': return 'Implant';
      case 'fracture': return 'Fracture';
      case 'bridge': return 'Bridge';
      case 'saine': default: return 'Saine';
    }
  }
}
