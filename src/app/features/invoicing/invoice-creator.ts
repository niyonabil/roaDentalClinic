import { Component, input, output, signal, inject, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';
import { DentalAct, Invoice, Consultation, InvoiceLine, PatientAdvance } from '../../core/models/dental.types';
import { numberToFrenchWords } from '../../core/utils/number-to-words';

interface UnpaidActItem {
  actCode: string;
  actName: string;
  toothNumber?: number;
  price: number;
  status?: string;
  tempId: string;
  consultationId: string;
  date: string;
  selected: boolean;
  isAlreadyBilled?: boolean;
  billedReference?: string;
  billingType?: 'facture' | 'note_honoraire';
}

interface InvoiceLineItem extends InvoiceLine {
  sourceConsultationId?: string;
  sourceTempId?: string;
  isNew?: boolean;
}

@Component({
  selector: 'app-invoice-creator',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in overflow-y-auto" id="invoice-creator-modal">
      <div class="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl relative my-8 font-sans max-h-[90vh] overflow-y-auto border border-slate-200">
        <button
          id="btn-close-invoice-creator"
          (click)="closeModal.emit()"
          class="absolute top-6 right-6 p-2 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-full transition-colors cursor-pointer"
          title="Fermer">
          <mat-icon class="text-sm">close</mat-icon>
        </button>
        
        <div class="flex items-center gap-3 mb-4">
          <div class="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center font-bold">
            <mat-icon>receipt_long</mat-icon>
          </div>
          <div>
            <h2 class="text-xl font-bold text-slate-900">Nouvelle Facture Officielle</h2>
            <p class="text-xs text-slate-500">Patient(e) : <strong class="text-slate-800">{{ patientName() }}</strong> @if (patientCin()) { <span class="font-mono">(CIN: {{ patientCin() }})</span> }</p>
          </div>
        </div>

        <!-- Mode Selector Tabs -->
        <div class="flex items-center gap-2 mb-6 border-b border-slate-200 pb-3">
          <button
            type="button"
            id="tab-invoice-auto-mode"
            (click)="creationMode.set('automatique')"
            class="px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2"
            [class.bg-blue-600]="creationMode() === 'automatique'"
            [class.text-white]="creationMode() === 'automatique'"
            [class.bg-slate-100]="creationMode() !== 'automatique'"
            [class.text-slate-600]="creationMode() !== 'automatique'">
            <mat-icon class="text-sm">auto_mode</mat-icon>
            Mode Automatique (Actes Cliniques Réalisés)
          </button>
          <button
            type="button"
            id="tab-invoice-manual-mode"
            (click)="creationMode.set('manuel')"
            class="px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2"
            [class.bg-blue-600]="creationMode() === 'manuel'"
            [class.text-white]="creationMode() === 'manuel'"
            [class.bg-slate-100]="creationMode() !== 'manuel'"
            [class.text-slate-600]="creationMode() !== 'manuel'">
            <mat-icon class="text-sm">edit_note</mat-icon>
            Mode Manuel (Nomenclature & Saisie Directe)
          </button>
        </div>

        <!-- Anti-Double Billing Alert Banner -->
        @if (duplicateWarningRef()) {
          <div class="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-xs text-rose-900 animate-fade-in">
            <div class="flex items-center gap-3">
              <mat-icon class="text-rose-600">block</mat-icon>
              <div>
                <p class="font-bold">Blocage de Sécurité : Acte déjà facturé</p>
                <p class="text-rose-700">Cet acte clinique est déjà imputé sur le document <b class="font-mono">{{ duplicateWarningRef() }}</b>. La double facturation est strictement interdite.</p>
              </div>
            </div>
            <button
              type="button"
              (click)="duplicateWarningRef.set(null)"
              class="px-3 py-1 bg-rose-200 hover:bg-rose-300 font-bold rounded-lg text-rose-900 cursor-pointer">
              Fermer
            </button>
          </div>
        }

        <!-- Mode Content -->
        <div class="mb-6">
          @if (creationMode() === 'automatique') {
            <div class="space-y-3">
              <div class="flex items-center justify-between border-b border-slate-100 pb-2">
                <div class="flex items-center gap-2">
                  <h3 class="text-xs font-bold text-slate-800 uppercase tracking-wide">Actes Réalisés en Consultation</h3>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                    {{ availableToBillCount() }} disponible(s)
                  </span>
                </div>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    (click)="selectAllAvailableActs()"
                    [disabled]="availableToBillCount() === 0"
                    class="text-[11px] font-bold text-blue-600 hover:text-blue-800 disabled:text-slate-400 cursor-pointer disabled:cursor-not-allowed">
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

              @if (unpaidActs().length === 0) {
                <div class="p-6 bg-slate-50 rounded-xl border border-slate-200 text-center text-slate-500 text-xs">
                  <mat-icon class="text-slate-400 text-3xl mb-1">healing</mat-icon>
                  <p class="font-bold">Aucun acte clinique enregistré pour ce patient.</p>
                  <p class="text-[11px] text-slate-400 mt-1">Vous pouvez basculer en <b>Mode Manuel</b> pour saisir les lignes de soins directement.</p>
                </div>
              } @else {
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                  @for (act of unpaidActs(); track act.tempId) {
                    <div
                      class="flex items-center justify-between p-3 rounded-xl border transition-all text-xs"
                      [class.bg-slate-100]="act.isAlreadyBilled"
                      [class.border-slate-300]="act.isAlreadyBilled"
                      [class.opacity-60]="act.isAlreadyBilled"
                      [class.bg-blue-50/40]="!act.isAlreadyBilled && act.selected"
                      [class.border-blue-300]="!act.isAlreadyBilled && act.selected"
                      [class.bg-slate-50]="!act.isAlreadyBilled && !act.selected"
                      [class.border-slate-200]="!act.isAlreadyBilled && !act.selected">
                      <div class="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          [id]="'check-act-' + act.tempId"
                          [checked]="act.selected"
                          [disabled]="act.isAlreadyBilled"
                          (change)="toggleUnpaidAct(act.tempId)"
                          class="w-4 h-4 mt-0.5 text-blue-600 rounded border-slate-300 cursor-pointer disabled:cursor-not-allowed">
                        <div>
                          <p class="font-bold text-slate-800">{{ act.actName }}</p>
                          <div class="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                            <span class="font-mono font-medium">{{ act.actCode }}</span>
                            @if (act.toothNumber) {
                              <span class="px-1.5 py-0.2 bg-slate-200 text-slate-700 rounded font-bold">Dent {{ act.toothNumber }}</span>
                            }
                            <span>{{ act.date }}</span>
                          </div>
                          @if (act.isAlreadyBilled) {
                            <div class="mt-1 flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-100/80 px-2 py-0.5 rounded-md">
                              <mat-icon class="text-[12px] h-[12px] w-[12px]">lock</mat-icon>
                              <span>Déjà facturé : {{ act.billedReference }}</span>
                            </div>
                          }
                        </div>
                      </div>
                      <div class="text-right pl-2 shrink-0">
                        <span class="font-bold font-mono text-slate-900">{{ act.price }} DH</span>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          } @else {
            <div class="space-y-3">
              <div class="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 class="text-xs font-bold text-slate-800 uppercase tracking-wide">Ajout Manuel d'Actes & Prestations</h3>
                <span class="text-[11px] text-slate-500">Recherchez ou créez une ligne personnalisée</span>
              </div>

              <div class="flex gap-2">
                <div class="relative flex-1">
                  <mat-icon class="absolute left-3 top-2.5 text-slate-400 text-sm">search</mat-icon>
                  <input
                    type="text"
                    id="input-act-search"
                    [(ngModel)]="actSearch"
                    placeholder="Rechercher dans la nomenclature (ex: Détartrage, Extraction, Composite...)"
                    class="w-full text-xs border border-slate-200 rounded-xl pl-9 pr-3 py-2 bg-slate-50 focus:bg-white outline-none focus:border-blue-500 transition-colors">
                </div>
                <button
                  type="button"
                  id="btn-add-custom-line"
                  (click)="addCustomLine()"
                  class="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                  <mat-icon class="text-xs">add</mat-icon>
                  Ligne libre
                </button>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                @for (act of filteredNomenclature(); track act.id) {
                  <div
                    class="flex items-center justify-between p-2.5 hover:bg-blue-50 rounded-xl cursor-pointer border border-slate-200 hover:border-blue-200 transition-colors bg-white shadow-2xs"
                    (click)="addNewAct(act)">
                    <div>
                      <p class="text-xs font-bold text-slate-800">{{ act.name }}</p>
                      <p class="text-[10px] text-slate-500 font-mono">{{ act.code }} - {{ act.category }}</p>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="text-xs font-bold font-mono text-slate-900">{{ act.clinicPrice || act.priceDefault || 0 }} DH</span>
                      <button type="button" class="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[10px] font-bold">
                        + Ajouter
                      </button>
                    </div>
                  </div>
                }
              </div>
            </div>
          }
        </div>

        <!-- Lignes du Document Facture -->
        <div class="border-t border-slate-200 pt-4">
          <div class="flex items-center justify-between mb-3">
            <h3 class="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
              <mat-icon class="text-sm text-blue-600">format_list_bulleted</mat-icon>
              Lignes de la Facture ({{ invoiceLines().length }})
            </h3>
            <span class="text-[11px] text-slate-500">Vous pouvez ajuster les montants, quantités et dents</span>
          </div>
          
          <table class="w-full text-left text-xs mb-4 border-collapse">
            <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] border-b border-slate-200">
              <tr>
                <th class="p-2.5">Désignation des soins</th>
                <th class="p-2.5 text-center w-20">Dent N°</th>
                <th class="p-2.5 text-right w-16">Qté</th>
                <th class="p-2.5 text-right w-24">P.U (DH)</th>
                <th class="p-2.5 text-right w-24">Remise (DH)</th>
                <th class="p-2.5 text-right w-24">Total (DH)</th>
                <th class="p-2.5 text-center w-12">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (line of invoiceLines(); track line.id; let i = $index) {
                <tr class="hover:bg-slate-50/50">
                  <td class="p-2">
                    <input
                      type="text"
                      [(ngModel)]="line.description"
                      placeholder="Description du soin..."
                      class="w-full text-xs border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-blue-500">
                  </td>
                  <td class="p-2 text-center">
                    <input
                      type="number"
                      [(ngModel)]="line.toothNumber"
                      placeholder="-"
                      class="w-16 text-center text-xs border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-blue-500">
                  </td>
                  <td class="p-2 text-right">
                    <input
                      type="number"
                      [(ngModel)]="line.quantity"
                      (ngModelChange)="updateTotal(i)"
                      min="1"
                      class="w-14 text-right text-xs border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-blue-500">
                  </td>
                  <td class="p-2 text-right">
                    <input
                      type="number"
                      [(ngModel)]="line.unitPrice"
                      (ngModelChange)="updateTotal(i)"
                      min="0"
                      class="w-20 text-right text-xs border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-blue-500 font-mono">
                  </td>
                  <td class="p-2 text-right">
                    <input
                      type="number"
                      [(ngModel)]="line.discount"
                      (ngModelChange)="updateTotal(i)"
                      min="0"
                      class="w-20 text-right text-xs border border-slate-200 rounded-lg px-2 py-1 outline-none focus:border-blue-500 font-mono">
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
              @if (invoiceLines().length === 0) {
                <tr>
                  <td colspan="7" class="p-6 text-center text-slate-400 italic">
                    Aucune ligne sélectionnée. Cochez des actes cliniques ou ajoutez-en manuellement.
                  </td>
                </tr>
              }
            </tbody>
          </table>

          <!-- Advance Management & Deductions Section -->
          @if (availableAdvances().length > 0) {
            <div class="mb-4 p-3.5 bg-emerald-50/60 border border-emerald-200 rounded-xl text-xs">
              <div class="flex items-center justify-between mb-2">
                <div class="flex items-center gap-2 text-emerald-900 font-bold">
                  <mat-icon class="text-emerald-600 text-sm">account_balance_wallet</mat-icon>
                  <span>Acomptes & Avances Disponibles pour ce patient</span>
                </div>
                <label class="flex items-center gap-2 cursor-pointer text-emerald-800 font-semibold">
                  <input
                    type="checkbox"
                    [checked]="autoApplyAdvances()"
                    (change)="autoApplyAdvances.set(!autoApplyAdvances())"
                    class="w-4 h-4 text-emerald-600 rounded border-emerald-300">
                  Déduire automatiquement les acomptes
                </label>
              </div>

              <div class="space-y-1.5 max-h-28 overflow-y-auto">
                @for (adv of availableAdvances(); track adv.id) {
                  <div class="flex items-center justify-between text-[11px] bg-white p-2 rounded-lg border border-emerald-100">
                    <div class="flex items-center gap-2">
                      <span class="font-mono font-bold text-slate-700">{{ adv.receiptNumber }}</span>
                      <span class="text-slate-500">du {{ adv.date }} ({{ adv.method }})</span>
                    </div>
                    <div class="flex items-center gap-3">
                      <span class="text-slate-600">Dispo : <b class="font-mono text-emerald-700">{{ adv.remainingAmount }} DH</b></span>
                      @if (autoApplyAdvances()) {
                        <span class="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded text-[10px]">
                          Déduction calculée : {{ getDeductionForAdvance(adv) }} DH
                        </span>
                      }
                    </div>
                  </div>
                }
              </div>
            </div>
          }

          <!-- Totals Calculation Block -->
          <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <p class="text-[11px] text-slate-500 uppercase tracking-wide font-bold mb-0.5">Montant en toutes lettres :</p>
              <p class="text-xs font-bold text-blue-950 uppercase">{{ amountInWords() }}</p>
            </div>
            
            <div class="text-right space-y-1.5 w-full sm:w-72 bg-white p-3 rounded-lg border border-slate-200 shadow-2xs">
              <div class="flex justify-between text-xs text-slate-600">
                <span>Montant Total Actes :</span>
                <span class="font-mono font-bold text-slate-900">{{ grandTotal() }} DH</span>
              </div>
              @if (appliedAdvanceTotal() > 0) {
                <div class="flex justify-between text-xs text-emerald-700 font-semibold border-t border-slate-100 pt-1">
                  <span>Avance(s) Déduite(s) :</span>
                  <span class="font-mono font-bold">- {{ appliedAdvanceTotal() }} DH</span>
                </div>
              }
              <div class="flex justify-between text-sm font-black text-slate-900 border-t border-slate-300 pt-1.5">
                <span>Reste Net à Payer :</span>
                <span class="font-mono" [class.text-emerald-600]="netRemaining() === 0" [class.text-rose-600]="netRemaining() > 0">
                  {{ netRemaining() }} DH
                </span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Action Buttons -->
        <div class="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-200">
          <button
            type="button"
            (click)="closeModal.emit()"
            class="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 transition-colors cursor-pointer">
            Annuler
          </button>
          <button
            type="button"
            id="btn-save-and-generate-invoice"
            (click)="saveInvoice()"
            [disabled]="invoiceLines().length === 0"
            class="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
            <mat-icon class="text-sm">check_circle</mat-icon>
            Valider et Générer la Facture
          </button>
        </div>
      </div>
    </div>
  `
})
export class InvoiceCreatorComponent implements OnInit {
  service = inject(DentalDataService);
  patientId = input.required<string>();
  patientName = input.required<string>();
  patientCin = input.required<string | undefined>();
  closeModal = output<void>();
  invoiceCreated = output<Invoice>();

  creationMode = signal<'automatique' | 'manuel'>('automatique');
  unpaidActs = signal<UnpaidActItem[]>([]);
  actSearch = signal<string>('');
  invoiceLines = signal<InvoiceLineItem[]>([]);
  duplicateWarningRef = signal<string | null>(null);
  autoApplyAdvances = signal<boolean>(true);

  availableAdvances = computed(() => {
    return this.service.patientAdvances().filter(a => 
      a.patientId === this.patientId() && 
      (a.status === 'disponible' || a.status === 'partiellement_utilisee') && 
      a.remainingAmount > 0
    );
  });

  filteredNomenclature = computed(() => {
    const query = this.actSearch().toLowerCase().trim();
    if (!query) return this.service.dentalActs().slice(0, 10);
    return this.service.dentalActs().filter(a => 
      a.code.toLowerCase().includes(query) || 
      a.name.toLowerCase().includes(query)
    ).slice(0, 15);
  });

  grandTotal = computed(() => {
    return this.invoiceLines().reduce((sum, line) => sum + (line.total ?? (line.quantity * line.unitPrice)), 0);
  });

  appliedAdvanceTotal = computed(() => {
    if (!this.autoApplyAdvances()) return 0;
    const total = this.grandTotal();
    const available = this.availableAdvances().reduce((s, a) => s + a.remainingAmount, 0);
    return Math.min(total, available);
  });

  netRemaining = computed(() => {
    return Math.max(0, this.grandTotal() - this.appliedAdvanceTotal());
  });

  amountInWords = computed(() => {
    return numberToFrenchWords(this.grandTotal());
  });

  availableToBillCount = computed(() => {
    return this.unpaidActs().filter(a => !a.isAlreadyBilled).length;
  });

  ngOnInit() {
    this.loadUnpaidActs();
  }

  loadUnpaidActs() {
    const consultations = this.service.consultations().filter(c => c.patientId === this.patientId());
    const existingInvoices = this.service.invoices().filter(i => i.patientId === this.patientId() && i.status !== 'annulee');
    const existingNotes = this.service.notesHonoraire().filter(n => n.patientId === this.patientId() && n.status === 'validee');

    const actsList: UnpaidActItem[] = [];

    consultations.forEach(c => {
      c.acts?.forEach((a, index) => {
        const tempId = `${c.id}-${index}`;
        
        let isAlreadyBilled = false;
        let billedRef = '';
        let billingType: 'facture' | 'note_honoraire' = 'facture';

        // Check if act has direct invoiceNumber / noteNumber in consultation
        if (a.invoiceNumber) {
          const invMatch = existingInvoices.find(i => i.invoiceNumber === a.invoiceNumber || i.id === a.invoiceId);
          if (invMatch) {
            isAlreadyBilled = true;
            billedRef = invMatch.invoiceNumber;
            billingType = 'facture';
          }
        } else if (a.noteNumber) {
          const noteMatch = existingNotes.find(n => n.noteNumber === a.noteNumber || n.id === a.noteId);
          if (noteMatch) {
            isAlreadyBilled = true;
            billedRef = noteMatch.noteNumber;
            billingType = 'note_honoraire';
          }
        }

        // Secondary check by invoice lines if not tagged directly
        if (!isAlreadyBilled) {
          for (const inv of existingInvoices) {
            const found = inv.lines.some(l => 
              (l.actCode === a.actCode && (l.toothNumber === a.toothNumber || (!l.toothNumber && !a.toothNumber))) ||
              l.actTempId === tempId ||
              (l.consultationId === c.id && l.actCode === a.actCode)
            );
            if (found) {
              isAlreadyBilled = true;
              billedRef = inv.invoiceNumber;
              billingType = 'facture';
              break;
            }
          }
        }

        if (!isAlreadyBilled) {
          for (const note of existingNotes) {
            const found = note.lines.some(l => 
              (l.actCode === a.actCode && (l.toothNumber === a.toothNumber || (!l.toothNumber && !a.toothNumber))) ||
              l.actTempId === tempId ||
              (l.consultationId === c.id && l.actCode === a.actCode)
            );
            if (found) {
              isAlreadyBilled = true;
              billedRef = note.noteNumber;
              billingType = 'note_honoraire';
              break;
            }
          }
        }

        actsList.push({
          actCode: a.actCode,
          actName: a.actName,
          toothNumber: a.toothNumber,
          price: a.price,
          status: a.status,
          tempId,
          consultationId: c.id,
          date: c.date,
          selected: false,
          isAlreadyBilled,
          billedReference: billedRef,
          billingType
        });
      });
    });

    this.unpaidActs.set(actsList);
  }

  selectAllAvailableActs() {
    const unbilled = this.unpaidActs().filter(a => !a.isAlreadyBilled);
    this.unpaidActs.update(list => list.map(a => !a.isAlreadyBilled ? { ...a, selected: true } : a));

    const newLines: InvoiceLineItem[] = unbilled.map(a => ({
      id: `line-${a.tempId}`,
      description: a.toothNumber ? `${a.actName} (Dent ${a.toothNumber})` : a.actName,
      actCode: a.actCode,
      toothNumber: a.toothNumber,
      quantity: 1,
      unitPrice: a.price,
      discount: 0,
      total: a.price,
      consultationId: a.consultationId,
      actTempId: a.tempId,
      sourceConsultationId: a.consultationId,
      sourceTempId: a.tempId
    }));

    this.invoiceLines.set(newLines);
  }

  deselectAllActs() {
    this.unpaidActs.update(list => list.map(a => ({ ...a, selected: false })));
    this.invoiceLines.set([]);
  }

  toggleUnpaidAct(tempId: string) {
    const act = this.unpaidActs().find(a => a.tempId === tempId);
    if (act && act.isAlreadyBilled) {
      this.duplicateWarningRef.set(act.billedReference || 'Document existant');
      return;
    }

    this.unpaidActs.update(list => list.map(a => {
      if (a.tempId === tempId) {
        const newVal = !a.selected;
        if (newVal) {
          this.invoiceLines.update(lines => [...lines, {
            id: `line-${a.tempId}`,
            description: a.toothNumber ? `${a.actName} (Dent ${a.toothNumber})` : a.actName,
            actCode: a.actCode,
            toothNumber: a.toothNumber,
            quantity: 1,
            unitPrice: a.price,
            discount: 0,
            total: a.price,
            consultationId: a.consultationId,
            actTempId: a.tempId,
            sourceConsultationId: a.consultationId,
            sourceTempId: tempId
          }]);
        } else {
          this.invoiceLines.update(lines => lines.filter(l => l.sourceTempId !== tempId));
        }
        return { ...a, selected: newVal };
      }
      return a;
    }));
  }

  addNewAct(act: DentalAct) {
    this.invoiceLines.update(lines => [...lines, {
      id: `line-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      description: `${act.code} - ${act.name}`,
      actCode: act.code,
      toothNumber: undefined,
      quantity: 1,
      unitPrice: act.clinicPrice || act.priceDefault || 0,
      discount: 0,
      total: act.clinicPrice || act.priceDefault || 0,
      isNew: true
    }]);
    this.actSearch.set('');
  }

  addCustomLine() {
    this.invoiceLines.update(lines => [...lines, {
      id: `line-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      description: 'Soin / Prestation dentaire',
      actCode: 'ACT-CUSTOM',
      toothNumber: undefined,
      quantity: 1,
      unitPrice: 0,
      discount: 0,
      total: 0,
      isNew: true
    }]);
  }

  removeLine(index: number) {
    const line = this.invoiceLines()[index];
    if (line.sourceTempId) {
      this.unpaidActs.update(list => list.map(a => a.tempId === line.sourceTempId ? { ...a, selected: false } : a));
    }
    this.invoiceLines.update(lines => lines.filter((_, i) => i !== index));
  }

  updateTotal(index: number) {
    this.invoiceLines.update(lines => lines.map((l, i) => {
      if (i === index) {
        const lineTotal = Math.max(0, (l.quantity || 1) * (l.unitPrice || 0) - (l.discount || 0));
        return { ...l, total: lineTotal };
      }
      return l;
    }));
  }

  getDeductionForAdvance(adv: PatientAdvance): number {
    if (!this.autoApplyAdvances()) return 0;
    let remainingToCover = this.grandTotal();
    for (const a of this.availableAdvances()) {
      const deduction = Math.min(remainingToCover, a.remainingAmount);
      if (a.id === adv.id) {
        return deduction;
      }
      remainingToCover = Math.max(0, remainingToCover - deduction);
    }
    return 0;
  }

  saveInvoice() {
    if (this.invoiceLines().length === 0) return;

    // 1. Create a consultation for NEW acts added manually
    const newActs = this.invoiceLines().filter(l => l.isNew);
    if (newActs.length > 0) {
      const newConsultId = `CONS-${Date.now()}`;
      const consult: Consultation = {
        id: newConsultId,
        consultationNumber: `CONS-2026-${Math.floor(Math.random() * 9000) + 1000}`,
        patientId: this.patientId(),
        dentistId: 'usr-1',
        dentistName: 'Dr. Amine Berrada',
        date: new Date().toISOString().split('T')[0],
        chiefComplaint: 'Actes facturés en mode manuel',
        diagnosis: 'Facturation directe cabinet',
        treatedTeeth: newActs.map(a => a.toothNumber).filter(t => !!t) as number[],
        acts: newActs.map(a => ({
          actCode: a.actCode || 'ACT-MANUAL',
          actName: a.description,
          toothNumber: a.toothNumber,
          price: a.unitPrice,
          status: 'facture'
        }))
      };
      this.service.addConsultation(consult);
    }

    // 2. Prepare advance deductions
    const deductions: { advanceId: string; receiptNumber: string; amount: number }[] = [];
    if (this.autoApplyAdvances()) {
      let remainingToCover = this.grandTotal();
      for (const adv of this.availableAdvances()) {
        if (remainingToCover <= 0) break;
        const deduct = Math.min(remainingToCover, adv.remainingAmount);
        if (deduct > 0) {
          deductions.push({
            advanceId: adv.id,
            receiptNumber: adv.receiptNumber,
            amount: deduct
          });
          remainingToCover -= deduct;
        }
      }
    }

    // 3. Prepare linked acts
    const linkedActs = this.invoiceLines()
      .filter(l => l.sourceConsultationId && l.actCode)
      .map(l => ({
        consultationId: l.sourceConsultationId!,
        actCode: l.actCode!,
        toothNumber: l.toothNumber
      }));

    // 4. Create invoice through service
    const inv = this.service.createInvoice(
      {
        patientId: this.patientId(),
        patientName: this.patientName(),
        patientCin: this.patientCin(),
        dentistName: 'Dr. Amine Berrada',
        date: new Date().toISOString().split('T')[0],
        lines: this.invoiceLines().map(l => ({
          id: l.id,
          description: l.description,
          actCode: l.actCode,
          toothNumber: l.toothNumber,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          discount: l.discount || 0,
          total: l.total,
          consultationId: l.sourceConsultationId,
          actTempId: l.sourceTempId
        })),
        subtotal: this.grandTotal(),
        discountTotal: this.invoiceLines().reduce((s, l) => s + (l.discount || 0), 0),
        taxAmount: 0,
        total: this.grandTotal(),
        status: 'validee'
      },
      deductions,
      linkedActs
    );

    this.invoiceCreated.emit(inv);
    this.closeModal.emit();
  }
}

