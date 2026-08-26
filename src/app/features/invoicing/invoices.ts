import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';
import { Invoice, NoteHonoraire, Patient, PatientAdvance } from '../../core/models/dental.types';
import { InvoiceModalComponent } from '../../shared/components/devis-invoice/invoice-modal';
import { NoteHonorairePrintComponent } from '../../shared/components/devis-invoice/note-honoraire-print';
import { AdvanceReceiptModalComponent } from '../../shared/components/devis-invoice/advance-receipt-modal';
import { PatientSituationPrintComponent } from '../../shared/components/devis-invoice/patient-situation-print';
import { PaymentCollectionModalComponent } from '../../shared/components/devis-invoice/payment-collection-modal';
import { AdvanceCreatorModalComponent } from '../../shared/components/devis-invoice/advance-creator-modal';
import { InvoiceCreatorComponent } from './invoice-creator';
import { NoteHonoraireCreatorComponent } from './note-honoraire-creator';

@Component({
  selector: 'app-invoices',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    InvoiceModalComponent,
    NoteHonorairePrintComponent,
    AdvanceReceiptModalComponent,
    PatientSituationPrintComponent,
    PaymentCollectionModalComponent,
    AdvanceCreatorModalComponent,
    InvoiceCreatorComponent,
    NoteHonoraireCreatorComponent
  ],
  template: `
    <div class="space-y-6">
      
      <!-- Top Header & Primary Action Buttons -->
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 class="text-lg font-bold text-slate-900 flex items-center gap-2">
            <mat-icon class="text-blue-600">receipt_long</mat-icon>
            Module de Facturation & Notes d'Honoraires
          </h2>
          <p class="text-xs text-slate-500 mt-0.5">
            Gestion séparée des Factures fiscales, Notes d'honoraires, Acomptes et Règlements avec protection anti-double facturation
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <!-- Advance / Acompte -->
          <button
            type="button"
            (click)="openPatientPicker('advance')"
            class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-all cursor-pointer">
            <mat-icon class="text-base">account_balance_wallet</mat-icon>
            + Encaisser Acompte
          </button>
          <!-- Note d'honoraires -->
          <button
            type="button"
            (click)="openPatientPicker('note')"
            class="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-all cursor-pointer">
            <mat-icon class="text-base">assignment</mat-icon>
            + Note d'Honoraires
          </button>
          <!-- Facture Clinique -->
          <button
            type="button"
            (click)="openPatientPicker('invoice')"
            class="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-all cursor-pointer">
            <mat-icon class="text-base">add</mat-icon>
            + Nouvelle Facture
          </button>
        </div>
      </div>

      <!-- Financial Metrics Summary (Live Computed) -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <!-- Total Invoiced -->
        <div class="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
          <div>
            <span class="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Factures Émises</span>
            <p class="text-xl font-bold font-mono text-slate-900 mt-1">{{ totalInvoiced() | number:'1.2-2' }} DH</p>
            <span class="text-[10px] text-slate-400 font-medium">{{ activeInvoicesCount() }} factures actives</span>
          </div>
          <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <mat-icon>receipt</mat-icon>
          </div>
        </div>

        <!-- Total Notes d'Honoraires -->
        <div class="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
          <div>
            <span class="text-[10px] font-bold text-indigo-700 uppercase tracking-wider">Total Notes d'Honoraires</span>
            <p class="text-xl font-bold font-mono text-indigo-700 mt-1">{{ totalNotes() | number:'1.2-2' }} DH</p>
            <span class="text-[10px] text-slate-400 font-medium">{{ activeNotesCount() }} notes établies</span>
          </div>
          <div class="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <mat-icon>assignment</mat-icon>
          </div>
        </div>

        <!-- Available Advances -->
        <div class="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
          <div>
            <span class="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Acomptes Disponibles</span>
            <p class="text-xl font-bold font-mono text-emerald-600 mt-1">{{ totalAvailableAdvances() | number:'1.2-2' }} DH</p>
            <span class="text-[10px] text-slate-400 font-medium">Sur {{ totalReceivedAdvances() | number:'1.2-2' }} DH reçus</span>
          </div>
          <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <mat-icon>payments</mat-icon>
          </div>
        </div>

        <!-- Remaining to Collect -->
        <div class="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
          <div>
            <span class="text-[10px] font-bold text-amber-700 uppercase tracking-wider">Créances à Recouvrer</span>
            <p class="text-xl font-bold font-mono text-amber-600 mt-1">{{ totalInvoiceRemaining() | number:'1.2-2' }} DH</p>
            <span class="text-[10px] text-slate-400 font-medium">Solde net dû par les patients</span>
          </div>
          <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <mat-icon>account_balance_wallet</mat-icon>
          </div>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          type="button"
          (click)="activeTab.set('invoices')"
          [class.bg-blue-50]="activeTab() === 'invoices'"
          [class.text-blue-700]="activeTab() === 'invoices'"
          [class.border-blue-600]="activeTab() === 'invoices'"
          class="px-4 py-2 text-xs font-bold rounded-xl border border-transparent transition-all flex items-center gap-2 cursor-pointer text-slate-600 hover:bg-slate-50">
          <mat-icon class="text-sm">receipt</mat-icon>
          Factures ({{ service.invoices().length }})
        </button>

        <button
          type="button"
          (click)="activeTab.set('notes')"
          [class.bg-indigo-50]="activeTab() === 'notes'"
          [class.text-indigo-700]="activeTab() === 'notes'"
          [class.border-indigo-600]="activeTab() === 'notes'"
          class="px-4 py-2 text-xs font-bold rounded-xl border border-transparent transition-all flex items-center gap-2 cursor-pointer text-slate-600 hover:bg-slate-50">
          <mat-icon class="text-sm">assignment</mat-icon>
          Notes d'Honoraires ({{ service.notesHonoraire().length }})
        </button>

        <button
          type="button"
          (click)="activeTab.set('advances')"
          [class.bg-emerald-50]="activeTab() === 'advances'"
          [class.text-emerald-700]="activeTab() === 'advances'"
          [class.border-emerald-600]="activeTab() === 'advances'"
          class="px-4 py-2 text-xs font-bold rounded-xl border border-transparent transition-all flex items-center gap-2 cursor-pointer text-slate-600 hover:bg-slate-50">
          <mat-icon class="text-sm">savings</mat-icon>
          Avances & Acomptes ({{ service.patientAdvances().length }})
        </button>

        <button
          type="button"
          (click)="activeTab.set('situations')"
          [class.bg-slate-100]="activeTab() === 'situations'"
          [class.text-slate-900]="activeTab() === 'situations'"
          [class.border-slate-400]="activeTab() === 'situations'"
          class="px-4 py-2 text-xs font-bold rounded-xl border border-transparent transition-all flex items-center gap-2 cursor-pointer text-slate-600 hover:bg-slate-50">
          <mat-icon class="text-sm">analytics</mat-icon>
          Situation Financière & Soldes Patients
        </button>
      </div>

      <!-- TAB 1: INVOICES TABLE -->
      @if (activeTab() === 'invoices') {
        <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          
          <!-- Filter bar -->
          <div class="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/50">
            <div class="relative w-full sm:w-80">
              <mat-icon class="absolute left-3 top-2.5 text-slate-400 text-sm">search</mat-icon>
              <input
                type="text"
                [(ngModel)]="searchQuery"
                placeholder="Rechercher N° facture, patient..."
                class="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
            </div>

            <div class="flex items-center gap-1.5 w-full sm:w-auto">
              <button
                type="button"
                (click)="statusFilter.set('all')"
                [class.bg-white]="statusFilter() === 'all'"
                [class.text-blue-600]="statusFilter() === 'all'"
                [class.shadow-2xs]="statusFilter() === 'all'"
                class="px-3 py-1 text-xs font-bold rounded-lg text-slate-600 hover:text-slate-900 cursor-pointer">
                Toutes
              </button>
              <button
                type="button"
                (click)="statusFilter.set('unpaid')"
                [class.bg-white]="statusFilter() === 'unpaid'"
                [class.text-amber-600]="statusFilter() === 'unpaid'"
                [class.shadow-2xs]="statusFilter() === 'unpaid'"
                class="px-3 py-1 text-xs font-bold rounded-lg text-slate-600 hover:text-slate-900 cursor-pointer">
                Impayées / Acomptes
              </button>
              <button
                type="button"
                (click)="statusFilter.set('paid')"
                [class.bg-white]="statusFilter() === 'paid'"
                [class.text-emerald-600]="statusFilter() === 'paid'"
                [class.shadow-2xs]="statusFilter() === 'paid'"
                class="px-3 py-1 text-xs font-bold rounded-lg text-slate-600 hover:text-slate-900 cursor-pointer">
                Soldées
              </button>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs text-slate-700">
              <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] border-b border-slate-200">
                <tr>
                  <th class="p-3.5">Facture N°</th>
                  <th class="p-3.5">Date</th>
                  <th class="p-3.5">Patient</th>
                  <th class="p-3.5 text-right">Montant Total</th>
                  <th class="p-3.5 text-right">Avance Imputée</th>
                  <th class="p-3.5 text-right">Total Réglé</th>
                  <th class="p-3.5 text-right">Reste à Payer</th>
                  <th class="p-3.5 text-center">Statut</th>
                  <th class="p-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (inv of filteredInvoices(); track inv.id) {
                  <tr class="hover:bg-slate-50/80 transition-colors" [class.opacity-50]="inv.status === 'annulee'">
                    <td class="p-3.5 font-mono font-bold text-blue-600">{{ inv.invoiceNumber }}</td>
                    <td class="p-3.5">{{ inv.date }}</td>
                    <td class="p-3.5 font-bold text-slate-900">{{ inv.patientName }}</td>
                    <td class="p-3.5 text-right font-mono font-bold text-slate-900">{{ inv.total | number:'1.2-2' }} DH</td>
                    <td class="p-3.5 text-right font-mono text-purple-700 font-medium">
                      {{ (inv.appliedAdvanceAmount || 0) > 0 ? (inv.appliedAdvanceAmount | number:'1.2-2') + ' DH' : '-' }}
                    </td>
                    <td class="p-3.5 text-right font-mono text-emerald-600 font-bold">{{ inv.paidAmount | number:'1.2-2' }} DH</td>
                    <td class="p-3.5 text-right font-mono font-bold" [class.text-amber-700]="inv.remainingAmount > 0" [class.text-slate-400]="inv.remainingAmount === 0">
                      {{ inv.remainingAmount | number:'1.2-2' }} DH
                    </td>
                    <td class="p-3.5 text-center">
                      <span
                        class="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border"
                        [class.bg-emerald-50]="inv.status === 'payee'"
                        [class.border-emerald-200]="inv.status === 'payee'"
                        [class.text-emerald-700]="inv.status === 'payee'"
                        [class.bg-amber-50]="inv.status === 'partiellement_payee'"
                        [class.border-amber-200]="inv.status === 'partiellement_payee'"
                        [class.text-amber-800]="inv.status === 'partiellement_payee'"
                        [class.bg-slate-100]="inv.status === 'validee'"
                        [class.border-slate-200]="inv.status === 'validee'"
                        [class.text-slate-700]="inv.status === 'validee'"
                        [class.bg-rose-50]="inv.status === 'annulee'"
                        [class.border-rose-200]="inv.status === 'annulee'"
                        [class.text-rose-700]="inv.status === 'annulee'">
                        {{ inv.status === 'payee' ? 'PAYÉE' : (inv.status === 'partiellement_payee' ? 'ACOMPTE PAYÉ' : (inv.status === 'annulee' ? 'ANNULÉE' : 'EN ATTENTE')) }}
                      </span>
                    </td>
                    <td class="p-3.5 text-center">
                      <div class="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          (click)="selectedInvoice.set(inv)"
                          class="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer flex items-center gap-1">
                          <mat-icon class="text-xs">print</mat-icon>
                          Imprimer
                        </button>
                        @if (inv.remainingAmount > 0 && inv.status !== 'annulee') {
                          <button
                            type="button"
                            (click)="invoiceForPayment.set(inv)"
                            class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-semibold shadow-xs transition-colors cursor-pointer flex items-center gap-1">
                            <mat-icon class="text-xs">payments</mat-icon>
                            Encaisser
                          </button>
                        }
                        @if (inv.status !== 'annulee') {
                          <button
                            type="button"
                            (click)="confirmCancelInvoice(inv)"
                            class="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                            title="Annuler la facture (libère les actes et restaure les acomptes)">
                            <mat-icon class="text-sm">block</mat-icon>
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="9" class="p-8 text-center text-slate-400 italic">
                      Aucune facture enregistrée ou correspondant aux critères.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB 2: NOTES D'HONORAIRES TABLE -->
      @if (activeTab() === 'notes') {
        <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div class="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-indigo-50/30">
            <div>
              <h3 class="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                <mat-icon class="text-sm text-indigo-600">assignment</mat-icon>
                Notes d'Honoraires Médicales (Non Fiscales)
              </h3>
              <p class="text-[11px] text-slate-500">
                Documents récapitulatifs des actes réalisés remis aux patients / mutuelles.
              </p>
            </div>
            <div class="relative w-full sm:w-72">
              <mat-icon class="absolute left-3 top-2.5 text-slate-400 text-sm">search</mat-icon>
              <input
                type="text"
                [(ngModel)]="searchNotesQuery"
                placeholder="Rechercher note, patient..."
                class="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500" />
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs text-slate-700">
              <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] border-b border-slate-200">
                <tr>
                  <th class="p-3.5">Note N°</th>
                  <th class="p-3.5">Date</th>
                  <th class="p-3.5">Patient</th>
                  <th class="p-3.5">Praticien</th>
                  <th class="p-3.5 text-center">Nombre d'Actes</th>
                  <th class="p-3.5 text-right">Total Honoraires</th>
                  <th class="p-3.5 text-center">Statut</th>
                  <th class="p-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (note of filteredNotes(); track note.id) {
                  <tr class="hover:bg-slate-50/80 transition-colors" [class.opacity-50]="note.status === 'annulee'">
                    <td class="p-3.5 font-mono font-bold text-indigo-600">{{ note.noteNumber }}</td>
                    <td class="p-3.5">{{ note.date }}</td>
                    <td class="p-3.5 font-bold text-slate-900">{{ note.patientName }}</td>
                    <td class="p-3.5 text-slate-600">{{ note.dentistName }}</td>
                    <td class="p-3.5 text-center font-mono">{{ note.lines.length }}</td>
                    <td class="p-3.5 text-right font-mono font-bold text-slate-900">{{ note.total | number:'1.2-2' }} DH</td>
                    <td class="p-3.5 text-center">
                      <span
                        class="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border"
                        [class.bg-emerald-50]="note.status === 'validee'"
                        [class.border-emerald-200]="note.status === 'validee'"
                        [class.text-emerald-700]="note.status === 'validee'"
                        [class.bg-rose-50]="note.status === 'annulee'"
                        [class.border-rose-200]="note.status === 'annulee'"
                        [class.text-rose-700]="note.status === 'annulee'">
                        {{ note.status === 'validee' ? 'VALIDÉE' : (note.status === 'annulee' ? 'ANNULÉE' : 'BROUILLON') }}
                      </span>
                    </td>
                    <td class="p-3.5 text-center">
                      <div class="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          (click)="selectedNote.set(note)"
                          class="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer flex items-center gap-1">
                          <mat-icon class="text-xs">print</mat-icon>
                          Imprimer
                        </button>
                        @if (note.status !== 'annulee') {
                          <button
                            type="button"
                            (click)="confirmCancelNote(note)"
                            class="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                            title="Annuler la note d'honoraires">
                            <mat-icon class="text-sm">block</mat-icon>
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="8" class="p-8 text-center text-slate-400 italic">
                      Aucune note d'honoraires enregistrée.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB 3: ADVANCES & ACOMPTES TABLE -->
      @if (activeTab() === 'advances') {
        <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div class="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-emerald-50/30">
            <div>
              <h3 class="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <mat-icon class="text-sm text-emerald-600">account_balance_wallet</mat-icon>
                Suivi des Avances & Acomptes Patients
              </h3>
              <p class="text-[11px] text-slate-500">
                Paiements d'avance reçus avant facturation définitive, traçables et imputables en déduction.
              </p>
            </div>
            <button
              type="button"
              (click)="openPatientPicker('advance')"
              class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold text-xs flex items-center gap-1 cursor-pointer">
              <mat-icon class="text-sm">add</mat-icon>
              Nouvel Acompte
            </button>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs text-slate-700">
              <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] border-b border-slate-200">
                <tr>
                  <th class="p-3.5">Reçu N°</th>
                  <th class="p-3.5">Date</th>
                  <th class="p-3.5">Patient</th>
                  <th class="p-3.5">Mode</th>
                  <th class="p-3.5 text-right">Montant Initial</th>
                  <th class="p-3.5 text-right">Montant Imputé</th>
                  <th class="p-3.5 text-right">Solde Disponible</th>
                  <th class="p-3.5 text-center">Statut</th>
                  <th class="p-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (adv of service.patientAdvances(); track adv.id) {
                  <tr class="hover:bg-slate-50/80 transition-colors">
                    <td class="p-3.5 font-mono font-bold text-emerald-700">{{ adv.receiptNumber }}</td>
                    <td class="p-3.5">{{ adv.date }}</td>
                    <td class="p-3.5 font-bold text-slate-900">{{ adv.patientName }}</td>
                    <td class="p-3.5 uppercase text-[11px] font-semibold text-slate-600">{{ adv.method }}</td>
                    <td class="p-3.5 text-right font-mono font-bold text-slate-900">{{ adv.amount | number:'1.2-2' }} DH</td>
                    <td class="p-3.5 text-right font-mono text-purple-700 font-medium">- {{ adv.usedAmount | number:'1.2-2' }} DH</td>
                    <td class="p-3.5 text-right font-mono font-bold text-emerald-700">{{ adv.remainingAmount | number:'1.2-2' }} DH</td>
                    <td class="p-3.5 text-center">
                      <span
                        class="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border"
                        [class.bg-emerald-50]="adv.status === 'disponible'"
                        [class.border-emerald-200]="adv.status === 'disponible'"
                        [class.text-emerald-700]="adv.status === 'disponible'"
                        [class.bg-amber-50]="adv.status === 'partiellement_utilisee'"
                        [class.border-amber-200]="adv.status === 'partiellement_utilisee'"
                        [class.text-amber-800]="adv.status === 'partiellement_utilisee'"
                        [class.bg-slate-100]="adv.status === 'utilisee'"
                        [class.border-slate-200]="adv.status === 'utilisee'"
                        [class.text-slate-600]="adv.status === 'utilisee'">
                        {{ adv.status === 'disponible' ? 'DISPONIBLE' : (adv.status === 'partiellement_utilisee' ? 'PART. UTILISÉE' : 'CONSOMMÉE') }}
                      </span>
                    </td>
                    <td class="p-3.5 text-center">
                      <button
                        type="button"
                        (click)="selectedAdvance.set(adv)"
                        class="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1">
                        <mat-icon class="text-xs">print</mat-icon>
                        Reçu
                      </button>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="9" class="p-8 text-center text-slate-400 italic">
                      Aucune avance enregistrée.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB 4: PATIENT FINANCIAL SITUATION & BALANCES -->
      @if (activeTab() === 'situations') {
        <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div class="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/50">
            <div>
              <h3 class="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <mat-icon class="text-sm text-blue-600">account_balance</mat-icon>
                Synthèse Financière & Soldes par Patient
              </h3>
              <p class="text-[11px] text-slate-500">
                Vision globale : Actes réalisés vs Facturés vs Acomptes versés vs Solde restant à régler.
              </p>
            </div>
            <div class="relative w-full sm:w-72">
              <mat-icon class="absolute left-3 top-2.5 text-slate-400 text-sm">search</mat-icon>
              <input
                type="text"
                [(ngModel)]="searchPatientSituationQuery"
                placeholder="Filtrer par patient..."
                class="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs text-slate-700">
              <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] border-b border-slate-200">
                <tr>
                  <th class="p-3.5">Patient</th>
                  <th class="p-3.5">CIN / Tél</th>
                  <th class="p-3.5 text-right">Total Facturé</th>
                  <th class="p-3.5 text-right">Total Encaissé</th>
                  <th class="p-3.5 text-right">Acomptes Dispo</th>
                  <th class="p-3.5 text-right">Solde Net Patient</th>
                  <th class="p-3.5 text-center">Situation</th>
                  <th class="p-3.5 text-center">Relevé de Compte</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (p of filteredPatientsSituation(); track p.id) {
                  <tr class="hover:bg-slate-50/80 transition-colors">
                    <td class="p-3.5">
                      <div class="font-bold text-slate-900">{{ p.firstName }} {{ p.lastName }}</div>
                      <div class="text-[10px] font-mono text-slate-500">{{ p.patientNumber }}</div>
                    </td>
                    <td class="p-3.5 text-slate-600">
                      <div>CIN: {{ p.identification.cin || 'N/A' }}</div>
                      <div class="text-[10px] text-slate-400">{{ p.phone }}</div>
                    </td>
                    <td class="p-3.5 text-right font-mono font-semibold text-slate-900">
                      {{ getPatientInvoicedTotal(p.id) | number:'1.2-2' }} DH
                    </td>
                    <td class="p-3.5 text-right font-mono font-semibold text-emerald-600">
                      {{ getPatientPaidTotal(p.id) | number:'1.2-2' }} DH
                    </td>
                    <td class="p-3.5 text-right font-mono font-semibold text-purple-700">
                      {{ getPatientAvailableAdvances(p.id) | number:'1.2-2' }} DH
                    </td>
                    <td class="p-3.5 text-right font-mono font-bold" [class.text-amber-700]="p.balance > 0" [class.text-emerald-700]="p.balance <= 0">
                      {{ p.balance | number:'1.2-2' }} DH
                    </td>
                    <td class="p-3.5 text-center">
                      <span
                        class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border"
                        [class.bg-emerald-50]="p.balance <= 0"
                        [class.border-emerald-200]="p.balance <= 0"
                        [class.text-emerald-700]="p.balance <= 0"
                        [class.bg-amber-50]="p.balance > 0"
                        [class.border-amber-200]="p.balance > 0"
                        [class.text-amber-800]="p.balance > 0">
                        {{ p.balance <= 0 ? 'À JOUR' : 'CRÉANCE DUE' }}
                      </span>
                    </td>
                    <td class="p-3.5 text-center">
                      <button
                        type="button"
                        (click)="viewPatientSituation(p)"
                        class="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer flex items-center gap-1 mx-auto">
                        <mat-icon class="text-xs">account_balance_wallet</mat-icon>
                        Voir Relevé
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- Patient Picker Modal for Invoices / Notes / Advances -->
      @if (showPatientPickerModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in">
          <div class="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div class="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 class="text-base font-bold text-slate-900 flex items-center gap-2">
                <mat-icon class="text-blue-600">person_search</mat-icon>
                Choisir le Patient
              </h3>
              <button (click)="showPatientPickerModal.set(false)" class="p-1 text-slate-400 hover:text-slate-700 rounded-full cursor-pointer">
                <mat-icon class="text-lg">close</mat-icon>
              </button>
            </div>

            <p class="text-xs text-slate-500 mb-3">
              Sélectionnez le patient pour 
              <span class="font-bold text-slate-900">
                {{ targetDocType() === 'invoice' ? 'établir une Facture' : (targetDocType() === 'note' ? "créer une Note d'Honoraires" : 'enregistrer un Acompte') }}
              </span> :
            </p>

            <div class="space-y-2 max-h-64 overflow-y-auto mb-4">
              @for (p of service.patients(); track p.id) {
                <button
                  type="button"
                  (click)="selectPatientForDoc(p)"
                  class="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 transition-all flex items-center justify-between cursor-pointer">
                  <div>
                    <span class="font-bold text-xs text-slate-900 block">{{ p.firstName }} {{ p.lastName }}</span>
                    <span class="text-[10px] text-slate-500">{{ p.patientNumber }} • CIN: {{ p.identification.cin || 'N/A' }}</span>
                  </div>
                  @if (p.balance > 0) {
                    <span class="text-[11px] font-mono font-bold text-amber-700">Solde: {{ p.balance | number:'1.2-2' }} DH</span>
                  } @else {
                    <span class="text-[10px] font-bold text-emerald-600">À jour</span>
                  }
                </button>
              }
            </div>
          </div>
        </div>
      }

      <!-- Invoice Viewer Modal (Print) -->
      @if (selectedInvoice()) {
        <app-invoice-modal
          [invoice]="selectedInvoice()!"
          (closeModal)="selectedInvoice.set(null)">
        </app-invoice-modal>
      }

      <!-- Note Honoraire Viewer Modal (Print) -->
      @if (selectedNote()) {
        <app-note-honoraire-print
          [note]="selectedNote()!"
          (closeModal)="selectedNote.set(null)">
        </app-note-honoraire-print>
      }

      <!-- Advance Receipt Viewer Modal (Print) -->
      @if (selectedAdvance()) {
        <app-advance-receipt-modal
          [advance]="selectedAdvance()!"
          (closeModal)="selectedAdvance.set(null)">
        </app-advance-receipt-modal>
      }

      <!-- Patient Financial Situation / Account Statement Modal -->
      @if (selectedPatientSituation()) {
        <app-patient-situation-print
          [patient]="selectedPatientSituation()!"
          [invoices]="getPatientInvoices(selectedPatientSituation()!.id)"
          (closeModal)="selectedPatientSituation.set(null)">
        </app-patient-situation-print>
      }

      <!-- Payment Collection Modal for Invoices -->
      @if (invoiceForPayment()) {
        <app-payment-collection-modal
          [invoice]="invoiceForPayment()!"
          (closeModal)="invoiceForPayment.set(null)">
        </app-payment-collection-modal>
      }

      <!-- Advance Creator Modal -->
      @if (showAdvanceCreatorModal() && selectedPatient()) {
        <app-advance-creator-modal
          [patient]="selectedPatient()!"
          (closeModal)="showAdvanceCreatorModal.set(false); selectedPatient.set(null)"
          (advanceCreated)="onAdvanceCreated($event)">
        </app-advance-creator-modal>
      }

      <!-- Invoice Creator Modal -->
      @if (showInvoiceCreatorModal() && selectedPatient()) {
        <app-invoice-creator
          [patientId]="selectedPatient()!.id"
          [patientName]="selectedPatient()!.firstName + ' ' + selectedPatient()!.lastName"
          [patientCin]="selectedPatient()!.identification.cin"
          (closeModal)="showInvoiceCreatorModal.set(false); selectedPatient.set(null)">
        </app-invoice-creator>
      }

      <!-- Note Honoraire Creator Modal -->
      @if (showNoteCreatorModal() && selectedPatient()) {
        <app-note-honoraire-creator
          [patientId]="selectedPatient()!.id"
          [patientName]="selectedPatient()!.firstName + ' ' + selectedPatient()!.lastName"
          (closeModal)="showNoteCreatorModal.set(false); selectedPatient.set(null)">
        </app-note-honoraire-creator>
      }

    </div>
  `
})
export class InvoicesComponent {
  service = inject(DentalDataService);

