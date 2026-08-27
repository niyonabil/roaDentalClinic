import { Component, input, output, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ToothData, ToothCondition, ToothSurface } from '../../../core/models/dental.types';
import { DentalDataService } from '../../../core/services/dental-data.service';

@Component({
  selector: 'app-tooth-detail-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div
      (click)="closeModal.emit()"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div
        (click)="$event.stopPropagation()"
        class="bg-white border border-slate-200 text-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative overflow-hidden max-h-[90vh] flex flex-col">
        
        <!-- Header -->
        <div class="flex items-center justify-between border-b border-slate-100 pb-4 mb-4 shrink-0">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center font-bold text-xl shadow-xs">
              {{ toothNumber() }}
            </div>
            <div>
              <h3 class="text-base font-bold text-slate-900 flex items-center gap-2">
                Fiche Clinique — Dent N° {{ toothNumber() }}
                @if (toothData()?.isPrimary) {
                  <span class="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full font-semibold">
                    Temporaire (Dent de lait)
                  </span>
                } @else {
                  <span class="text-[10px] bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full font-semibold">
                    Permanente (Adulte)
                  </span>
                }
              </h3>
              <p class="text-xs text-slate-500 mt-0.5">Diagnostic anatomique, surfaces & actes recommandés</p>
            </div>
          </div>

          <button
            type="button"
            (click)="closeModal.emit()"
            class="text-slate-400 hover:text-slate-700 p-2 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer">
            <mat-icon>close</mat-icon>
          </button>
        </div>

        <div class="overflow-y-auto pr-1 space-y-5 flex-1">
          <!-- Overall Condition Selection -->
          <div>
            <span class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              État global de la dent
            </span>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
              @for (cond of availableConditions; track cond.value) {
                <button
                  type="button"
                  (click)="setOverallCondition(cond.value)"
                  [class.ring-2]="selectedCondition() === cond.value"
                  [class.ring-blue-600]="selectedCondition() === cond.value"
                  [class.bg-blue-50]="selectedCondition() === cond.value"
                  [class.border-blue-300]="selectedCondition() === cond.value"
                  class="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-slate-300 text-left transition-all cursor-pointer">
                  <span class="w-3.5 h-3.5 rounded-full shrink-0" [style.background-color]="cond.color"></span>
                  <span class="text-xs font-semibold text-slate-800">{{ cond.label }}</span>
                </button>
              }
            </div>
          </div>

          <!-- Surface Level Markings -->
          <div class="bg-slate-50/80 p-4 rounded-xl border border-slate-200">
            <div class="flex items-center justify-between mb-2">
              <span class="text-xs font-bold uppercase tracking-wider text-slate-600">
                Statut par Surface Anatomique
              </span>
              <span class="text-[11px] text-slate-400">V=Vestibulaire, M=Mésiale, O=Occlusale, D=Distale, L=Linguale</span>
            </div>
            <div class="grid grid-cols-5 gap-2 text-center">
              @for (surf of surfacesList; track surf.key) {
                <div class="bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
                  <span class="block text-xs font-bold text-blue-700 mb-1.5">{{ surf.label }}</span>
                  <select
                    [(ngModel)]="surfaceMap[surf.key]"
                    class="w-full text-[11px] bg-slate-50 border border-slate-200 rounded-lg px-1 py-1 text-slate-800 focus:outline-none focus:border-blue-600 font-medium cursor-pointer">
                    <option value="saine">Saine</option>
                    <option value="carie">Carie</option>
                    <option value="plombage">Obturation</option>
                    <option value="couronne">Couronne</option>
                    <option value="endo">Endo</option>
                    <option value="fracture">Fracture</option>
                  </select>
                </div>
              }
            </div>
          </div>

          <!-- Diagnostic Notes -->
          <div>
            <span class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Observations Cliniques & Diagnostics
            </span>
            <textarea
              [(ngModel)]="noteText"
              rows="2"
              placeholder="Ex: Carie profonde avec hypersensibilité au froid, test de vitalité positif, détartrage sous-gingival requis..."
              class="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600">
            </textarea>
          </div>

          <!-- Per-tooth History Timeline -->
          <div>
            <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center justify-between">
              <span>Historique des Soins Antérieurs (Dent {{ toothNumber() }})</span>
              <span class="text-[10px] text-blue-600 font-semibold bg-blue-50 px-2 py-0.5 rounded">
                {{ toothData()?.history?.length || 0 }} acte(s)
              </span>
            </h4>
            <div class="max-h-36 overflow-y-auto space-y-2 pr-1">
              @if (toothData()?.history?.length) {
                @for (evt of toothData()!.history; track evt.id) {
                  <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs flex justify-between items-center">
                    <div>
                      <span class="font-bold text-blue-700 mr-2">{{ evt.type }}</span>
                      <span class="text-slate-700">{{ evt.description }}</span>
                      <span class="block text-[10px] text-slate-500 mt-0.5">Par {{ evt.practitionerName }}</span>
                    </div>
                    <span class="text-[10px] text-slate-600 bg-white px-2 py-1 rounded-lg border border-slate-200 font-mono">
                      {{ evt.date }}
                    </span>
                  </div>
                }
              } @else {
                <div class="text-xs text-slate-400 italic p-3 bg-slate-50 rounded-xl border border-slate-100 text-center">
                  Aucun antécédent ou intervention enregistrée sur cette dent.
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Footer Actions -->
        <div class="flex items-center justify-end gap-3 pt-4 mt-4 border-t border-slate-100 shrink-0">
          <button
            type="button"
            (click)="closeModal.emit()"
            class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer">
            Fermer
          </button>
          <button
            type="button"
            (click)="saveChanges()"
            class="px-5 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20 transition-all flex items-center gap-1.5 cursor-pointer">
            <mat-icon class="text-base">save</mat-icon>
            Enregistrer Diagnostic Dentaire
          </button>
        </div>

      </div>
    </div>
  `
})
export class ToothDetailModalComponent implements OnInit {
  private dentalService = inject(DentalDataService);

  patientId = input.required<string>();
  toothNumber = input.required<number>();
  toothData = input<ToothData>();

  closeModal = output<void>();

  selectedCondition = signal<ToothCondition>('saine');
  noteText = '';

  surfaceMap: Record<ToothSurface, ToothCondition> = {
    M: 'saine',
    D: 'saine',
    V: 'saine',
    L: 'saine',
    O: 'saine'
  };

  surfacesList: { key: ToothSurface; label: string }[] = [
    { key: 'V', label: 'V' },
    { key: 'M', label: 'M' },
    { key: 'O', label: 'O' },
    { key: 'D', label: 'D' },
    { key: 'L', label: 'L' }
  ];

  availableConditions: { value: ToothCondition; label: string; color: string }[] = [
    { value: 'saine', label: 'Saine', color: '#10b981' },
    { value: 'carie', label: 'Carie', color: '#ef4444' },
    { value: 'plombage', label: 'Obturation / Composite', color: '#3b82f6' },
    { value: 'couronne', label: 'Couronne', color: '#fbbf24' },
    { value: 'endo', label: 'Traitement Endo', color: '#a855f7' },
    { value: 'extraction_prevue', label: 'Extraction prévue', color: '#f97316' },
    { value: 'dent_extraite', label: 'Dent extraite', color: '#475569' },
    { value: 'implant', label: 'Implant', color: '#2dd4bf' },
    { value: 'fracture', label: 'Fracture coronaire', color: '#ec4899' },
    { value: 'bridge', label: 'Bridge', color: '#6366f1' }
  ];

  ngOnInit() {
    const td = this.toothData();
    if (td) {
      this.selectedCondition.set(td.overallCondition);
      this.noteText = td.notes || '';
      if (td.surfaces) {
        this.surfaceMap = { ...td.surfaces };
      }
    }
  }

  setOverallCondition(cond: ToothCondition) {
    this.selectedCondition.set(cond);
  }

  saveChanges() {
    const tNum = this.toothNumber();
    const cond = this.selectedCondition();

    this.dentalService.updateToothCondition(
      this.patientId(),
      tNum,
      cond,
      undefined,
      this.noteText
    );

    // Save individual surfaces
    Object.keys(this.surfaceMap).forEach((surfKey) => {
      const surface = surfKey as ToothSurface;
      const sCond = this.surfaceMap[surface];
      if (sCond) {
        this.dentalService.updateToothCondition(
          this.patientId(),
          tNum,
          sCond,
          surface
        );
      }
    });

    this.closeModal.emit();
  }
}

