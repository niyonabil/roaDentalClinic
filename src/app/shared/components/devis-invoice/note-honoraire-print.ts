import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { NoteHonoraire } from '../../../core/models/dental.types';
import { numberToFrenchWords } from '../../../core/utils/number-to-words';

@Component({
  selector: 'app-note-honoraire-print',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in overflow-y-auto print:p-0 print:bg-white print:block">
      <div class="bg-white text-slate-900 rounded-2xl max-w-3xl w-full p-8 shadow-2xl relative my-8 font-sans print:shadow-none print:my-0 print:rounded-none">
        
        <!-- Action Bar (Hidden in Print) -->
        <div class="flex items-center justify-between pb-4 mb-6 border-b border-slate-200 print:hidden">
          <div class="flex items-center gap-2">
            <mat-icon class="text-indigo-600">assignment</mat-icon>
            <h3 class="text-lg font-bold text-slate-800">
              Note d'Honoraires N° {{ note().noteNumber }}
            </h3>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="printDoc()"
              class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md transition-all">
              <mat-icon class="text-base">print</mat-icon>
              Imprimer
            </button>
            <button
              type="button"
              (click)="closeModal.emit()"
              class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all">
              <mat-icon class="text-base">close</mat-icon>
              Fermer
            </button>
          </div>
        </div>

        <!-- Print Content -->
        <div class="print:block" id="note-print-area">
          <div class="flex justify-between items-start mb-12">
            <div>
              <div class="flex items-center gap-2 mb-4">
                <div class="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xl shadow-lg shadow-indigo-600/30">
                  <mat-icon>spa</mat-icon>
                </div>
                <div>
                  <h1 class="text-xl font-black tracking-tight text-slate-900">Cabinet Dentaire</h1>
                  <p class="text-xs font-semibold text-indigo-600 tracking-wider uppercase">ROA Dental</p>
                </div>
              </div>
              <div class="text-sm text-slate-600 space-y-1">
                <p class="font-semibold text-slate-800">{{ note().dentistName }}</p>
                <p>123 Avenue Hassan II</p>
                <p>Casablanca, Maroc</p>
                <p>Tél : +212 5 22 00 00 00</p>
              </div>
            </div>
            
            <div class="text-right">
              <h2 class="text-3xl font-black text-slate-200 uppercase tracking-widest mb-4">NOTE D'HONORAIRES</h2>
              <div class="inline-block text-left bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div class="flex justify-between gap-8 mb-2">
                  <span class="text-xs text-slate-500">Numéro :</span>
                  <span class="text-sm font-bold text-slate-900">{{ note().noteNumber }}</span>
                </div>
                <div class="flex justify-between gap-8">
                  <span class="text-xs text-slate-500">Date :</span>
                  <span class="text-sm font-bold text-slate-900">{{ note().date }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="mb-10 bg-indigo-50/50 p-6 rounded-2xl border border-indigo-100">
            <h3 class="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-4">Informations Patient</h3>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <p class="text-xs text-slate-500">Nom & Prénom</p>
                <p class="text-base font-bold text-slate-900">{{ note().patientName }}</p>
              </div>
            </div>
          </div>

          <table class="w-full text-left mb-8 border-collapse">
            <thead>
              <tr class="border-b-2 border-slate-900 text-slate-900 text-xs uppercase tracking-wider font-bold">
                <th class="py-3 px-2">Description des soins</th>
                <th class="py-3 px-2">Dent</th>
                <th class="py-3 px-2 text-right">Qté</th>
                <th class="py-3 px-2 text-right">Prix Unitaire</th>
                <th class="py-3 px-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-sm text-slate-700">
              @for (line of note().lines; track line.id) {
                <tr class="group hover:bg-slate-50 transition-colors">
                  <td class="py-4 px-2">
                    <p class="font-semibold text-slate-900">{{ line.description }}</p>
                    @if (line.actCode) {
                      <p class="text-xs text-slate-500 font-mono mt-1">{{ line.actCode }}</p>
                    }
                  </td>
                  <td class="py-4 px-2 font-medium">{{ line.toothNumber || '-' }}</td>
                  <td class="py-4 px-2 text-right">{{ line.quantity }}</td>
                  <td class="py-4 px-2 text-right">{{ line.unitPrice | number:'1.2-2' }} DH</td>
                  <td class="py-4 px-2 text-right font-bold text-slate-900">{{ line.total | number:'1.2-2' }} DH</td>
                </tr>
              }
            </tbody>
          </table>

          <div class="flex justify-end mb-12">
            <div class="w-72 bg-slate-50 rounded-2xl p-6 border border-slate-100">
              <div class="flex justify-between items-center text-lg font-black text-slate-900 pt-4 border-t border-slate-200">
                <span>Total Honoraires</span>
                <span>{{ note().total | number:'1.2-2' }} DH</span>
              </div>
            </div>
          </div>

          <div class="mb-12">
            <p class="text-sm text-slate-600">Arrêtée la présente note d'honoraires à la somme de :</p>
            <p class="text-base font-bold text-slate-900 uppercase mt-1">{{ amountInWords() }}</p>
          </div>

          <div class="grid grid-cols-2 gap-8 mb-8 pt-8 border-t border-slate-200">
            <div>
              <p class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Signature du patient</p>
              <div class="h-24 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50"></div>
            </div>
            <div>
              <p class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 text-right">Cachet et signature du praticien</p>
              <div class="h-24 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50"></div>
            </div>
          </div>
        </div>

      </div>
    </div>
  `
})
export class NoteHonorairePrintComponent {
  note = input.required<NoteHonoraire>();
  closeModal = output<void>();

  amountInWords = computed(() => {
    return numberToFrenchWords(this.note().total);
  });

  printDoc() {
    window.print();
  }
}
