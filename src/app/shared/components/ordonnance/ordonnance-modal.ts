import { Component, input, output, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Patient, Prescription, PrescriptionLine } from '../../../core/models/dental.types';
import { DentalDataService } from '../../../core/services/dental-data.service';

@Component({
  selector: 'app-ordonnance-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div
      (click)="closeModal.emit()"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div
        (click)="$event.stopPropagation()"
        class="bg-white text-slate-900 rounded-2xl max-w-2xl w-full p-8 shadow-2xl relative my-8 font-sans">
        
        <!-- Header Actions (Hidden in Print) -->
        <div class="flex items-center justify-between pb-4 mb-6 border-b border-slate-200 print:hidden">
          <div class="flex items-center gap-2">
            <mat-icon class="text-teal-600">description</mat-icon>
            <h3 class="text-lg font-bold text-slate-800">Ordonnance Médicale Dentaire</h3>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="saveOrdonnance()"
              class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md transition-all">
              <mat-icon class="text-base">save</mat-icon>
              Enregistrer
            </button>
            <button
              type="button"
              (click)="printDoc()"
              class="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md transition-all">
              <mat-icon class="text-base">print</mat-icon>
              Imprimer Ordonnance
            </button>
            <button
              type="button"
              (click)="closeModal.emit()"
              class="p-2 text-slate-400 hover:text-slate-700 rounded-lg transition-colors">
              <mat-icon>close</mat-icon>
            </button>
          </div>
        </div>

        <!-- FORM CONTROLS FOR ADDING MEDICATIONS (Hidden in Print) -->
        <div class="mb-6 p-4 bg-slate-50 rounded-xl border border-slate-200 print:hidden">
          <h4 class="text-xs font-bold uppercase text-slate-700 mb-3 flex items-center gap-1">
            <mat-icon class="text-sm text-teal-600">add_circle</mat-icon>
            Ajouter un médicament à l'ordonnance
          </h4>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
            <div>
              <span class="block text-[11px] font-semibold text-slate-600 mb-1">Médicament Prédéfinis</span>
              <select
                (change)="onSelectPreset($event)"
                class="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white text-slate-800 focus:outline-none focus:border-teal-500">
                <option value="">-- Choisir dans la liste --</option>
                <option value="Spidifen">Spidifen 400mg (Ibuprofène)</option>
                <option value="Doliprane">Doliprane 1000mg (Paracétamol)</option>
                <option value="Amoxil">Amoxil 1g (Amoxicilline)</option>
                <option value="Augmentin">Augmentin 1g (Amoxicilline/Ac. Clavulanique)</option>
                <option value="Birodogyl">Birodogyl (Spiramycine + Métronidazole)</option>
                <option value="Eludril">Eludril Care (Bain de bouche Chlorhexidine)</option>
              </select>
            </div>

            <div>
              <span class="block text-[11px] font-semibold text-slate-600 mb-1">Nom du médicament</span>
              <input
                type="text"
                [(ngModel)]="newMedName"
                placeholder="Ex: Augmentin 1g"
                class="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white text-slate-800 focus:outline-none focus:border-teal-500" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
            <div>
              <span class="block text-[11px] font-semibold text-slate-600 mb-1">Dosage / Forme</span>
              <input
                type="text"
                [(ngModel)]="newForm"
                placeholder="Ex: Comprimé 1000mg"
                class="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white text-slate-800 focus:outline-none focus:border-teal-500" />
            </div>
            <div>
              <span class="block text-[11px] font-semibold text-slate-600 mb-1">Posologie</span>
              <input
                type="text"
                [(ngModel)]="newPosology"
                placeholder="Ex: 1 cp 2x par jour au repas"
                class="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white text-slate-800 focus:outline-none focus:border-teal-500" />
            </div>
            <div>
              <span class="block text-[11px] font-semibold text-slate-600 mb-1">Durée (Jours)</span>
              <input
                type="number"
                [(ngModel)]="newDuration"
                min="1"
                max="30"
                class="w-full text-xs border border-slate-300 rounded-lg p-2 bg-white text-slate-800 focus:outline-none focus:border-teal-500" />
            </div>
          </div>

          <button
            type="button"
            (click)="addMedicationLine()"
            class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1">
            <mat-icon class="text-sm">add</mat-icon>
            Ajouter la ligne
          </button>
        </div>

        <!-- PRINTABLE PRESCRIPTION AREA -->
        <div id="ordonnance-print-area" class="border-2 border-slate-900 p-8 rounded-lg text-slate-900 leading-tight">
          
          <!-- Clinic & Dentist Header -->
          <div class="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-6">
            <div>
              <h2 class="text-lg font-black tracking-tight text-slate-900 uppercase">
                {{ settings().dentistName }}
              </h2>
              <p class="text-xs font-semibold text-teal-700">{{ settings().specialty }}</p>
              <p class="text-[11px] text-slate-600 font-mono mt-0.5">N° INPE : {{ settings().inpeNumber }}</p>
            </div>
            <div class="text-right text-xs">
              <h3 class="font-bold text-slate-900 uppercase">{{ settings().name }}</h3>
              <p class="text-slate-600 text-[11px]">{{ settings().address }}</p>
              <p class="text-slate-600 text-[11px]">{{ settings().city }} - Tél: {{ settings().phone }}</p>
            </div>
          </div>

          <!-- Date & Patient Header -->
          <div class="flex justify-between items-center bg-slate-100 p-3 rounded mb-6 text-xs font-semibold">
            <div>
              <span class="text-slate-500">ORDONNANCE POUR :</span>
              <span class="text-slate-900 font-bold ml-2 text-sm">{{ patient().firstName }} {{ patient().lastName }}</span>
              <span class="text-teal-800 font-bold ml-2 font-mono">({{ getPatientAgeLabel() }})</span>
            </div>
            <div>
              <span class="text-slate-500">Casablanca, le :</span>
              <span class="text-slate-900 font-bold ml-1">{{ todayDate }}</span>
            </div>
          </div>

          <!-- Medication Lines List -->
          <div class="min-h-[220px] mb-8">
            <ol class="list-decimal list-inside space-y-4">
              @for (line of lines(); track $index) {
                <li class="border-b border-slate-200 pb-2">
                  <div class="flex justify-between items-start">
                    <div class="flex-1">
                      <div class="inline-block">
                        <span class="font-bold text-sm text-slate-900 uppercase">{{ line.medicationName }}</span>
                        <span class="text-xs text-slate-600 ml-2 font-semibold">({{ line.form }})</span>
                      </div>
                      <div class="pl-5 text-xs text-slate-700 mt-1">
                        <span class="font-semibold text-teal-800">Posologie :</span> {{ line.posology }}
                        <span class="ml-3 font-semibold text-slate-600">Pendant {{ line.durationDays }} jour(s)</span>
                      </div>
                      @if (line.instructions) {
                        <div class="pl-5 text-[11px] text-amber-800 italic mt-0.5">
                          Note: {{ line.instructions }}
                        </div>
                      }
                    </div>
                    <button
                      type="button"
                      (click)="removeLine($index)"
                      class="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors print:hidden"
                      title="Supprimer">
                      <mat-icon class="text-base">delete</mat-icon>
                    </button>
                  </div>
                </li>
              }
              @if (lines().length === 0) {
                <div class="text-center py-8 text-slate-400 text-xs italic">
                  Aucun médicament ajouté à cette ordonnance pour le moment.
                </div>
              }
            </ol>
          </div>

          <!-- Signature & Stamp Block -->
          <div class="flex justify-between items-end border-t border-slate-300 pt-6">
            <div class="text-[10px] text-slate-500 max-w-xs">
              <p class="font-semibold text-slate-700">Recommandations :</p>
              <p>Veuillez respecter scrupuleusement la posologie et les durées de traitement indiquées.</p>
            </div>

            <div class="text-center">
              <p class="text-xs font-bold text-slate-900 mb-12">Signature & Cachet du Praticien</p>
              <p class="text-[10px] font-mono text-slate-500">INPE: {{ settings().inpeNumber }}</p>
            </div>
          </div>

        </div>

      </div>
    </div>
  `
})
export class OrdonnanceModalComponent implements OnInit {
  private dentalService = inject(DentalDataService);

  patient = input.required<Patient>();
  prescription = input<Prescription>();

  closeModal = output<void>();

  settings = this.dentalService.clinicSettings;
  todayDate = new Date().toISOString().split('T')[0];

  lines = signal<PrescriptionLine[]>([]);

  newMedName = '';
  newForm = '';
  newPosology = '';
  newDuration = 5;

  ngOnInit() {
    if (this.prescription()?.lines) {
      this.lines.set([...this.prescription()!.lines]);
    }
  }

  onSelectPreset(event: Event) {
    const val = (event.target as HTMLSelectElement).value;
    if (val === 'Spidifen') {
      this.newMedName = 'Spidifen 400mg (Ibuprofène)';
      this.newForm = 'Sachet-dose';
      this.newPosology = '1 sachet 3 fois par jour au milieu des repas';
      this.newDuration = 5;
    } else if (val === 'Doliprane') {
      this.newMedName = 'Doliprane 1000mg (Paracétamol)';
      this.newForm = 'Comprimé effervescent';
      this.newPosology = '1 comprimé toutes les 6 heures en cas de douleur';
      this.newDuration = 5;
    } else if (val === 'Amoxil') {
      this.newMedName = 'Amoxil 1g (Amoxicilline)';
      this.newForm = 'Comprimé dispersible';
      this.newPosology = '1 comprimé matin et soir au début des repas';
      this.newDuration = 7;
    } else if (val === 'Augmentin') {
      this.newMedName = 'Augmentin 1g (Amoxicilline / Acide Clavulanique)';
      this.newForm = 'Sachet / Comprimé';
      this.newPosology = '1 sachet 2 fois par jour au repas';
      this.newDuration = 7;
    } else if (val === 'Eludril') {
      this.newMedName = 'Eludril Care (Chlorhexidine)';
      this.newForm = 'Flacon Bain de bouche';
      this.newPosology = '2 bains de bouche par jour après brossage';
      this.newDuration = 10;
    }
  }

  addMedicationLine() {
    if (!this.newMedName) return;

    const line: PrescriptionLine = {
      medicationName: this.newMedName,
      dosage: this.newForm,
      form: this.newForm,
      posology: this.newPosology,
      durationDays: this.newDuration
    };

    this.lines.update(list => [...list, line]);

    // Reset input
    this.newMedName = '';
    this.newForm = '';
    this.newPosology = '';
  }

  getPatientAge(): number {
    return this.dentalService.calculateAge(this.patient().birthDate) ?? 0;
  }

  getPatientAgeLabel(): string {
    return this.dentalService.formatPatientAge(this.patient().birthDate, 'Âge non spécifié');
  }

  printDoc() {
    window.print();
  }

  removeLine(index: number) {
    this.lines.update(list => list.filter((_, i) => i !== index));
  }

  saveOrdonnance() {
    if (this.lines().length === 0) {
      alert("Veuillez ajouter au moins un médicament à l'ordonnance.");
      return;
    }

    const prescriptionData = {
      patientId: this.patient().id,
      patientName: `${this.patient().firstName} ${this.patient().lastName}`,
      date: this.todayDate,
      lines: this.lines(),
      dentistName: this.settings().dentistName,
      prescriptionNumber: `ORD-${Date.now().toString().slice(-6)}`
    };

    if (this.prescription()) {
      this.dentalService.updatePrescription(this.prescription()!.id, prescriptionData);
    } else {
      this.dentalService.addPrescription(prescriptionData);
    }

    this.closeModal.emit();
  }
}