  activeTab = signal<'invoices' | 'notes' | 'advances' | 'situations'>('invoices');

  selectedInvoice = signal<Invoice | null>(null);
  selectedNote = signal<NoteHonoraire | null>(null);
  selectedAdvance = signal<PatientAdvance | null>(null);
  selectedPatientSituation = signal<Patient | null>(null);
  invoiceForPayment = signal<Invoice | null>(null);

  showPatientPickerModal = signal<boolean>(false);
  showInvoiceCreatorModal = signal<boolean>(false);
  showNoteCreatorModal = signal<boolean>(false);
  showAdvanceCreatorModal = signal<boolean>(false);
  
  selectedPatient = signal<Patient | null>(null);
  targetDocType = signal<'invoice' | 'note' | 'advance'>('invoice');

  searchQuery = '';
  searchNotesQuery = '';
  searchPatientSituationQuery = '';
  statusFilter = signal<'all' | 'unpaid' | 'paid'>('all');

  activeInvoicesCount = computed(() => {
    return this.service.invoices().filter(i => i.status !== 'annulee').length;
  });

  activeNotesCount = computed(() => {
    return this.service.notesHonoraire().filter(n => n.status !== 'annulee').length;
  });

  totalInvoiced = computed(() => {
    return this.service.invoices()
      .filter(i => i.status !== 'annulee')
      .reduce((sum, i) => sum + i.total, 0);
  });

