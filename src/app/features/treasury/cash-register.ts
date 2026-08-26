import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';
import { CashTransaction } from '../../core/models/dental.types';

@Component({
  selector: 'app-cash-register',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      
      <!-- Top Header -->
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h2 class="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <mat-icon class="text-teal-600">point_of_sale</mat-icon>
            Module Caisse Journalière & Journal Financier du Cabinet
          </h2>
          <p class="text-xs text-slate-500 mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Suivi en temps réel des encaissements, décaissements, journal des dépenses et clôture de caisse quotidienne</span>
            <span class="inline-flex items-center gap-1 px-2 py-0.5 bg-teal-50 text-teal-800 border border-teal-100 font-bold text-[10px] rounded-md shadow-2xs">
              <mat-icon class="text-xs text-teal-600">dns</mat-icon>
              BD : {{ service.dbDriver.getEngineName() }}
            </span>
          </p>
        </div>

        <div class="flex items-center gap-2.5">
          <button
            type="button"
            (click)="openAddModal('recette')"
            class="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-all cursor-pointer">
            <mat-icon class="text-base">add_circle</mat-icon>
            + Encaissement
          </button>
          <button
            type="button"
            (click)="openAddModal('depense')"
            class="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-all cursor-pointer">
            <mat-icon class="text-base">remove_circle</mat-icon>
            + Nouvelle Dépense
          </button>
        </div>
      </div>

      <!-- Date Filter Bar for Caisse Journalière -->
      <div class="bg-teal-900 text-white p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
        <div class="flex items-center gap-3 w-full sm:w-auto">
          <div class="w-10 h-10 rounded-xl bg-teal-800 flex items-center justify-center text-teal-200 shrink-0">
            <mat-icon>today</mat-icon>
          </div>
          <div>
            <h3 class="text-sm font-extrabold text-white">Caisse du Jour : {{ selectedDate() }}</h3>
            <p class="text-xs text-teal-200">Transactions enregistrées pour la date sélectionnée (Persistées)</p>
          </div>
        </div>

        <div class="flex items-center gap-3 w-full sm:w-auto justify-end">
          <label class="text-xs font-bold text-teal-200">Filtrer par Date :</label>
          <input
            type="date"
            [(ngModel)]="selectedDate"
            class="bg-teal-800 border border-teal-700 text-white text-xs font-bold px-3 py-2 rounded-xl focus:outline-none" />
          <button
            type="button"
            (click)="selectedDate.set(todayStr)"
            class="px-3 py-2 bg-teal-700 hover:bg-teal-600 text-white font-bold text-xs rounded-xl transition-all cursor-pointer">
            Aujourd'hui
          </button>
        </div>
      </div>

      <!-- Cash Register Summary Cards (for Selected Day / Total) -->
      <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div class="absolute top-0 right-0 w-24 h-24 bg-emerald-50 rounded-bl-full -z-0"></div>
          <span class="text-xs font-bold text-slate-500 block mb-1">Encaissements du Jour</span>
          <span class="text-2xl font-black text-emerald-600 font-mono">{{ dailyRecettes() }} DH</span>
          <span class="block text-[11px] text-emerald-700 mt-1 font-medium">Pour le {{ selectedDate() }}</span>
        </div>

        <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div class="absolute top-0 right-0 w-24 h-24 bg-rose-50 rounded-bl-full -z-0"></div>
          <span class="text-xs font-bold text-slate-500 block mb-1">Dépenses du Jour</span>
          <span class="text-2xl font-black text-rose-600 font-mono">- {{ dailyDepenses() }} DH</span>
          <span class="block text-[11px] text-rose-700 mt-1 font-medium">Pour le {{ selectedDate() }}</span>
        </div>

        <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div class="absolute top-0 right-0 w-24 h-24 bg-teal-50 rounded-bl-full -z-0"></div>
          <span class="text-xs font-bold text-slate-500 block mb-1">Espèces en Caisse (Jour)</span>
          <span class="text-2xl font-black text-teal-700 font-mono">{{ dailySoldeEspeces() }} DH</span>
          <span class="block text-[11px] text-teal-800 mt-1 font-medium">Prêt pour clôture caisse</span>
        </div>

        <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs relative overflow-hidden">
          <div class="absolute top-0 right-0 w-24 h-24 bg-blue-50 rounded-bl-full -z-0"></div>
          <span class="text-xs font-bold text-slate-500 block mb-1">Solde TPE / Bancaire</span>
          <span class="text-2xl font-black text-blue-600 font-mono">{{ dailySoldeBancaire() }} DH</span>
          <span class="block text-[11px] text-blue-700 mt-1 font-medium">Cartes & Virements</span>
        </div>
      </div>

      <!-- Transactions List / Filter Section -->
      <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div class="flex items-center gap-3 w-full sm:w-auto">
            <h3 class="text-sm font-extrabold text-slate-900">Journal des Mouvements (Date : {{ selectedDate() }})</h3>
            <span class="px-2.5 py-0.5 bg-teal-50 text-teal-800 font-bold text-xs rounded-full">
              {{ filteredTransactions().length }} opérations
            </span>
          </div>

          <div class="flex items-center gap-2 w-full sm:w-auto">
            <select [(ngModel)]="filterType" class="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700">
              <option value="all">Tous les types</option>
              <option value="recette">Recettes uniquement</option>
              <option value="depense">Dépenses uniquement</option>
            </select>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              placeholder="Rechercher motif..."
              class="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-teal-600 w-full sm:w-48" />
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead>
              <tr class="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200">
                <th class="p-3.5">Date & Heure</th>
                <th class="p-3.5">Type</th>
                <th class="p-3.5">Catégorie</th>
                <th class="p-3.5">Motif / Description</th>
                <th class="p-3.5">Mode Règl.</th>
                <th class="p-3.5 text-right">Montant (DH)</th>
                <th class="p-3.5 text-center">Actions Persistées</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-slate-700 font-medium">
              @for (tx of filteredTransactions(); track tx.id) {
                <tr class="hover:bg-slate-50/70 transition-colors">
                  <td class="p-3.5 font-mono text-slate-500">{{ tx.date }}</td>
                  <td class="p-3.5">
                    @if (tx.type === 'recette') {
                      <span class="px-2.5 py-1 bg-emerald-50 text-emerald-700 font-bold rounded-lg text-[10px] inline-flex items-center gap-1">
                        <mat-icon class="text-xs">arrow_downward</mat-icon> Recette
                      </span>
                    } @else {
                      <span class="px-2.5 py-1 bg-rose-50 text-rose-700 font-bold rounded-lg text-[10px] inline-flex items-center gap-1">
                        <mat-icon class="text-xs">arrow_upward</mat-icon> Dépense
                      </span>
                    }
                  </td>
                  <td class="p-3.5 font-bold text-slate-900">
                    @switch (tx.category) {
                      @case ('Consultation') { Consultation & Soins }
                      @case ('Paiement Patient') { Règlement Patient }
                      @case ('Achat Stock') { Consommables }
                      @case ('Loyer') { Loyer & Charges }
                      @case ('Laboratoire') { Frais Laboratoire }
                      @case ('Salaires') { Salaires Personnel }
                      @case ('Électricité') { Fluides / Internet }
                      @default { {{ tx.category }} }
                    }
                  </td>
                  <td class="p-3.5">{{ tx.description }}</td>
                  <td class="p-3.5">
                    <span class="px-2 py-0.5 bg-slate-100 text-slate-800 rounded text-[11px] font-bold">
                      @switch (tx.paymentMethod) {
                        @case ('especes') { Espèces }
                        @case ('carte_bancaire') { TPE }
                        @case ('cheque') { Chèque }
                        @case ('virement') { Virement }
                        @default { {{ tx.paymentMethod }} }
                      }
                    </span>
                  </td>
                  <td class="p-3.5 text-right font-mono font-bold text-sm" [class.text-emerald-600]="tx.type === 'recette'" [class.text-rose-600]="tx.type === 'depense'">
                    {{ tx.type === 'recette' ? '+' : '-' }} {{ tx.amount }} DH
                  </td>
                  <td class="p-3.5 text-center">
                    <div class="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        (click)="editTransaction(tx)"
                        class="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-all cursor-pointer"
                        title="Modifier">
                        <mat-icon class="text-xs">edit</mat-icon>
                      </button>
                      <button
                        type="button"
                        (click)="deleteTransaction(tx.id)"
                        class="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-all cursor-pointer"
                        title="Supprimer">
                        <mat-icon class="text-xs">delete</mat-icon>
                      </button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="p-8 text-center text-slate-400 font-normal">
                    Aucune transaction enregistrée pour la date du {{ selectedDate() }}.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Add / Edit Modal -->
      @if (showModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
          <div class="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-5 border border-slate-200">
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 class="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <mat-icon [class.text-emerald-600]="modalForm.type === 'recette'" [class.text-rose-600]="modalForm.type === 'depense'">
                  {{ modalForm.type === 'recette' ? 'add_circle' : 'remove_circle' }}
                </mat-icon>
                {{ isEditing ? "Modifier l'Opération" : (modalForm.type === 'recette' ? 'Nouvel Encaissement' : 'Nouvelle Dépense Caisse') }}
              </h3>
              <button type="button" (click)="showModal.set(false)" class="text-slate-400 hover:text-slate-600 cursor-pointer">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <form (ngSubmit)="saveTransaction()" class="space-y-4 text-xs">
              <div>
                <label class="block font-bold text-slate-700 mb-1">Type de Mouvement *</label>
                <div class="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    (click)="setModalType('recette')"
                    class="py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 border transition-all cursor-pointer"
                    [class.bg-emerald-600]="modalForm.type === 'recette'"
                    [class.text-white]="modalForm.type === 'recette'"
                    [class.border-emerald-600]="modalForm.type === 'recette'"
                    [class.bg-slate-50]="modalForm.type !== 'recette'"
                    [class.text-slate-700]="modalForm.type !== 'recette'">
                    <mat-icon class="text-sm">arrow_downward</mat-icon> Recette
                  </button>
                  <button
                    type="button"
                    (click)="setModalType('depense')"
                    class="py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 border transition-all cursor-pointer"
                    [class.bg-rose-600]="modalForm.type === 'depense'"
                    [class.text-white]="modalForm.type === 'depense'"
                    [class.border-rose-600]="modalForm.type === 'depense'"
                    [class.bg-slate-50]="modalForm.type !== 'depense'"
                    [class.text-slate-700]="modalForm.type !== 'depense'">
                    <mat-icon class="text-sm">arrow_upward</mat-icon> Dépense
                  </button>
                </div>
              </div>

              <div>
                <label class="block font-bold text-slate-700 mb-1">Catégorie *</label>
                <select [(ngModel)]="modalForm.category" name="cat" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold focus:border-teal-600">
                  @if (modalForm.type === 'recette') {
                    <option value="Consultation">Consultation & Soins Actes</option>
                    <option value="Paiement Patient">Règlement / Avance Patient</option>
                    <option value="Autre">Autre Recette</option>
                  } @else {
                    <option value="Achat Stock">Fournitures & Consommables Médicaux</option>
                    <option value="Loyer">Loyer & Charges Fixes</option>
                    <option value="Laboratoire">Facture Laboratoire Prothésiste</option>
                    <option value="Salaires">Salaires Personnel</option>
                    <option value="Électricité">Eau / Électricité / Internet</option>
                    <option value="Autre">Autre Dépense / Divers</option>
                  }
                </select>
              </div>

              <div>
                <label class="block font-bold text-slate-700 mb-1">Motif / Description *</label>
                <input
                  type="text"
                  [(ngModel)]="modalForm.description"
                  name="desc"
                  required
                  placeholder="Ex: Achat gants, masques ou règlement patient..."
                  class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 focus:border-teal-600" />
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Montant (DH) *</label>
                  <input
                    type="number"
                    [(ngModel)]="modalForm.amount"
                    name="amt"
                    min="1"
                    required
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono font-bold text-slate-800 focus:border-teal-600" />
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Mode de Règlement *</label>
                  <select [(ngModel)]="modalForm.paymentMethod" name="meth" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold focus:border-teal-600">
                    <option value="especes">Espèces (Caisse)</option>
                    <option value="carte_bancaire">TPE (Carte Bancaire)</option>
                    <option value="cheque">Chèque Bancaire</option>
                    <option value="virement">Virement Bancaire</option>
                  </select>
                </div>
              </div>

              <div class="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button type="button" (click)="showModal.set(false)" class="px-4 py-2 font-bold text-slate-600 cursor-pointer">Annuler</button>
                <button type="submit" class="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-md cursor-pointer flex items-center gap-2">
                  <mat-icon class="text-sm">save</mat-icon>
                  {{ isEditing ? 'Enregistrer' : 'Ajouter au Journal' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

    </div>
  `
})
export class CashRegisterComponent {
  service = inject(DentalDataService);

  todayStr = new Date().toISOString().split('T')[0];
  selectedDate = signal<string>(this.todayStr);

  transactions = computed<CashTransaction[]>(() => {
    return this.service.cashTransactions();
  });

  filterType = 'all';
  searchQuery = '';

  showModal = signal<boolean>(false);
  isEditing = false;
  editingId: string | null = null;

  modalForm = {
    type: 'recette' as 'recette' | 'depense',
    category: 'Consultation' as 'Consultation' | 'Paiement Patient' | 'Achat Stock' | 'Loyer' | 'Laboratoire' | 'Salaires' | 'Électricité' | 'Autre',
    description: '',
    amount: 300,
    paymentMethod: 'especes' as 'especes' | 'cheque' | 'virement' | 'carte_bancaire'
  };

  dailyTransactions = computed(() => {
    const d = this.selectedDate();
    return this.transactions().filter(t => t.date === d);
  });

  dailyRecettes = computed(() => {
    return this.dailyTransactions()
      .filter(t => t.type === 'recette')
      .reduce((sum, t) => sum + t.amount, 0);
  });

  dailyDepenses = computed(() => {
    return this.dailyTransactions()
      .filter(t => t.type === 'depense')
      .reduce((sum, t) => sum + t.amount, 0);
  });

  dailySoldeEspeces = computed(() => {
    const recEsp = this.dailyTransactions()
      .filter(t => t.type === 'recette' && t.paymentMethod === 'especes')
      .reduce((sum, t) => sum + t.amount, 0);
    const depEsp = this.dailyTransactions()
      .filter(t => t.type === 'depense' && t.paymentMethod === 'especes')
      .reduce((sum, t) => sum + t.amount, 0);
    return recEsp - depEsp;
  });

  dailySoldeBancaire = computed(() => {
    return this.dailyTransactions()
      .filter(t => t.type === 'recette' && t.paymentMethod !== 'especes')
      .reduce((sum, t) => sum + t.amount, 0);
  });

  filteredTransactions = computed(() => {
    let list = this.dailyTransactions();
    if (this.filterType !== 'all') {
      list = list.filter(t => t.type === this.filterType);
    }
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(t => t.description.toLowerCase().includes(q) || t.category.toLowerCase().includes(q));
    }
    return list;
  });

  setModalType(type: 'recette' | 'depense') {
    this.modalForm.type = type;
    this.modalForm.category = type === 'recette' ? 'Consultation' : 'Achat Stock';
  }

  openAddModal(type: 'recette' | 'depense') {
    this.isEditing = false;
    this.editingId = null;
    this.modalForm = {
      type,
      category: type === 'recette' ? 'Consultation' : 'Achat Stock',
      description: '',
      amount: type === 'recette' ? 300 : 150,
      paymentMethod: 'especes'
    };
    this.showModal.set(true);
  }

  editTransaction(tx: CashTransaction) {
    this.isEditing = true;
    this.editingId = tx.id;
    this.modalForm = {
      type: tx.type as 'recette' | 'depense',
      category: tx.category as 'Consultation' | 'Paiement Patient' | 'Achat Stock' | 'Loyer' | 'Laboratoire' | 'Salaires' | 'Électricité' | 'Autre',
      description: tx.description,
      amount: tx.amount,
      paymentMethod: tx.paymentMethod as 'especes' | 'cheque' | 'virement' | 'carte_bancaire'
    };
    this.showModal.set(true);
  }

  async saveTransaction() {
    if (!this.modalForm.description.trim() || this.modalForm.amount <= 0) return;

    if (this.isEditing && this.editingId) {
      const tx = this.transactions().find(t => t.id === this.editingId);
      if (tx) {
        const updatedTx: CashTransaction = {
          ...tx,
          type: this.modalForm.type as 'recette' | 'depense' | 'transfert',
          category: this.modalForm.category,
          description: this.modalForm.description,
          amount: Number(this.modalForm.amount),
          paymentMethod: this.modalForm.paymentMethod,
          performedBy: this.service.currentUser().name
        };
        await this.service.updateCashTransaction(updatedTx);
      }
    } else {
      const newTx: CashTransaction = {
        id: `TX-${Date.now()}`,
        date: this.selectedDate(),
        type: this.modalForm.type as 'recette' | 'depense' | 'transfert',
        category: this.modalForm.category,
        description: this.modalForm.description,
        amount: Number(this.modalForm.amount),
        paymentMethod: this.modalForm.paymentMethod,
        performedBy: this.service.currentUser().name
      };
      await this.service.addCashTransaction(newTx);
    }

    this.showModal.set(false);
  }

  async deleteTransaction(id: string) {
    if (confirm('Voulez-vous vraiment supprimer cette opération du journal ?')) {
      await this.service.deleteCashTransaction(id);
    }
  }
}

