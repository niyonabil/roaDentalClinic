import { Component, input, output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { Patient, InsuranceClaim } from '../../../core/models/dental.types';
import { DentalDataService } from '../../../core/services/dental-data.service';

@Component({
  selector: 'app-feuille-soins-modal',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div
      (click)="closeModal.emit()"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div
        (click)="$event.stopPropagation()"
        class="bg-white text-slate-900 rounded-2xl max-w-3xl w-full p-8 shadow-2xl relative my-8 font-sans">
        
        <!-- Action bar header (Not printed) -->
        <div class="flex items-center justify-between pb-4 mb-6 border-b border-slate-200 print:hidden">
          <div class="flex items-center gap-2">
            <span class="w-3 h-3 rounded-full bg-emerald-500"></span>
            <h3 class="text-lg font-bold text-slate-800">
              Feuille de Soins Dentaires - Assurance Maladie Obligatoire (AMO / CNSS / CNOPS)
            </h3>
          </div>
          <div class="flex items-center gap-3">
            <button
              type="button"
              (click)="printDoc()"
              class="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md transition-all">
              <mat-icon class="text-base">print</mat-icon>
              Imprimer / Exporter PDF
            </button>
            <button
              type="button"
              (click)="closeModal.emit()"
              class="p-2 text-slate-400 hover:text-slate-700 rounded-lg transition-colors">
              <mat-icon>close</mat-icon>
            </button>
          </div>
        </div>

        <!-- PRINTABLE FORM CONTAINER -->
        <div id="feuille-soins-print-area" class="border-2 border-slate-900 p-6 rounded-lg text-slate-900 leading-tight">
          
          <!-- Official Form Header -->
          <div class="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-4">
            <div>
              <div class="text-xs font-bold tracking-widest text-slate-600 uppercase">ROYAUME DU MAROC</div>
              <h1 class="text-xl font-black tracking-tight text-slate-900 mt-0.5">
                FEUILLE DE SOINS DENTAIRES
              </h1>
              <p class="text-xs font-semibold text-slate-700">Remboursement des Prestations Soins & Prothèses Dentaires</p>
            </div>
            <div class="text-right">
              <div class="inline-block border border-slate-900 px-3 py-1 bg-slate-50 font-bold text-xs rounded">
                ORGANISME : {{ patient().insurance.provider || 'CNSS / CNOPS' }}
              </div>
              <div class="text-[11px] font-mono text-slate-600 mt-1">
                N° Immatriculation: <span class="font-bold text-slate-900">{{ patient().insurance.immatriculation || '982736410' }}</span>
              </div>
            </div>
          </div>

          <!-- Section 1: Information de l'Assuré & Bénéficiaire -->
          <div class="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded border border-slate-300 text-xs mb-4">
            <div>
              <h4 class="font-bold uppercase text-[11px] text-slate-700 mb-1 border-b border-slate-200 pb-0.5">
                1. IDENTIFICATION DE L'ASSURÉ
              </h4>
              <p><span class="font-semibold">Nom & Prénom:</span> {{ patient().insurance.primaryHolderName || (patient().firstName + ' ' + patient().lastName) }}</p>
              <p><span class="font-semibold">CIN / CNIE:</span> {{ patient().insurance.primaryHolderCin || patient().identification.cin || 'BE892014' }}</p>
              <p><span class="font-semibold">N° Police / Affiliation:</span> {{ patient().insurance.policyNumber || '109283746' }}</p>
            </div>
            <div>
              <h4 class="font-bold uppercase text-[11px] text-slate-700 mb-1 border-b border-slate-200 pb-0.5">
                2. IDENTIFICATION DU BÉNÉFICIAIRE
              </h4>
              <p><span class="font-semibold">Nom & Prénom Patient:</span> {{ patient().firstName }} {{ patient().lastName }}</p>
              <p><span class="font-semibold">Qualité:</span> {{ patient().insurance.beneficiaryType === 'enfant' ? 'Enfant à charge' : 'Assuré Principal' }}</p>
              <p><span class="font-semibold">Date de naissance:</span> {{ patient().birthDate }} <span class="text-slate-600 font-semibold">(Âge : {{ service.formatPatientAge(patient().birthDate) }})</span></p>
            </div>
          </div>

          <!-- Section 2: Identification du Praticien & Cabinet -->
          <div class="bg-teal-50/50 p-3 rounded border border-teal-200 text-xs mb-4">
            <h4 class="font-bold uppercase text-[11px] text-teal-800 mb-1 border-b border-teal-200 pb-0.5">
              3. CHIRURGIEN-DENTISTE TRAITANT & CABINET
            </h4>
            <div class="grid grid-cols-3 gap-2">
              <div>
                <p class="font-bold text-slate-900">{{ settings().dentistName }}</p>
                <p class="text-slate-600">{{ settings().specialty }}</p>
              </div>
              <div>
                <p><span class="font-semibold">N° INPE:</span> <span class="font-mono font-bold text-teal-800">{{ settings().inpeNumber }}</span></p>
                <p><span class="font-semibold">ICE:</span> {{ settings().iceNumber }}</p>
              </div>
              <div>
                <p><span class="font-semibold">IF:</span> {{ settings().ifNumber }} | <span class="font-semibold">RC:</span> {{ settings().rcNumber }}</p>
                <p class="text-slate-600 truncate">{{ settings().address }}, {{ settings().city }}</p>
              </div>
            </div>
          </div>

          <!-- Section 3: Tableau des Actes Dentaires Réalisés -->
          <div class="mb-4">
            <h4 class="font-bold uppercase text-[11px] text-slate-700 mb-2">
              4. DÉTAIL DES ACTES DENTAIRES RÉALISÉS (Nomenclature Tarif National de Référence)
            </h4>
            <table class="w-full text-xs border-collapse border border-slate-300">
              <thead>
                <tr class="bg-slate-100 text-slate-800">
                  <th class="border border-slate-300 p-1.5 text-left">Date</th>
                  <th class="border border-slate-300 p-1.5 text-center">Dent N°</th>
                  <th class="border border-slate-300 p-1.5 text-left">Désignation de l'acte</th>
                  <th class="border border-slate-300 p-1.5 text-center">Cotation</th>
                  <th class="border border-slate-300 p-1.5 text-right">Tarif TNR (DH)</th>
                  <th class="border border-slate-300 p-1.5 text-right">Montant Honoraires (DH)</th>
                </tr>
              </thead>
              <tbody>
                @for (claimAct of claim()?.acts || defaultActs; track $index) {
                  <tr>
                    <td class="border border-slate-300 p-1.5">24/08/2026</td>
                    <td class="border border-slate-300 p-1.5 text-center font-bold">{{ claimAct.toothNumber || '-' }}</td>
                    <td class="border border-slate-300 p-1.5">{{ claimAct.actName }}</td>
                    <td class="border border-slate-300 p-1.5 text-center font-mono font-bold">{{ claimAct.tnrCode || 'SC1' }}</td>
                    <td class="border border-slate-300 p-1.5 text-right font-mono">{{ claimAct.tnrAmount }} DH</td>
                    <td class="border border-slate-300 p-1.5 text-right font-mono font-bold">{{ claimAct.amount }} DH</td>
                  </tr>
                }
              </tbody>
              <tfoot>
                <tr class="bg-slate-50 font-bold">
                  <td colspan="4" class="border border-slate-300 p-1.5 text-right">TOTAUX :</td>
                  <td class="border border-slate-300 p-1.5 text-right font-mono text-teal-800">
                    {{ getTnrTotal() }} DH
                  </td>
                  <td class="border border-slate-300 p-1.5 text-right font-mono text-slate-900">
                    {{ getBilledTotal() }} DH
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <!-- Section 4: Calcul du Remboursement Estimé -->
          <div class="grid grid-cols-3 gap-3 bg-slate-100 p-3 rounded border border-slate-300 text-xs mb-6">
            <div class="text-center p-2 bg-white rounded border border-slate-200">
              <span class="block text-[10px] uppercase font-bold text-slate-500">Base TNR Total</span>
              <span class="text-base font-bold font-mono text-slate-800">{{ getTnrTotal() }} DH</span>
            </div>
            <div class="text-center p-2 bg-emerald-50 rounded border border-emerald-200">
              <span class="block text-[10px] uppercase font-bold text-emerald-800">Remboursement Estimé (80%)</span>
              <span class="text-base font-bold font-mono text-emerald-700">{{ getEstimatedReimbursement() }} DH</span>
            </div>
            <div class="text-center p-2 bg-amber-50 rounded border border-amber-200">
              <span class="block text-[10px] uppercase font-bold text-amber-800">Reste à Charge Patient</span>
              <span class="text-base font-bold font-mono text-amber-800">{{ getPatientShare() }} DH</span>
            </div>
          </div>

          <!-- Signature & Cachet Stamp Block -->
          <div class="grid grid-cols-2 gap-8 border-t border-slate-300 pt-4 text-xs">
            <div>
              <p class="font-bold text-slate-800 mb-1">Signature du Patient ou Tuteur :</p>
              <p class="text-[10px] text-slate-500 italic mb-8">
                Je certifie l'exactitude des renseignements ci-dessus et avoir reçu les soins mentionnés.
              </p>
              <div class="h-12 border-b border-dashed border-slate-400"></div>
            </div>

            <div class="text-center border border-slate-300 rounded p-3 bg-slate-50">
              <p class="font-bold text-slate-900">Cachet & Signature du Chirurgien-Dentiste</p>
              <p class="text-[10px] font-mono text-slate-600 mt-1">INPE: {{ settings().inpeNumber }}</p>
              <div class="my-4 text-slate-400 text-xs italic">
                [ Cachet du Cabinet & Signature Rôles ]
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  `
})
export class FeuilleSoinsModalComponent {
  service = inject(DentalDataService);

  patient = input.required<Patient>();
  claim = input<InsuranceClaim>();

  closeModal = output<void>();

  settings = this.service.clinicSettings;

  defaultActs = [
    { actName: 'Consultation & Bilan Bucco-Dentaire', toothNumber: undefined, tnrCode: 'C', amount: 200, tnrAmount: 100 },
    { actName: 'Dévitalisation Molaire Tri-radiculé 16', toothNumber: 16, tnrCode: 'R3', amount: 1200, tnrAmount: 450 }
  ];

  getTnrTotal(): number {
    const acts = this.claim()?.acts || this.defaultActs;
    return acts.reduce((sum, a) => sum + (a.tnrAmount || 0), 0);
  }

  getBilledTotal(): number {
    const acts = this.claim()?.acts || this.defaultActs;
    return acts.reduce((sum, a) => sum + a.amount, 0);
  }

  getEstimatedReimbursement(): number {
    return Math.round(this.getTnrTotal() * 0.8);
  }

  getPatientShare(): number {
    return this.getBilledTotal() - this.getEstimatedReimbursement();
  }

  printDoc() {
    window.print();
  }
}