  totalNotes = computed(() => {
    return this.service.notesHonoraire()
      .filter(n => n.status !== 'annulee')
      .reduce((sum, n) => sum + n.total, 0);
  });

  totalReceivedAdvances = computed(() => {
    return this.service.patientAdvances()
      .filter(a => a.status !== 'annulee')
      .reduce((sum, a) => sum + a.amount, 0);
  });

  totalAvailableAdvances = computed(() => {
    return this.service.patientAdvances()
      .filter(a => a.status !== 'annulee')
      .reduce((sum, a) => sum + a.remainingAmount, 0);
  });

  totalInvoiceRemaining = computed(() => {
    return this.service.invoices()
      .filter(i => i.status !== 'annulee')
      .reduce((sum, i) => sum + i.remainingAmount, 0);
  });

  filteredInvoices = computed(() => {
    let list = this.service.invoices();
    const q = this.searchQuery.toLowerCase().trim();

    if (q) {
      list = list.filter(i =>
        i.invoiceNumber.toLowerCase().includes(q) ||
        i.patientName.toLowerCase().includes(q)
      );
    }

    if (this.statusFilter() === 'unpaid') {
      list = list.filter(i => i.remainingAmount > 0 && i.status !== 'annulee');
    } else if (this.statusFilter() === 'paid') {
      list = list.filter(i => i.status === 'payee');
    }

    return list;
  });

