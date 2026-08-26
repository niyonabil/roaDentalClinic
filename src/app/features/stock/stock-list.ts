import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';
import { Product, Supplier, PurchaseOrder } from '../../core/models/dental.types';

@Component({
  selector: 'app-stock-list',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      
      <!-- Top Header Panel -->
      <div class="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2">
            <span class="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider">Stock & Achats</span>
            <span class="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md text-[10px] font-semibold border border-slate-200">Production Mode</span>
          </div>
          <h1 id="stock-title" class="text-xl font-bold text-slate-900 mt-2 flex items-center gap-2">
            <mat-icon class="text-blue-600">inventory_2</mat-icon>
            Gestion des Stocks & Chaîne d'Approvisionnement
          </h1>
          <p class="text-xs text-slate-500 mt-1">
            Pilotez les fiches fournisseurs, enregistrez les factures d'achat et automatisez les factures de vente aux patients.
          </p>
        </div>

        <div class="flex items-center gap-2 w-full md:w-auto">
          <button
            id="btn-add-product"
            type="button"
            (click)="openProductModal()"
            class="flex-1 md:flex-none px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-xs flex items-center justify-center gap-2 transition-all">
            <mat-icon class="text-base">add</mat-icon>
            + Nouveau Produit
          </button>
          <button
            id="btn-add-supplier"
            type="button"
            (click)="openSupplierModal()"
            class="flex-1 md:flex-none px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-lg shadow-xs flex items-center justify-center gap-2 transition-all">
            <mat-icon class="text-base">person_add</mat-icon>
            + Nouveau Fournisseur
          </button>
        </div>
      </div>

      <!-- Quick KPI Strip -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex items-center gap-3">
          <div class="p-3 rounded-lg bg-blue-50 text-blue-600">
            <mat-icon>shopping_bag</mat-icon>
          </div>
          <div>
            <p class="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Articles</p>
            <p class="text-lg font-bold text-slate-900">{{ service.products().length }}</p>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex items-center gap-3">
          <div class="p-3 rounded-lg bg-rose-50 text-rose-600">
            <mat-icon>dangerous</mat-icon>
          </div>
          <div>
            <p class="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Alertes Stock Bas</p>
            <p class="text-lg font-bold text-rose-700">{{ service.lowStockProducts().length }}</p>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex items-center gap-3">
          <div class="p-3 rounded-lg bg-emerald-50 text-emerald-600">
            <mat-icon>local_shipping</mat-icon>
          </div>
          <div>
            <p class="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Fournisseurs Actifs</p>
            <p class="text-lg font-bold text-slate-900">{{ service.suppliers().length }}</p>
          </div>
        </div>

        <div class="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex items-center gap-3">
          <div class="p-3 rounded-lg bg-amber-50 text-amber-600">
            <mat-icon>receipt_long</mat-icon>
          </div>
          <div>
            <p class="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Achats Enregistrés</p>
            <p class="text-lg font-bold text-slate-900">{{ service.purchaseOrders().length }}</p>
          </div>
        </div>
      </div>

      <!-- Tabbed Menu Structure -->
      <div class="border-b border-slate-200">
        <nav class="flex space-x-6 text-xs font-semibold" aria-label="Stock Tabs">
          <button
            id="tab-inventory"
            (click)="activeTab.set('inventory')"
            [class.border-blue-600]="activeTab() === 'inventory'"
            [class.text-blue-600]="activeTab() === 'inventory'"
            [class.border-transparent]="activeTab() !== 'inventory'"
            [class.text-slate-500]="activeTab() !== 'inventory'"
            class="py-3 px-1 border-b-2 font-bold transition-all flex items-center gap-1.5 cursor-pointer">
            <mat-icon class="text-base">inventory</mat-icon>
            Inventaire Stock Catalog
          </button>
          <button
            id="tab-purchases"
            (click)="activeTab.set('purchases')"
            [class.border-blue-600]="activeTab() === 'purchases'"
            [class.text-blue-600]="activeTab() === 'purchases'"
            [class.border-transparent]="activeTab() !== 'purchases'"
            [class.text-slate-500]="activeTab() !== 'purchases'"
            class="py-3 px-1 border-b-2 font-bold transition-all flex items-center gap-1.5 cursor-pointer">
            <mat-icon class="text-base">add_business</mat-icon>
            Achats & Factures Fournisseurs
          </button>
          <button
            id="tab-suppliers"
            (click)="activeTab.set('suppliers')"
            [class.border-blue-600]="activeTab() === 'suppliers'"
            [class.text-blue-600]="activeTab() === 'suppliers'"
            [class.border-transparent]="activeTab() !== 'suppliers'"
            [class.text-slate-500]="activeTab() !== 'suppliers'"
            class="py-3 px-1 border-b-2 font-bold transition-all flex items-center gap-1.5 cursor-pointer">
            <mat-icon class="text-base">supervisor_account</mat-icon>
            Gestion des Fournisseurs (CRUD)
          </button>
          <button
            id="tab-sales"
            (click)="activeTab.set('sales')"
            [class.border-blue-600]="activeTab() === 'sales'"
            [class.text-blue-600]="activeTab() === 'sales'"
            [class.border-transparent]="activeTab() !== 'sales'"
            [class.text-slate-500]="activeTab() !== 'sales'"
            class="py-3 px-1 border-b-2 font-bold transition-all flex items-center gap-1.5 cursor-pointer">
            <mat-icon class="text-base">point_of_sale</mat-icon>
            Ventes Patients & Soins
          </button>
        </nav>
      </div>

      <!-- TAB 1: INVENTORY CATALOG -->
      @if (activeTab() === 'inventory') {
        <div class="space-y-4">
          <!-- Filter Controls -->
          <div class="bg-white p-4 rounded-xl border border-slate-100 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="relative">
              <span class="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <mat-icon class="text-sm">search</mat-icon>
              </span>
              <input
                id="search-products"
                type="text"
                [(ngModel)]="searchQuery"
                placeholder="Rechercher une désignation, référence..."
                class="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
            </div>

            <div>
              <select
                id="filter-category"
                [(ngModel)]="selectedCategory"
                class="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-3 text-xs text-slate-800 focus:outline-none focus:border-blue-500">
                <option value="">Toutes les catégories</option>
                <option value="Consommable">Consommable</option>
                <option value="Anesthésie">Anesthésie</option>
                <option value="Orthodontie">Orthodontie</option>
                <option value="Infection Control">Infection Control</option>
                <option value="Prothèse">Prothèse</option>
                <option value="Instrument">Instrument</option>
              </select>
            </div>

            <div class="flex items-center gap-2">
              <label class="text-[11px] text-slate-500 font-medium flex items-center gap-1.5">
                <input
                  id="chk-only-alerts"
                  type="checkbox"
                  [(ngModel)]="onlyShowLowStock"
                  class="rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                Alertes de rupture uniquement
              </label>
            </div>
          </div>

          <!-- Product Table -->
          <div class="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs text-slate-700">
                <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] border-b border-slate-200">
                  <tr>
                    <th class="p-3.5">Référence</th>
                    <th class="p-3.5">Désignation</th>
                    <th class="p-3.5">Catégorie</th>
                    <th class="p-3.5">Conditionnement</th>
                    <th class="p-3.5 text-center">Stock Actuel</th>
                    <th class="p-3.5 text-center">Seuil Alerte</th>
                    <th class="p-3.5 text-right">Prix Achat</th>
                    <th class="p-3.5 text-right">Prix Vente Patient</th>
                    <th class="p-3.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (prod of filteredProducts(); track prod.id) {
                    <tr class="hover:bg-slate-50/50 transition-colors">
                      <td class="p-3.5 font-mono font-bold text-blue-600">{{ prod.reference }}</td>
                      <td class="p-3.5">
                        <p class="font-bold text-slate-900">{{ prod.designation }}</p>
                        <p class="text-[10px] text-slate-400">Emplacement: {{ prod.location || 'Non spécifié' }}</p>
                      </td>
                      <td class="p-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200/60">
                          {{ prod.category }}
                        </span>
                      </td>
                      <td class="p-3.5 text-slate-500">{{ prod.unit }}</td>
                      <td class="p-3.5 text-center font-mono">
                        <span
                          class="px-2.5 py-1 rounded-full text-xs font-bold border"
                          [class.bg-rose-50]="prod.quantityInStock <= prod.minStockAlert"
                          [class.border-rose-200]="prod.quantityInStock <= prod.minStockAlert"
                          [class.text-rose-700]="prod.quantityInStock <= prod.minStockAlert"
                          [class.bg-emerald-50]="prod.quantityInStock > prod.minStockAlert"
                          [class.border-emerald-200]="prod.quantityInStock > prod.minStockAlert"
                          [class.text-emerald-700]="prod.quantityInStock > prod.minStockAlert">
                          {{ prod.quantityInStock }}
                        </span>
                      </td>
                      <td class="p-3.5 text-center font-mono text-slate-500">{{ prod.minStockAlert }}</td>
                      <td class="p-3.5 text-right font-mono font-semibold text-slate-900">{{ prod.purchasePrice }} DH</td>
                      <td class="p-3.5 text-right font-mono font-bold text-blue-700">{{ prod.salePrice || 0 }} DH</td>
                      <td class="p-3.5 text-center">
                        <div class="flex items-center justify-center gap-1.5">
                          <button
                            [id]="'btn-edit-p-' + prod.id"
                            (click)="editProduct(prod)"
                            class="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Modifier">
                            <mat-icon class="text-base">edit</mat-icon>
                          </button>
                          <button
                            [id]="'btn-delete-p-' + prod.id"
                            (click)="deleteProduct(prod.id)"
                            class="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Supprimer">
                            <mat-icon class="text-base">delete</mat-icon>
                          </button>
                        </div>
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="9" class="p-8 text-center text-slate-400 text-xs">
                        <mat-icon class="text-slate-300 text-3xl block mx-auto mb-2">inventory_2</mat-icon>
                        Aucun produit ne correspond à vos critères de recherche.
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }

      <!-- TAB 2: PURCHASES & SUPPLIER INVOICES -->
      @if (activeTab() === 'purchases') {
        <div class="space-y-4">
          <!-- Actions & Info Header -->
          <div class="bg-white p-5 rounded-xl border border-slate-100 shadow-xs flex items-center justify-between">
            <div>
              <h3 class="text-sm font-bold text-slate-900">Suivi des Factures d'Achat (Fournisseurs)</h3>
              <p class="text-[11px] text-slate-500">Chaque achat de stock augmente automatiquement les quantités en inventaire et enregistre la dépense en caisse.</p>
            </div>
            <button
              id="btn-new-purchase"
              type="button"
              (click)="openPurchaseModal()"
              class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-xs flex items-center gap-1.5 transition-all">
              <mat-icon class="text-base">add_shopping_cart</mat-icon>
              + Nouvel Achat / Facture
            </button>
          </div>

          <!-- Purchase Orders Table -->
          <div class="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs text-slate-700">
                <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] border-b border-slate-200">
                  <tr>
                    <th class="p-3.5">Code Facture</th>
                    <th class="p-3.5">Date</th>
                    <th class="p-3.5">Fournisseur</th>
                    <th class="p-3.5">Articles commandés</th>
                    <th class="p-3.5 text-right">Montant Total</th>
                    <th class="p-3.5 text-center">Statut</th>
                    <th class="p-3.5 text-center">Règlement Caisse</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (order of service.purchaseOrders(); track order.id) {
                    <tr class="hover:bg-slate-50/50 transition-colors">
                      <td class="p-3.5 font-mono font-bold text-slate-950">{{ order.orderNumber }}</td>
                      <td class="p-3.5 text-slate-500 font-mono">{{ order.date }}</td>
                      <td class="p-3.5 font-bold text-slate-900">{{ order.supplierName }}</td>
                      <td class="p-3.5">
                        <ul class="list-disc list-inside text-[11px] text-slate-600">
                          @for (line of order.lines; track $index) {
                            <li>{{ line.productName }} (x{{ line.quantity }} - {{ line.unitPrice }} DH)</li>
                          }
                        </ul>
                      </td>
                      <td class="p-3.5 text-right font-mono font-bold text-slate-900">{{ order.totalAmount }} DH</td>
                      <td class="p-3.5 text-center">
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-50 border border-emerald-200 text-emerald-700">
                          Réceptionné
                        </span>
                      </td>
                      <td class="p-3.5 text-center">
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 border border-blue-200 text-blue-700">
                          Payé (Auto-Caisse)
                        </span>
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="7" class="p-8 text-center text-slate-400 text-xs">
                        <mat-icon class="text-slate-300 text-3xl block mx-auto mb-2">receipt</mat-icon>
                        Aucun achat ou facture fournisseur enregistré pour le moment.
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }

      <!-- TAB 3: SUPPLIERS CRUD PANEL -->
      @if (activeTab() === 'suppliers') {
        <div class="space-y-4">
          <!-- Suppliers Table -->
          <div class="bg-white rounded-xl border border-slate-100 shadow-xs overflow-hidden">
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs text-slate-700">
                <thead class="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] border-b border-slate-200">
                  <tr>
                    <th class="p-3.5">Raison Sociale / Nom</th>
                    <th class="p-3.5">Contact Référent</th>
                    <th class="p-3.5">Téléphone</th>
                    <th class="p-3.5">Email</th>
                    <th class="p-3.5">Ville</th>
                    <th class="p-3.5">Catégorie d'activité</th>
                    <th class="p-3.5">Identifiants (ICE/IF/RC)</th>
                    <th class="p-3.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (sup of service.suppliers(); track sup.id) {
                    <tr class="hover:bg-slate-50/50 transition-colors">
                      <td class="p-3.5 font-bold text-slate-900">{{ sup.name }}</td>
                      <td class="p-3.5 text-slate-600">{{ sup.contactPerson }}</td>
                      <td class="p-3.5 font-mono text-slate-800">{{ sup.phone }}</td>
                      <td class="p-3.5 text-slate-500 font-mono">{{ sup.email }}</td>
                      <td class="p-3.5 text-slate-600">{{ sup.city }}</td>
                      <td class="p-3.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200/60">
                          {{ sup.category || 'Général' }}
                        </span>
                      </td>
                      <td class="p-3.5 font-mono text-[10px] text-slate-500 space-y-0.5">
                        <p>ICE: {{ sup.ice || 'N/A' }}</p>
                        <p>IF: {{ sup.ifNumber || 'N/A' }}</p>
                      </td>
                      <td class="p-3.5 text-center">
                        <div class="flex items-center justify-center gap-1.5">
                          <button
                            [id]="'btn-edit-sup-' + sup.id"
                            (click)="editSupplier(sup)"
                            class="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Modifier">
                            <mat-icon class="text-base">edit</mat-icon>
                          </button>
                          <button
                            [id]="'btn-delete-sup-' + sup.id"
                            (click)="deleteSupplier(sup.id)"
                            class="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Supprimer">
                            <mat-icon class="text-base">delete</mat-icon>
                          </button>
                        </div>
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="8" class="p-8 text-center text-slate-400 text-xs">
                        <mat-icon class="text-slate-300 text-3xl block mx-auto mb-2">supervisor_account</mat-icon>
                        Aucun fournisseur enregistré. Cliquez sur "Nouveau Fournisseur" pour commencer.
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }

      <!-- TAB 4: SALES & USAGE FOR PATIENTS (AUTOMATED SALES BILLING) -->
      @if (activeTab() === 'sales') {
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          <!-- Explanation Panel -->
          <div class="bg-gradient-to-br from-slate-50 to-white p-5 rounded-2xl border border-slate-200/80 shadow-xs lg:col-span-1 space-y-4">
            <h3 class="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <mat-icon class="text-blue-600">info</mat-icon>
              Automatisation Ventes & Soins
            </h3>
            <p class="text-xs text-slate-600 leading-relaxed">
              Dès que vous enregistrez l'utilisation d'un produit médical ou d'un consommable sur un patient (lors d'un soin ou en vente directe) :
            </p>
            <ol class="list-decimal list-inside text-xs text-slate-600 space-y-2.5 pl-1">
              <li>Le <strong class="text-slate-900">stock est immédiatement décrémenté</strong> selon la quantité saisie.</li>
              <li>Une <strong class="text-blue-700">facture de vente officielle (Patient Invoice)</strong> est générée instantanément au tarif patient défini.</li>
              <li>Le <strong class="text-slate-900">solde (balance) du patient est incrémenté</strong> de la valeur de la vente.</li>
              <li>L'historique des mouvements de stock est mis à jour en temps réel avec un rapport d'audit propre.</li>
            </ol>
            <div class="p-3.5 bg-blue-50/60 border border-blue-100 rounded-lg">
              <p class="text-[11px] text-blue-800 font-medium">
                Cette intégration élimine la double saisie et garantit une rentabilité rigoureuse au cabinet.
              </p>
            </div>
          </div>

          <!-- Active Sales Form -->
          <div class="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs lg:col-span-2 space-y-4">
            <h3 class="text-sm font-bold text-slate-900 flex items-center gap-1.5 border-b border-slate-100 pb-2.5">
              <mat-icon class="text-blue-600 font-bold">add_shopping_cart</mat-icon>
              Enregistrer une Vente ou Utilisation de Produit (Soin Patient)
            </h3>

            <!-- Success/Error Signals -->
            @if (saleSuccessMessage()) {
              <div class="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold flex items-center gap-2">
                <mat-icon class="text-emerald-600">check_circle</mat-icon>
                {{ saleSuccessMessage() }}
              </div>
            }
            @if (saleErrorMessage()) {
              <div class="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs font-semibold flex items-center gap-2">
                <mat-icon class="text-rose-600">error</mat-icon>
                {{ saleErrorMessage() }}
              </div>
            }

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label class="block font-semibold text-slate-700 mb-1.5">1. Sélectionner le Patient *</label>
                <select
                  id="sale-patient-select"
                  [(ngModel)]="salePatientId"
                  class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500">
                  <option value="">-- Choisir un patient --</option>
                  @for (pat of service.patients(); track pat.id) {
                    <option [value]="pat.id">{{ pat.firstName }} {{ pat.lastName }} (CIN: {{ pat.identification.cin || 'N/A' }})</option>
                  }
                </select>
              </div>

              <div>
                <label class="block font-semibold text-slate-700 mb-1.5">2. Sélectionner l'Article/Produit *</label>
                <select
                  id="sale-product-select"
                  [(ngModel)]="saleProductId"
                  (change)="onSaleProductChanged()"
                  class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500">
                  <option value="">-- Choisir un produit --</option>
                  @for (prd of service.products(); track prd.id) {
                    <option [value]="prd.id">{{ prd.designation }} (Stock dispo: {{ prd.quantityInStock }} {{ prd.unit }})</option>
                  }
                </select>
              </div>

              <div>
                <label class="block font-semibold text-slate-700 mb-1.5">3. Quantité Utilisée / Vendue *</label>
                <input
                  id="sale-quantity"
                  type="number"
                  [(ngModel)]="saleQuantity"
                  min="1"
                  (input)="recalculateSaleTotal()"
                  class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
              </div>

              <div>
                <label class="block font-semibold text-slate-700 mb-1.5">Type de consommation</label>
                <div class="flex items-center gap-4 mt-2">
                  <label class="flex items-center gap-1.5 cursor-pointer">
                    <input
                      id="rdo-soin"
                      type="radio"
                      [value]="true"
                      [(ngModel)]="saleIsFromSoin"
                      class="text-blue-600 focus:ring-blue-500" />
                    Utilisé lors d'un Soin
                  </label>
                  <label class="flex items-center gap-1.5 cursor-pointer">
                    <input
                      id="rdo-vente"
                      type="radio"
                      [value]="false"
                      [(ngModel)]="saleIsFromSoin"
                      class="text-blue-600 focus:ring-blue-500" />
                    Vente Directe
                  </label>
                </div>
              </div>
            </div>

            <!-- Financial Summary Box -->
            @if (saleProductId) {
              <div class="p-4 bg-slate-50 border border-slate-200/60 rounded-xl space-y-1 text-xs">
                <div class="flex justify-between">
                  <span class="text-slate-500">Prix unitaire patient :</span>
                  <span class="font-mono font-bold text-slate-900">{{ selectedSaleProduct()?.salePrice || 0 }} DH</span>
                </div>
                <div class="flex justify-between border-t border-slate-200 pt-1.5">
                  <span class="font-bold text-slate-700">Total à facturer au patient :</span>
                  <span class="font-mono font-black text-blue-700 text-sm">{{ calculatedSaleTotal() }} DH</span>
                </div>
              </div>
            }

            <div class="flex justify-end pt-3">
              <button
                id="btn-submit-patient-sale"
                type="button"
                (click)="recordPatientSale()"
                [disabled]="!salePatientId || !saleProductId || saleQuantity < 1"
                class="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-semibold text-xs rounded-lg shadow-xs flex items-center gap-1.5 transition-all">
                <mat-icon>check_circle</mat-icon>
                Enregistrer & Générer la Facture Patient
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL A: CREATE & EDIT PRODUCT -->
      @if (showProductModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div class="bg-white border border-slate-100 text-slate-800 rounded-xl max-w-lg w-full p-6 shadow-xl relative">
            
            <div class="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 id="modal-product-title" class="text-base font-bold text-slate-900">
                {{ editingProduct() ? 'Modifier la Fiche Article' : 'Créer un Nouvel Article / Produit' }}
              </h3>
              <button
                id="btn-close-product-modal"
                type="button"
                (click)="closeProductModal()"
                class="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="space-y-3.5 text-xs max-h-[70vh] overflow-y-auto pr-1">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Désignation *</label>
                  <input
                    id="inp-p-designation"
                    type="text"
                    [(ngModel)]="productDesignation"
                    placeholder="Ex: Composite Filtek Supreme"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Référence *</label>
                  <input
                    id="inp-p-reference"
                    type="text"
                    [(ngModel)]="productReference"
                    placeholder="Ex: COMP-FLK-09"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Catégorie *</label>
                  <select
                    id="inp-p-category"
                    [(ngModel)]="productCategory"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500">
                    <option value="Consommable">Consommable</option>
                    <option value="Anesthésie">Anesthésie</option>
                    <option value="Orthodontie">Orthodontie</option>
                    <option value="Infection Control">Infection Control</option>
                    <option value="Prothèse">Prothèse</option>
                    <option value="Instrument">Instrument</option>
                  </select>
                </div>
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Conditionnement *</label>
                  <select
                    id="inp-p-unit"
                    [(ngModel)]="productUnit"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500">
                    <option value="boite">Boîte</option>
                    <option value="flacon">Flacon</option>
                    <option value="unite">Unité</option>
                    <option value="paquet">Paquet</option>
                    <option value="rouleau">Rouleau</option>
                    <option value="carpule">Carpule</option>
                    <option value="tube">Tube</option>
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Prix Achat unitaire (DH) *</label>
                  <input
                    id="inp-p-purchase"
                    type="number"
                    [(ngModel)]="productPurchasePrice"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Prix Vente Patient (DH) *</label>
                  <input
                    id="inp-p-sale"
                    type="number"
                    [(ngModel)]="productSalePrice"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Seuil Alerte Stock Bas *</label>
                  <input
                    id="inp-p-min"
                    type="number"
                    [(ngModel)]="productMinStock"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Quantité Initiale en Stock</label>
                  <input
                    id="inp-p-qty"
                    type="number"
                    [(ngModel)]="productQuantityInStock"
                    [disabled]="!!editingProduct()"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Fournisseur d'Origine</label>
                  <select
                    id="inp-p-supplier"
                    [(ngModel)]="productSupplierId"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500">
                    <option value="">Aucun</option>
                    @for (sup of service.suppliers(); track sup.id) {
                      <option [value]="sup.id">{{ sup.name }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Localisation clinique (Tiroir...)</label>
                  <input
                    id="inp-p-location"
                    type="text"
                    [(ngModel)]="productLocation"
                    placeholder="Ex: Armoire B, Tiroir 3"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                </div>
              </div>
            </div>

            <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 mt-5">
              <button
                id="btn-cancel-p-modal"
                type="button"
                (click)="closeProductModal()"
                class="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800">
                Annuler
              </button>
              <button
                id="btn-save-product"
                type="button"
                (click)="saveProduct()"
                [disabled]="!productDesignation || !productReference"
                class="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-xs">
                {{ editingProduct() ? 'Enregistrer Modifications' : "Créer l'Article" }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL B: CREATE & EDIT SUPPLIER -->
      @if (showSupplierModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div class="bg-white border border-slate-100 text-slate-800 rounded-xl max-w-lg w-full p-6 shadow-xl relative">
            
            <div class="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 id="modal-supplier-title" class="text-base font-bold text-slate-900">
                {{ editingSupplier() ? 'Modifier la fiche Fournisseur' : 'Nouveau Fournisseur (Fiche CRUD)' }}
              </h3>
              <button
                id="btn-close-supplier-modal"
                type="button"
                (click)="closeSupplierModal()"
                class="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="space-y-3 text-xs max-h-[70vh] overflow-y-auto pr-1">
              <div>
                <label class="block font-semibold text-slate-700 mb-1">Raison Sociale / Entreprise *</label>
                <input
                  id="inp-s-name"
                  type="text"
                  [(ngModel)]="supplierName"
                  placeholder="Ex: Dental Depot Maroc"
                  class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Nom du Contact Référent *</label>
                  <input
                    id="inp-s-contact"
                    type="text"
                    [(ngModel)]="supplierContact"
                    placeholder="Ex: Karim Bensalah"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Téléphone *</label>
                  <input
                    id="inp-s-phone"
                    type="text"
                    [(ngModel)]="supplierPhone"
                    placeholder="Ex: +212 522 99 88 77"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Email *</label>
                  <input
                    id="inp-s-email"
                    type="email"
                    [(ngModel)]="supplierEmail"
                    placeholder="Ex: commercial@depot.ma"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Ville *</label>
                  <input
                    id="inp-s-city"
                    type="text"
                    [(ngModel)]="supplierCity"
                    placeholder="Ex: Casablanca"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Catégorie d'activité</label>
                  <input
                    id="inp-s-category"
                    type="text"
                    [(ngModel)]="supplierCategory"
                    placeholder="Ex: Consommables, Implants, Endodontie"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">ICE (Identifiant Commun)</label>
                  <input
                    id="inp-s-ice"
                    type="text"
                    [(ngModel)]="supplierIce"
                    placeholder="Ex: 001567891000034"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                </div>
              </div>
            </div>

            <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 mt-5">
              <button
                id="btn-cancel-s-modal"
                type="button"
                (click)="closeSupplierModal()"
                class="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800">
                Annuler
              </button>
              <button
                id="btn-save-supplier"
                type="button"
                (click)="saveSupplier()"
                [disabled]="!supplierName || !supplierPhone"
                class="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-xs">
                Enregistrer Fournisseur
              </button>
            </div>
          </div>
        </div>
      }

      <!-- MODAL C: RECORD NEW PURCHASE ORDER / SUPPLIER INVOICE -->
      @if (showPurchaseModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in">
          <div class="bg-white border border-slate-100 text-slate-800 rounded-xl max-w-2xl w-full p-6 shadow-xl relative">
            
            <div class="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 id="modal-purchase-title" class="text-base font-bold text-slate-900 flex items-center gap-1.5">
                <mat-icon class="text-blue-600">receipt</mat-icon>
                Saisir une Facture d'Achat & Réception de Stock
              </h3>
              <button
                id="btn-close-purchase-modal"
                type="button"
                (click)="closePurchaseModal()"
                class="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="space-y-4 text-xs">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Fournisseur Émetteur *</label>
                  <select
                    id="inp-pur-supplier"
                    [(ngModel)]="purchaseSupplierId"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500">
                    <option value="">-- Choisir le fournisseur --</option>
                    @for (s of service.suppliers(); track s.id) {
                      <option [value]="s.id">{{ s.name }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block font-semibold text-slate-700 mb-1">Date de Facturation / Réception *</label>
                  <input
                    id="inp-pur-date"
                    type="date"
                    [(ngModel)]="purchaseDate"
                    class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              <!-- Purchase lines list -->
              <div class="space-y-2">
                <div class="flex items-center justify-between">
                  <span class="block font-bold text-slate-700">Détails des articles reçus</span>
                  <button
                    id="btn-add-item-line"
                    type="button"
                    (click)="addPurchaseLine()"
                    class="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 text-[11px] cursor-pointer">
                    <mat-icon class="text-sm">add_circle</mat-icon>
                    Ajouter une ligne
                  </button>
                </div>

                <div class="max-h-[30vh] overflow-y-auto space-y-2.5 pr-1 border border-slate-100 p-2 rounded-lg bg-slate-50/50">
                  @for (line of purchaseLines(); track $index) {
                    <div class="grid grid-cols-12 gap-2 items-center bg-white p-2 rounded-lg border border-slate-200/60 shadow-2xs">
                      <div class="col-span-6">
                        <select
                          [id]="'line-prd-' + $index"
                          [(ngModel)]="line.productId"
                          class="w-full bg-slate-50 border border-slate-200 rounded-md p-1.5 text-xs text-slate-800 focus:outline-none">
                          <option value="">-- Choisir un produit --</option>
                          @for (p of service.products(); track p.id) {
                            <option [value]="p.id">{{ p.designation }}</option>
                          }
                        </select>
                      </div>

                      <div class="col-span-2">
                        <input
                          [id]="'line-qty-' + $index"
                          type="number"
                          [(ngModel)]="line.quantity"
                          min="1"
                          placeholder="Qté"
                          class="w-full bg-slate-50 border border-slate-200 rounded-md p-1.5 text-xs text-slate-800 text-center focus:outline-none" />
                      </div>

                      <div class="col-span-3">
                        <input
                          [id]="'line-price-' + $index"
                          type="number"
                          [(ngModel)]="line.unitPrice"
                          min="0"
                          placeholder="Prix (DH)"
                          class="w-full bg-slate-50 border border-slate-200 rounded-md p-1.5 text-xs text-slate-800 text-right focus:outline-none" />
                      </div>

                      <div class="col-span-1 text-center">
                        <button
                          [id]="'line-del-' + $index"
                          type="button"
                          (click)="removePurchaseLine($index)"
                          class="p-1 text-rose-600 hover:bg-rose-50 rounded-md">
                          <mat-icon class="text-base">delete</mat-icon>
                        </button>
                      </div>
                    </div>
                  } @empty {
                    <p class="text-center text-slate-400 py-4 text-[11px]">Aucun article sélectionné. Veuillez cliquer sur "Ajouter une ligne".</p>
                  }
                </div>
              </div>

              <!-- Invoice Total Display -->
              <div class="flex justify-between items-center p-3.5 bg-blue-50 border border-blue-100 rounded-xl">
                <span class="font-bold text-blue-900">Montant Total de la Facture :</span>
                <span class="font-mono font-black text-blue-800 text-base">{{ calculatedPurchaseTotal() }} DH</span>
              </div>
            </div>

            <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 mt-5">
              <button
                id="btn-cancel-pur-modal"
                type="button"
                (click)="closePurchaseModal()"
                class="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800">
                Annuler
              </button>
              <button
                id="btn-save-purchase"
                type="button"
                (click)="savePurchaseOrder()"
                [disabled]="!purchaseSupplierId || purchaseLines().length === 0"
                class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-xs flex items-center gap-1 transition-all">
                <mat-icon class="text-sm">check_circle</mat-icon>
                Enregistrer l'Achat & Valider l'Entrée
              </button>
            </div>
          </div>
        </div>
      }

    </div>
  `
})
export class StockListComponent {
  service = inject(DentalDataService);

  // States
  activeTab = signal<'inventory' | 'purchases' | 'suppliers' | 'sales'>('inventory');
  
  // Search and Filters
  searchQuery = '';
  selectedCategory = '';
  onlyShowLowStock = false;

  // Product modal form fields
  showProductModal = signal<boolean>(false);
  editingProduct = signal<Product | null>(null);
  productDesignation = '';
  productReference = '';
  productCategory: Product['category'] = 'Consommable';
  productUnit: Product['unit'] = 'unite';
  productMinStock = 5;
  productMaxStock = 100;
  productPurchasePrice = 0;
  productSalePrice = 0;
  productQuantityInStock = 0;
  productSupplierId = '';
  productLocation = '';

  // Supplier modal form fields
  showSupplierModal = signal<boolean>(false);
  editingSupplier = signal<Supplier | null>(null);
  supplierName = '';
  supplierContact = '';
  supplierPhone = '';
  supplierEmail = '';
  supplierCity = '';
  supplierCategory = '';
  supplierIce = '';

  // Purchase Order modal form fields
  showPurchaseModal = signal<boolean>(false);
  purchaseSupplierId = '';
  purchaseDate = new Date().toISOString().split('T')[0];
  purchaseLines = signal<{ productId: string; quantity: number; unitPrice: number }[]>([]);

  // Patient Sales form fields
  salePatientId = '';
  saleProductId = '';
  saleQuantity = 1;
  saleIsFromSoin = true;
  saleSuccessMessage = signal<string>('');
  saleErrorMessage = signal<string>('');

  // Selected patient sale helper signals
  selectedSaleProduct = computed(() => {
    return this.service.products().find(p => p.id === this.saleProductId);
  });

  calculatedSaleTotal = computed(() => {
    const p = this.selectedSaleProduct();
    if (!p) return 0;
    return (p.salePrice || 0) * this.saleQuantity;
  });

  // --- FILTERS LOGIC ---
  filteredProducts = computed(() => {
    let prods = this.service.products();

    // Query filter
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      prods = prods.filter(p => 
        p.designation.toLowerCase().includes(q) || 
        p.reference.toLowerCase().includes(q)
      );
    }

    // Category filter
    if (this.selectedCategory) {
      prods = prods.filter(p => p.category === this.selectedCategory);
    }

    // Low stock filter
    if (this.onlyShowLowStock) {
      prods = prods.filter(p => p.quantityInStock <= p.minStockAlert);
    }

    return prods;
  });

  // --- PRODUCT CATALOG OPERATIONS ---
  openProductModal() {
    this.editingProduct.set(null);
    this.productDesignation = '';
    this.productReference = '';
    this.productCategory = 'Consommable';
    this.productUnit = 'unite';
    this.productMinStock = 5;
    this.productMaxStock = 100;
    this.productPurchasePrice = 0;
    this.productSalePrice = 0;
    this.productQuantityInStock = 0;
    this.productSupplierId = '';
    this.productLocation = '';
    this.showProductModal.set(true);
  }

  editProduct(prod: Product) {
    this.editingProduct.set(prod);
    this.productDesignation = prod.designation;
    this.productReference = prod.reference;
    this.productCategory = prod.category;
    this.productUnit = prod.unit;
    this.productMinStock = prod.minStockAlert;
    this.productMaxStock = prod.maxStockLimit;
    this.productPurchasePrice = prod.purchasePrice;
    this.productSalePrice = prod.salePrice || 0;
    this.productQuantityInStock = prod.quantityInStock;
    this.productSupplierId = prod.supplierId || '';
    this.productLocation = prod.location || '';
    this.showProductModal.set(true);
  }

  closeProductModal() {
    this.showProductModal.set(false);
  }

  saveProduct() {
    const selectedSupName = this.service.suppliers().find(s => s.id === this.productSupplierId)?.name || '';
    
    const productPayload: Omit<Product, 'id'> = {
      code: this.productReference,
      reference: this.productReference,
      designation: this.productDesignation,
      category: this.productCategory,
      supplierId: this.productSupplierId,
      supplierName: selectedSupName,
      unit: this.productUnit,
      quantityInStock: this.productQuantityInStock,
      minStockAlert: this.productMinStock,
      maxStockLimit: this.productMaxStock,
      purchasePrice: this.productPurchasePrice,
      salePrice: this.productSalePrice,
      location: this.productLocation,
      batches: this.editingProduct()?.batches || []
    };

    if (this.editingProduct()) {
      this.service.updateProduct(this.editingProduct()!.id, productPayload);
    } else {
      this.service.addProduct(productPayload);
    }

    this.closeProductModal();
  }

  deleteProduct(id: string) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet article du catalogue de stock ?')) {
      this.service.deleteProduct(id);
    }
  }

  // --- SUPPLIER CRUD OPERATIONS ---
  openSupplierModal() {
    this.editingSupplier.set(null);
    this.supplierName = '';
    this.supplierContact = '';
    this.supplierPhone = '';
    this.supplierEmail = '';
    this.supplierCity = 'Casablanca';
    this.supplierCategory = '';
    this.supplierIce = '';
    this.showSupplierModal.set(true);
  }

  editSupplier(sup: Supplier) {
    this.editingSupplier.set(sup);
    this.supplierName = sup.name || sup.companyName || '';
    this.supplierContact = sup.contactPerson;
    this.supplierPhone = sup.phone;
    this.supplierEmail = sup.email;
    this.supplierCity = sup.city;
    this.supplierCategory = sup.category || '';
    this.supplierIce = sup.ice || '';
    this.showSupplierModal.set(true);
  }

  closeSupplierModal() {
    this.showSupplierModal.set(false);
  }

  saveSupplier() {
    const supplierPayload: Omit<Supplier, 'id'> = {
      name: this.supplierName,
      companyName: this.supplierName,
      contactPerson: this.supplierContact,
      phone: this.supplierPhone,
      email: this.supplierEmail,
      city: this.supplierCity,
      category: this.supplierCategory,
      ice: this.supplierIce
    };

    if (this.editingSupplier()) {
      this.service.updateSupplier(this.editingSupplier()!.id, supplierPayload);
    } else {
      this.service.addSupplier(supplierPayload);
    }

    this.closeSupplierModal();
  }

  deleteSupplier(id: string) {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce fournisseur ?')) {
      this.service.deleteSupplier(id);
    }
  }

  // --- PURCHASES (SUPPLIER INVOICES) OPERATIONS ---
  openPurchaseModal() {
    this.purchaseSupplierId = '';
    this.purchaseDate = new Date().toISOString().split('T')[0];
    this.purchaseLines.set([]);
    this.showPurchaseModal.set(true);
  }

  closePurchaseModal() {
    this.showPurchaseModal.set(false);
  }

  addPurchaseLine() {
    this.purchaseLines.update(lines => [
      ...lines,
      { productId: '', quantity: 1, unitPrice: 0 }
    ]);
  }

  removePurchaseLine(index: number) {
    this.purchaseLines.update(lines => lines.filter((_, i) => i !== index));
  }

  calculatedPurchaseTotal() {
    return this.purchaseLines().reduce((sum, line) => sum + (line.quantity * line.unitPrice), 0);
  }

  savePurchaseOrder() {
    const activeSup = this.service.suppliers().find(s => s.id === this.purchaseSupplierId);
    if (!activeSup) return;

    // Build lines with designations
    const finalizedLines = this.purchaseLines().map(line => {
      const prodName = this.service.products().find(p => p.id === line.productId)?.designation || 'Produit';
      return {
        productId: line.productId,
        productName: prodName,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        total: line.quantity * line.unitPrice
      };
    });

    const totalAmount = this.calculatedPurchaseTotal();

    const orderPayload: Omit<PurchaseOrder, 'id' | 'orderNumber'> = {
      supplierId: this.purchaseSupplierId,
      supplierName: activeSup.name || activeSup.companyName || 'Fournisseur',
      date: this.purchaseDate,
      lines: finalizedLines,
      totalAmount,
      status: 'recue'
    };

    this.service.addPurchaseOrder(orderPayload);
    this.closePurchaseModal();
    this.activeTab.set('inventory'); // Go to inventory to inspect new quantities
  }

  // --- PATIENT SALES & USAGE OPERATIONS ---
  onSaleProductChanged() {
    this.saleQuantity = 1;
    this.recalculateSaleTotal();
  }

  recalculateSaleTotal() {
    // Computed does this dynamically
  }

  recordPatientSale() {
    this.saleSuccessMessage.set('');
    this.saleErrorMessage.set('');

    const success = this.service.recordProductSaleToPatient(
      this.saleProductId,
      this.saleQuantity,
      this.salePatientId,
      this.saleIsFromSoin
    );

    if (success) {
      const prod = this.service.products().find(p => p.id === this.saleProductId);
      const patient = this.service.patients().find(p => p.id === this.salePatientId);
      this.saleSuccessMessage.set(`Vente validée ! Une facture de ${this.calculatedSaleTotal()} DH a été générée pour le patient ${patient?.firstName} ${patient?.lastName}. Le stock de ${prod?.designation} a été décrémenté.`);
      // Reset form
      this.salePatientId = '';
      this.saleProductId = '';
      this.saleQuantity = 1;
    } else {
      this.saleErrorMessage.set(`Erreur lors de l'enregistrement de la vente. Veuillez vérifier que la quantité demandée est disponible en stock.`);
    }
  }
}
