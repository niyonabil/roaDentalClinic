import { Component, input, output, signal, inject, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';
import { DentalAct, NoteHonoraire, Consultation, NoteHonoraireLine } from '../../core/models/dental.types';
import { numberToFrenchWords } from '../../core/utils/number-to-words';

interface ActItem {
  actCode: string;
  actName: string;
  toothNumber?: number;
  price: number;
  tempId: string;
  consultationId: string;
  date: string;
  selected: boolean;
  isAlreadyAssociated?: boolean;
  associatedReference?: string;
}

interface NoteLineItem extends NoteHonoraireLine {
  sourceConsultationId?: string;
  sourceTempId?: string;
  isNew?: boolean;
}

@Component({
  selector: 'app-note-honoraire-creator',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in overflow-y-auto" id="note-creator-modal">
      <div class="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl relative my-8 font-sans max-h-[90vh] overflow-y-auto border border-slate-200">
        <button
          id="btn-close-note-creator"
          (click)="closeModal.emit()"
          class="absolute top-6 right-6 p-2 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-full transition-colors cursor-pointer"
          title="Fermer">
          <mat-icon class="text-sm">close</mat-icon>
        </button>
        
        <div class="flex items-center gap-3 mb-4">
          <div class="w-10 h-10 rounded-xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center font-bold">
            <mat-icon>assignment</mat-icon>
          </div>
          <div>
            <h2 class="text-xl font-bold text-slate-900">Nouvelle Note d'Honoraires</h2>
            <p class="text-xs text-slate-500">Patient(e) : <strong class="text-slate-800">{{ patientName() }}</strong></p>
          </div>
        </div>

        <!-- Mode Selector -->
        <div class="flex items-center gap-2 mb-6 border-b border-slate-200 pb-3">
          <button
            type="button"
            id="tab-note-auto-mode"
            (click)="creationMode.set('automatique')"
            class="px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2"
            [class.bg-indigo-600]="creationMode() === 'automatique'"
            [class.text-white]="creationMode() === 'automatique'"
            [class.bg-slate-100]="creationMode() !== 'automatique'"
            [class.text-slate-600]="creationMode() !== 'automatique'">
            <mat-icon class="text-sm">auto_mode</mat-icon>
            Mode Automatique (Actes du Dossier Patient)
          </button>
          <button
            type="button"
            id="tab-note-manual-mode"
            (click)="creationMode.set('manuel')"
            class="px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2"
            [class.bg-indigo-600]="creationMode() === 'manuel'"
            [class.text-white]="creationMode() === 'manuel'"
            [class.bg-slate-100]="creationMode() !== 'manuel'"
            [class.text-slate-600]="creationMode() !== 'manuel'">
            <mat-icon class="text-sm">edit_note</mat-icon>
            Mode Manuel (Nomenclature & Personnalisé)
          </button>
        </div>

        @if (duplicateWarningRef()) {
          <div class="mb-5 p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-xs text-amber-900 animate-fade-in">
            <div class="flex items-center gap-3">
              <mat-icon class="text-amber-600">warning</mat-icon>
              <div>
                <p class="font-bold">Attention : Acte déjà présent sur un document</p>
                <p class="text-amber-700">Cet acte clinique est déjà associé au document <b class="font-mono">{{ duplicateWarningRef() }}</b>.</p>
              </div>
            </div>
            <button type="button" (click)="duplicateWarningRef.set(null)" class="px-3 py-1 bg-amber-200 hover:bg-amber-300 font-bold rounded-lg text-amber-900 cursor-pointer">
              Fermer
            </button>
          </div>
        }

        <div class="mb-6">
          @if (creationMode() === 'automatique') {
            <div class="space-y-3">
              <div class="flex items-center justify-between border-b border-slate-100 pb-2">
                <div class="flex items-center gap-2">
                  <h3 class="text-xs font-bold text-slate-800 uppercase tracking-wide">Actes Cliniques Réalisés</h3>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                    {{ availableActsCount() }} disponible(s)
                  </span>
                </div>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    (click)="selectAllAvailableActs()"
                    [disabled]="availableActsCount() === 0"
                    class="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 disabled:text-slate-400 cursor-pointer disabled:cursor-not-allowed">
                    Tout sélectionner
                  </button>
                  <span class="text-slate-300">|</span>
                  <button
                    type="button"
                    (click)="deselectAllActs()"
                    class="text-[11px] font-bold text-slate-500 hover:text-slate-700 cursor-pointer">
                    Tout désélectionner
                  </button>
                </div>
              </div>

              @if (allActs().length === 0) {
                <div class="p-6 bg-slate-50 rounded-xl border border-slate-200 text-center text-slate-500 text-xs">
                  <mat-icon class="text-slate-400 text-3xl mb-1">healing</mat-icon>
                  <p class="font-bold">Aucun acte clinique enregistré pour ce patient.</p>
                  <p class="text-[11px] text-slate-400 mt-1">Vous pouvez basculer en <b>Mode Manuel</b> pour ajouter des actes depuis la nomenclature.</p>
                </div>
              } @else {
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                  @for (act of allActs(); track act.tempId) {
                    <div
                      class="flex items-center justify-between p-3 rounded-xl border transition-all text-xs"
                      [class.bg-slate-100]="act.isAlreadyAssociated"
                      [class.border-slate-300]="act.isAlreadyAssociated"
                      [class.opacity-60]="act.isAlreadyAssociated"
                      [class.bg-indigo-50/40]="!act.isAlreadyAssociated && act.selected"
                      [class.border-indigo-300]="!act.isAlreadyAssociated && act.selected"
                      [class.bg-slate-50]="!act.isAlreadyAssociated && !act.selected"
                      [class.border-slate-200]="!act.isAlreadyAssociated && !act.selected">
                      <div class="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          [id]="'check-note-act-' + act.tempId"
                          [checked]="act.selected"
                          [disabled]="act.isAlreadyAssociated"
                          (change)="toggleAct(act.tempId)"
                          class="w-4 h-4 mt-0.5 text-indigo-600 rounded border-slate-300 cursor-pointer disabled:cursor-not-allowed">
                        <div>
                          <p class="font-bold text-slate-800">{{ act.actName }}</p>
                          <div class="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                            <span class="font-mono font-medium">{{ act.actCode }}</span>
                            @if (act.toothNumber) {
                              <span class="px-1.5 py-0.2 bg-slate-200 text-slate-700 rounded font-bold">Dent {{ act.toothNumber }}</span>
                            }
                            <span>{{ act.date }}</span>
                          </div>
                          @if (act.isAlreadyAssociated) {
                            <div class="mt-1 flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-md">
                              <mat-icon class="text-[12px] h-[12px] w-[12px]">info</mat-icon>
                              <span>Déjà sur : {{ act.associatedReference }}</span>
                            </div>
                          }
                        </div>
                      </div>
                      <div class="text-right pl-2 shrink-0">
                        <span class="font-bold font-mono text-indigo-600">{{ act.price }} DH</span>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          } @else {
            <div class="space-y-3">
              <div class="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 class="text-xs font-bold text-slate-800 uppercase tracking-wide">Ajout Manuel d'Honoraires</h3>
                <span class="text-[11px] text-slate-500">Recherchez ou créez une ligne personnalisée</span>
              </div>

              <div class="flex gap-2">
                <div class="relative flex-1">
                  <mat-icon class="absolute left-3 top-2.5 text-slate-400 text-sm">search</mat-icon>
                  <input
                    type="text"
                    id="input-note-act-search"
                    [(ngModel)]="actSearch"
                    placeholder="Rechercher par nom d'acte ou code..."
                    class="w-full text-xs border border-slate-200 rounded-xl pl-9 pr-3 py-2 bg-slate-50 focus:bg-white outline-none focus:border-indigo-500 transition-colors">
                </div>
                <button
                  type="button"
                  id="btn-note-add-custom-line"
                  (click)="addCustomLine()"
                  class="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                  <mat-icon class="text-xs">add</mat-icon>
                  Ligne libre
                </button>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                @for (act of filteredNomenclature(); track act.id) {
                  <div
                    class="flex items-center justify-between p-2.5 hover:bg-indigo-50 rounded-xl cursor-pointer border border-slate-200 hover:border-indigo-200 transition-colors bg-white shadow-2xs"
                    (click)="addNewAct(act)">
                    <div>
                      <p class="text-xs font-bold text-slate-800">{{ act.name }}</p>
                      <p class="text-[10px] text-slate-500 font-mono">{{ act.code }} - {{ act.category }}</p>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="text-xs font-bold font-mono text-slate-900">{{ act.clinicPrice || act.priceDefault || 0 }} DH</span>
                      <button type="button" class="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold">
                        + Ajouter
                      </button>
                    </div>
                  </div>
                }
              </div>
            </div>
          }
        </div>

        <div class="border-t border-slate-200 pt-4">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
              <mat-icon class="text-sm text-indigo-600">format_list_bulleted</mat-icon>
              Lignes de la Note d'Honoraires ({{ lines().length }})
            </h3>
            <span class="text-[11px] text-slate-500">Ajustez les désignations, dents et montants d'honoraires</span>
          </div>
          
          <table class="w-full text-left text-xs mb-4 border-collapse">
            <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] border-b border-slate-200">
              <tr>
                <th class="p-2.5">Désignation des actes professionnels</th>
                <th class="p-2.5 text-center w-20">Dent N°</th>
                <th class="p-2.5 text-right w-16">Qté</th>
                <th class="p-2.5 text-right w-28">Honoraires Unit. (DH)</th>
                <th class="p-2.5 text-right w-28">Total (DH)</th>
                <th class="p-2.5 text-center w-12">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (line of lines(); track line.id; let i = $index) {
                <tr class="hover:bg-slate-50/50">
                  <td class="p-2">
                    <input
                      type="text"
                      [(ngModel)]="line.description"
                      placeholder="Désignation du soin..."
                      class="w-full text-xs border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-indigo-500">
                  </td>
                  <td class="p-2 text-center">
                    <input
                      type="number"
                      [(ngModel)]="line.toothNumber"
                      placeholder="-"
                      class="w-16 text-center text-xs border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-indigo-500">
                  </td>
                  <td class="p-2 text-right">
                    <input
                      type="number"
                      [(ngModel)]="line.quantity"
                      (ngModelChange)="updateTotal(i)"
                      min="1"
                      class="w-14 text-right text-xs border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-indigo-500">
                  </td>
                  <td class="p-2 text-right">
                    <input
                      type="number"
                      [(ngModel)]="line.unitPrice"
                      (ngModelChange)="updateTotal(i)"
                      min="0"
                      class="w-24 text-right text-xs border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-indigo-500 font-mono">
                  </td>
                  <td class="p-2 text-right font-bold font-mono text-slate-900">
                    {{ line.total }} DH
                  </td>
                  <td class="p-2 text-center">
                    <button
                      type="button"
                      (click)="removeLine(i)"
                      class="p-1 text-rose-500 hover:bg-rose-50 rounded-md cursor-pointer"
                      title="Supprimer la ligne">
                      <mat-icon class="text-sm">delete</mat-icon>
                    </button>
                  </td>
                </tr>
              }
              @if (lines().length === 0) {
                <tr>
                  <td colspan="6" class="p-6 text-center text-slate-400 italic">
                    Aucune ligne sélectionnée. Cochez des actes ou ajoutez-en manuellement.
                  </td>
                </tr>
              }
            </tbody>
          </table>

          <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <p class="text-[11px] text-slate-500 uppercase tracking-wide font-bold mb-0.5">Arrêtée la présente note d'honoraires à la somme de :</p>
              <p class="text-xs font-bold text-indigo-950 uppercase">{{ amountInWords() }}</p>
            </div>
            <div class="text-right bg-white p-3 rounded-lg border border-slate-200 shadow-2xs w-full sm:w-60">
              <span class="text-xs text-slate-500 block">Total des Honoraires</span>
              <span class="text-xl font-black font-mono text-indigo-600">{{ grandTotal() }} DH</span>
            </div>
          </div>
        </div>
        
        <div class="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-200">
          <button
            type="button"
            (click)="closeModal.emit()"
            class="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 transition-colors cursor-pointer">
            Annuler
          </button>
          <button
            type="button"
            id="btn-save-note-honoraire"
            (click)="saveNote()"
            [disabled]="lines().length === 0"
            class="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
            <mat-icon class="text-sm">check_circle</mat-icon>
            Générer la Note d'Honoraires
          </button>
        </div>
      </div>
    </div>
  `
})
export class NoteHonoraireCreatorComponent implements OnInit {
  service = inject(DentalDataService);
  patientId = input.required<string>();
  patientName = input.required<string>();
  closeModal = output<void>();
  noteCreated = output<NoteHonoraire>();

  creationMode = signal<'automatique' | 'manuel'>('automatique');
  allActs = signal<ActItem[]>([]);
  actSearch = signal<string>('');
  lines = signal<NoteLineItem[]>([]);
  duplicateWarningRef = signal<string | null>(null);

  filteredNomenclature = computed(() => {
    const query = this.actSearch().toLowerCase().trim();
    if (!query) return this.service.dentalActs().slice(0, 10);
    return this.service.dentalActs().filter(a => 
      a.code.toLowerCase().includes(query) || 
      a.name.toLowerCase().includes(query)
    ).slice(0, 15);
  });

  grandTotal = computed(() => {
    return this.lines().reduce((sum, line) => sum + (line.total ?? (line.quantity * line.unitPrice)), 0);
  });

  amountInWords = computed(() => {
    return numberToFrenchWords(this.grandTotal());
  });

  availableActsCount = computed(() => {
    return this.allActs().filter(a => !a.isAlreadyAssociated).length;
  });

  ngOnInit() {
    this.loadActs();
  }

  loadActs() {
    const consultations = this.service.consultations().filter(c => c.patientId === this.patientId());
    const existingNotes = this.service.notesHonoraire().filter(n => n.patientId === this.patientId() && n.status === 'validee');

    const actsList: ActItem[] = [];

    consultations.forEach(c => {
      c.acts?.forEach((a, index) => {
        const tempId = `${c.id}-${index}`;
        let isAlreadyAssociated = false;
        let assocRef = '';

        if (a.noteNumber) {
          const match = existingNotes.find(n => n.noteNumber === a.noteNumber || n.id === a.noteId);
          if (match) {
            isAlreadyAssociated = true;
            assocRef = match.noteNumber;
          }
        }

        if (!isAlreadyAssociated) {
          for (const note of existingNotes) {
            const found = note.lines.some(l => 
              (l.actCode === a.actCode && (l.toothNumber === a.toothNumber || (!l.toothNumber && !a.toothNumber))) ||
              l.actTempId === tempId ||
              (l.consultationId === c.id && l.actCode === a.actCode)
            );
            if (found) {
              isAlreadyAssociated = true;
              assocRef = note.noteNumber;
              break;
            }
          }
        }

        actsList.push({
          actCode: a.actCode,
          actName: a.actName,
          toothNumber: a.toothNumber,
          price: a.price,
          tempId,
          consultationId: c.id,
          date: c.date,
          selected: false,
          isAlreadyAssociated,
          associatedReference: assocRef
        });
      });
    });

    this.allActs.set(actsList);
  }

  selectAllAvailableActs() {
    const unassociated = this.allActs().filter(a => !a.isAlreadyAssociated);
    this.allActs.update(list => list.map(a => !a.isAlreadyAssociated ? { ...a, selected: true } : a));

    const newLines: NoteLineItem[] = unassociated.map(a => ({
      id: `line-${a.tempId}`,
      description: a.toothNumber ? `${a.actName} (Dent ${a.toothNumber})` : a.actName,
      actCode: a.actCode,
      toothNumber: a.toothNumber,
      quantity: 1,
      unitPrice: a.price,
      total: a.price,
      consultationId: a.consultationId,
      actTempId: a.tempId,
      sourceConsultationId: a.consultationId,
      sourceTempId: a.tempId
    }));

    this.lines.set(newLines);
  }

  deselectAllActs() {
    this.allActs.update(list => list.map(a => ({ ...a, selected: false })));
    this.lines.set([]);
  }

  toggleAct(tempId: string) {
    const act = this.allActs().find(a => a.tempId === tempId);
    if (act && act.isAlreadyAssociated) {
      this.duplicateWarningRef.set(act.associatedReference || 'Note existante');
      return;
    }

    this.allActs.update(list => list.map(a => {
      if (a.tempId === tempId) {
        const newVal = !a.selected;
        if (newVal) {
          this.lines.update(lines => [...lines, {
            id: `line-${a.tempId}`,
            description: a.toothNumber ? `${a.actName} (Dent ${a.toothNumber})` : a.actName,
            actCode: a.actCode,
            toothNumber: a.toothNumber,
            quantity: 1,
            unitPrice: a.price,
            total: a.price,
            consultationId: a.consultationId,
            actTempId: a.tempId,
            sourceConsultationId: a.consultationId,
            sourceTempId: tempId
          }]);
        } else {
          this.lines.update(lines => lines.filter(l => l.sourceTempId !== tempId));
        }
        return { ...a, selected: newVal };
      }
      return a;
    }));
  }

  addNewAct(act: DentalAct) {
    this.lines.update(lines => [...lines, {
      id: `line-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      description: `${act.code} - ${act.name}`,
      actCode: act.code,
      toothNumber: undefined,
      quantity: 1,
      unitPrice: act.clinicPrice || act.priceDefault || 0,
      total: act.clinicPrice || act.priceDefault || 0,
      isNew: true
    }]);
    this.actSearch.set('');
  }

  addCustomLine() {
    this.lines.update(lines => [...lines, {
      id: `line-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      description: 'Honoraires actes de soins',
      actCode: 'ACT-CUSTOM',
      toothNumber: undefined,
      quantity: 1,
      unitPrice: 0,
      total: 0,
      isNew: true
    }]);
  }

  removeLine(index: number) {
    const line = this.lines()[index];
    if (line.sourceTempId) {
      this.allActs.update(list => list.map(a => a.tempId === line.sourceTempId ? { ...a, selected: false } : a));
    }
    this.lines.update(lines => lines.filter((_, i) => i !== index));
  }

  updateTotal(index: number) {
    this.lines.update(lines => lines.map((l, i) => {
      if (i === index) {
        return { ...l, total: (l.quantity || 1) * (l.unitPrice || 0) };
      }
      return l;
    }));
  }

  saveNote() {
    if (this.lines().length === 0) return;

    const newActs = this.lines().filter(l => l.isNew);
    if (newActs.length > 0) {
      const newConsultId = `CONS-${Date.now()}`;
      const consult: Consultation = {
        id: newConsultId,
        consultationNumber: `CONS-2026-${Math.floor(Math.random() * 9000) + 1000}`,
        patientId: this.patientId(),
        dentistId: 'usr-1',
        dentistName: 'Dr. Amine Berrada',
        date: new Date().toISOString().split('T')[0],
        chiefComplaint: 'Actes ajoutés pour Note d\'Honoraires',
        diagnosis: 'Note d\'honoraires directe',
        treatedTeeth: newActs.map(a => a.toothNumber).filter(t => !!t) as number[],
        acts: newActs.map(a => ({
          actCode: a.actCode || 'ACT-MANUAL',
          actName: a.description,
          toothNumber: a.toothNumber,
          price: a.unitPrice,
          status: 'note_honoraire'
        }))
      };
      this.service.addConsultation(consult);
    }

    const linkedActs = this.lines()
      .filter(l => l.sourceConsultationId && l.actCode)
      .map(l => ({
        consultationId: l.sourceConsultationId!,
        actCode: l.actCode!,
        toothNumber: l.toothNumber
      }));

    const note = this.service.createNoteHonoraire(
      {
        patientId: this.patientId(),
        patientName: this.patientName(),
        dentistName: 'Dr. Amine Berrada',
        date: new Date().toISOString().split('T')[0],
        lines: this.lines().map(l => ({
          id: l.id,
          description: l.description,
          actCode: l.actCode,
          toothNumber: l.toothNumber,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          total: l.total,
          consultationId: l.sourceConsultationId,
          actTempId: l.sourceTempId
        })),
        total: this.grandTotal(),
        status: 'validee'
      },
      linkedActs
    );

    this.noteCreated.emit(note);
    this.closeModal.emit();
  }
}