  filteredNotes = computed(() => {
    let list = this.service.notesHonoraire();
    const q = this.searchNotesQuery.toLowerCase().trim();
    if (q) {
      list = list.filter(n =>
        n.noteNumber.toLowerCase().includes(q) ||
        n.patientName.toLowerCase().includes(q)
      );
    }
    return list;
  });

  filteredPatientsSituation = computed(() => {
    let list = this.service.patients();
    const q = this.searchPatientSituationQuery.toLowerCase().trim();
    if (q) {
      list = list.filter(p =>
        `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
        p.patientNumber.toLowerCase().includes(q) ||
        (p.identification.cin && p.identification.cin.toLowerCase().includes(q))
      );
    }
    return list;
  });

  openPatientPicker(type: 'invoice' | 'note' | 'advance') {
    this.targetDocType.set(type);
    this.showPatientPickerModal.set(true);
  }

  selectPatientForDoc(p: Patient) {
    this.selectedPatient.set(p);
    this.showPatientPickerModal.set(false);
    if (this.targetDocType() === 'invoice') {
      this.showInvoiceCreatorModal.set(true);
    } else if (this.targetDocType() === 'note') {
      this.showNoteCreatorModal.set(true);
    } else {
      this.showAdvanceCreatorModal.set(true);
    }
  }

  onAdvanceCreated(adv: PatientAdvance) {
    this.selectedAdvance.set(adv);
  }

  confirmCancelInvoice(inv: Invoice) {
    if (confirm(`Voulez-vous vraiment annuler la facture ${inv.invoiceNumber} ?\nLes actes associés seront libérés et les acomptes éventuels restitués au solde du patient.`)) {
      this.service.cancelInvoice(inv.id, 'Annulation utilisateur');
    }
  }

  confirmCancelNote(note: NoteHonoraire) {
    if (confirm(`Voulez-vous annuler la note d'honoraires ${note.noteNumber} ?`)) {
      this.service.cancelNoteHonoraire(note.id);
    }
  }

  getPatientInvoices(patientId: string): Invoice[] {
    return this.service.invoices().filter(i => i.patientId === patientId);
  }

  getPatientInvoicedTotal(patientId: string): number {
    return this.service.invoices()
      .filter(i => i.patientId === patientId && i.status !== 'annulee')
      .reduce((s, i) => s + i.total, 0);
  }

  getPatientPaidTotal(patientId: string): number {
    return this.service.invoices()
      .filter(i => i.patientId === patientId && i.status !== 'annulee')
      .reduce((s, i) => s + i.paidAmount, 0);
  }

  getPatientAvailableAdvances(patientId: string): number {
    return this.service.patientAdvances()
      .filter(a => a.patientId === patientId && a.status !== 'annulee')
      .reduce((s, a) => s + a.remainingAmount, 0);
  }

  viewPatientSituation(patient: Patient) {
    this.selectedPatientSituation.set(patient);
  }
}
