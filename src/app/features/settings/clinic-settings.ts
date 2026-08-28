import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';
import { TenantDatabaseService } from '../../core/services/tenant-database.service';
import { FirebaseService } from '../../core/services/firebase.service';
import { DatabaseConfigService } from '../../core/services/database-config.service';
import { DatabaseProvisioningService } from '../../core/services/database-provisioning.service';
import { DatabaseEngine, TenantDatabaseCredentials, CabinetSchemaBlueprint, DatabaseMigrationReport, DentalAct } from '../../core/models/dental.types';

@Component({
  selector: 'app-clinic-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      
      <!-- Top Header with Medical Teal & Emerald Styling -->
      <div
        [class.bg-white]="service.themeMode() === 'light-medical'"
        [class.border-teal-100]="service.themeMode() === 'light-medical'"
        [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
        [class.border-slate-800]="service.themeMode() === 'dark-medical'"
        class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl border shadow-sm">
        <div>
          <div class="flex items-center gap-2 mb-1">
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-teal-100 text-teal-800 uppercase tracking-wider flex items-center gap-1">
              <span class="w-1.5 h-1.5 rounded-full bg-teal-600 animate-pulse"></span>
              SaaS Multi-Tenant Cloud & On-Premise
            </span>
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-700 uppercase tracking-wider">
              Cabinet Actif : {{ tenantService.activeTenant().tenantCode }}
            </span>
            <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase"
              [class.bg-amber-100]="tenantService.activeTenant().dbEngine === 'cloud_firestore'"
              [class.text-amber-900]="tenantService.activeTenant().dbEngine === 'cloud_firestore'"
              [class.bg-blue-100]="tenantService.activeTenant().dbEngine === 'sqlserver'"
              [class.text-blue-900]="tenantService.activeTenant().dbEngine === 'sqlserver'"
              [class.bg-emerald-100]="tenantService.activeTenant().dbEngine === 'sqlite'"
              [class.text-emerald-900]="tenantService.activeTenant().dbEngine === 'sqlite'">
              {{ tenantService.activeTenant().dbEngine }}
            </span>
          </div>
          <h2
            [class.text-slate-900]="service.themeMode() === 'light-medical'"
            [class.text-white]="service.themeMode() === 'dark-medical'"
            class="text-xl font-extrabold flex items-center gap-2">
            <mat-icon class="text-teal-600">settings_suggest</mat-icon>
            Configuration & Base de Données Multi-Tenant SaaS
          </h2>
          <p class="text-xs text-slate-500 mt-0.5">
            Support multi-moteurs (Cloud Firestore, SQLite 3, Microsoft SQL Server, PostgreSQL) avec provisioning automatique et migration inter-bases.
          </p>
        </div>

        <div class="flex items-center gap-3">
          <button
            type="button"
            (click)="openNewTenantModal()"
            class="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-600/25 flex items-center gap-2 transition-all cursor-pointer">
            <mat-icon class="text-base">add_business</mat-icon>
            Créer un Nouveau Cabinet
          </button>

          <button
            type="button"
            (click)="saveSettings()"
            class="px-4 py-2.5 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-teal-600/25 flex items-center gap-2 transition-all cursor-pointer">
            <mat-icon class="text-base">save</mat-icon>
            Enregistrer
          </button>
        </div>
      </div>

      <!-- Settings Navigation Tabs with Medical Theme -->
      <div class="flex flex-wrap border-b border-teal-100 gap-2 text-xs font-bold pb-2">
        <button
          type="button"
          (click)="activeTab.set('TENANT_DB')"
          [class.bg-teal-600]="activeTab() === 'TENANT_DB'"
          [class.text-white]="activeTab() === 'TENANT_DB'"
          [class.bg-teal-50]="activeTab() !== 'TENANT_DB' && service.themeMode() === 'light-medical'"
          [class.text-teal-800]="activeTab() !== 'TENANT_DB' && service.themeMode() === 'light-medical'"
          [class.bg-slate-800]="activeTab() !== 'TENANT_DB' && service.themeMode() === 'dark-medical'"
          [class.text-slate-300]="activeTab() !== 'TENANT_DB' && service.themeMode() === 'dark-medical'"
          class="px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-xs">
          <mat-icon class="text-base">dns</mat-icon>
          1. Instances & Moteurs BD ({{ tenantService.tenants().length }})
        </button>

        <button
          type="button"
          (click)="activeTab.set('SCHEMAS_VIEWS')"
          [class.bg-teal-600]="activeTab() === 'SCHEMAS_VIEWS'"
          [class.text-white]="activeTab() === 'SCHEMAS_VIEWS'"
          [class.bg-teal-50]="activeTab() !== 'SCHEMAS_VIEWS' && service.themeMode() === 'light-medical'"
          [class.text-teal-800]="activeTab() !== 'SCHEMAS_VIEWS' && service.themeMode() === 'light-medical'"
          [class.bg-slate-800]="activeTab() !== 'SCHEMAS_VIEWS' && service.themeMode() === 'dark-medical'"
          [class.text-slate-300]="activeTab() !== 'SCHEMAS_VIEWS' && service.themeMode() === 'dark-medical'"
          class="px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-xs">
          <mat-icon class="text-base">schema</mat-icon>
          2. Schémas, Vues & Requêtes Actives
        </button>

        <button
          type="button"
          (click)="activeTab.set('MIGRATION')"
          [class.bg-teal-600]="activeTab() === 'MIGRATION'"
          [class.text-white]="activeTab() === 'MIGRATION'"
          [class.bg-teal-50]="activeTab() !== 'MIGRATION' && service.themeMode() === 'light-medical'"
          [class.text-teal-800]="activeTab() !== 'MIGRATION' && service.themeMode() === 'light-medical'"
          [class.bg-slate-800]="activeTab() !== 'MIGRATION' && service.themeMode() === 'dark-medical'"
          [class.text-slate-300]="activeTab() !== 'MIGRATION' && service.themeMode() === 'dark-medical'"
          class="px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-xs">
          <mat-icon class="text-base">transform</mat-icon>
          3. Assistant de Migration Inter-Bases
        </button>

        <button
          type="button"
          (click)="activeTab.set('ISOLATION_AUDIT')"
          [class.bg-teal-600]="activeTab() === 'ISOLATION_AUDIT'"
          [class.text-white]="activeTab() === 'ISOLATION_AUDIT'"
          [class.bg-teal-50]="activeTab() !== 'ISOLATION_AUDIT' && service.themeMode() === 'light-medical'"
          [class.text-teal-800]="activeTab() !== 'ISOLATION_AUDIT' && service.themeMode() === 'light-medical'"
          [class.bg-slate-800]="activeTab() !== 'ISOLATION_AUDIT' && service.themeMode() === 'dark-medical'"
          [class.text-slate-300]="activeTab() !== 'ISOLATION_AUDIT' && service.themeMode() === 'dark-medical'"
          class="px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-xs">
          <mat-icon class="text-base">security</mat-icon>
          4. Audit d'Isolation Multi-Tenant
        </button>

        <button
          type="button"
          (click)="activeTab.set('CABINET')"
          [class.bg-teal-600]="activeTab() === 'CABINET'"
          [class.text-white]="activeTab() === 'CABINET'"
          [class.bg-teal-50]="activeTab() !== 'CABINET' && service.themeMode() === 'light-medical'"
          [class.text-teal-800]="activeTab() !== 'CABINET' && service.themeMode() === 'light-medical'"
          [class.bg-slate-800]="activeTab() !== 'CABINET' && service.themeMode() === 'dark-medical'"
          [class.text-slate-300]="activeTab() !== 'CABINET' && service.themeMode() === 'dark-medical'"
          class="px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-xs">
          <mat-icon class="text-base">business</mat-icon>
          🏢 5. Configuration Cabinet & Informations Légales (Raison Sociale, ICE, INPE)
        </button>

        <button
          type="button"
          (click)="activeTab.set('THEME')"
          [class.bg-teal-600]="activeTab() === 'THEME'"
          [class.text-white]="activeTab() === 'THEME'"
          [class.bg-teal-50]="activeTab() !== 'THEME' && service.themeMode() === 'light-medical'"
          [class.text-teal-800]="activeTab() !== 'THEME' && service.themeMode() === 'light-medical'"
          [class.bg-slate-800]="activeTab() !== 'THEME' && service.themeMode() === 'dark-medical'"
          [class.text-slate-300]="activeTab() !== 'THEME' && service.themeMode() === 'dark-medical'"
          class="px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-xs">
          <mat-icon class="text-base">palette</mat-icon>
          6. Thème Médical Vert / Bleu
        </button>

        <button
          type="button"
          (click)="activeTab.set('BACKUP')"
          [class.bg-teal-600]="activeTab() === 'BACKUP'"
          [class.text-white]="activeTab() === 'BACKUP'"
          [class.bg-teal-50]="activeTab() !== 'BACKUP' && service.themeMode() === 'light-medical'"
          [class.text-teal-800]="activeTab() !== 'BACKUP' && service.themeMode() === 'light-medical'"
          [class.bg-slate-800]="activeTab() !== 'BACKUP' && service.themeMode() === 'dark-medical'"
          [class.text-slate-300]="activeTab() !== 'BACKUP' && service.themeMode() === 'dark-medical'"
          class="px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-xs">
          <mat-icon class="text-base">cloud_sync</mat-icon>
          7. Sauvegardes JSON & DDL
        </button>

        <button
          type="button"
          (click)="activeTab.set('CHAIRS')"
          [class.bg-teal-600]="activeTab() === 'CHAIRS'"
          [class.text-white]="activeTab() === 'CHAIRS'"
          [class.bg-teal-50]="activeTab() !== 'CHAIRS' && service.themeMode() === 'light-medical'"
          [class.text-teal-800]="activeTab() !== 'CHAIRS' && service.themeMode() === 'light-medical'"
          [class.bg-slate-800]="activeTab() !== 'CHAIRS' && service.themeMode() === 'dark-medical'"
          [class.text-slate-300]="activeTab() !== 'CHAIRS' && service.themeMode() === 'dark-medical'"
          class="px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-xs">
          <mat-icon class="text-base">chair</mat-icon>
          💺 8. Gestion des Fauteuils
        </button>

        <button
          type="button"
          (click)="activeTab.set('ABOUT_GUIDE')"
          [class.bg-teal-600]="activeTab() === 'ABOUT_GUIDE'"
          [class.text-white]="activeTab() === 'ABOUT_GUIDE'"
          [class.bg-teal-50]="activeTab() !== 'ABOUT_GUIDE' && service.themeMode() === 'light-medical'"
          [class.text-teal-800]="activeTab() !== 'ABOUT_GUIDE' && service.themeMode() === 'light-medical'"
          [class.bg-slate-800]="activeTab() !== 'ABOUT_GUIDE' && service.themeMode() === 'dark-medical'"
          [class.text-slate-300]="activeTab() !== 'ABOUT_GUIDE' && service.themeMode() === 'dark-medical'"
          class="px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-xs">
          <mat-icon class="text-base">info</mat-icon>
          À Propos & Guide
        </button>

        <button
          type="button"
          (click)="activeTab.set('NOMENCLATURE')"
          [class.bg-teal-600]="activeTab() === 'NOMENCLATURE'"
          [class.text-white]="activeTab() === 'NOMENCLATURE'"
          [class.bg-teal-50]="activeTab() !== 'NOMENCLATURE' && service.themeMode() === 'light-medical'"
          [class.text-teal-800]="activeTab() !== 'NOMENCLATURE' && service.themeMode() === 'light-medical'"
          [class.bg-slate-800]="activeTab() !== 'NOMENCLATURE' && service.themeMode() === 'dark-medical'"
          [class.text-slate-300]="activeTab() !== 'NOMENCLATURE' && service.themeMode() === 'dark-medical'"
          class="px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-xs">
          <mat-icon class="text-base">assignment</mat-icon>
          📋 9. Nomenclature CNSS & Actes
        </button>
      </div>

      <!-- Provisioning Notification Banner -->
      @if (tenantService.lastProvisioningResult(); as prov) {
        <div class="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-300 dark:border-emerald-700 text-xs space-y-2 animate-fade-in shadow-sm">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 font-black text-emerald-900 dark:text-emerald-200 text-sm">
              <mat-icon class="text-emerald-600">auto_fix_high</mat-icon>
              <span>Provisioning Automatique Réussi : [{{ prov.tenantName }}] sur {{ prov.engine }}</span>
            </div>
            <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold">
              {{ prov.timestamp }}
            </span>
          </div>
          <div class="flex flex-wrap items-center gap-3 text-[11px] font-bold text-slate-700 dark:text-slate-300">
            <span class="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-emerald-200">
              📊 {{ prov.tablesCount }} Tables & Collections initialisées
            </span>
            <span class="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-emerald-200">
              👁️ {{ prov.viewsCount }} Vues & Projections prêtes
            </span>
            <span class="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-emerald-200">
              ⚡ {{ prov.queriesCount }} Requêtes & Procédures stockées
            </span>
          </div>
          <details class="cursor-pointer text-[11px] text-slate-600 dark:text-slate-400">
            <summary class="font-bold text-teal-700 dark:text-teal-300 hover:underline">Voir les logs de provisioning DDL ({{ prov.logs.length }} étapes)</summary>
            <div class="mt-2 p-3 bg-slate-900 text-emerald-400 font-mono text-[10px] rounded-xl space-y-1 max-h-36 overflow-y-auto">
              @for (log of prov.logs; track log) {
                <div>{{ log }}</div>
              }
            </div>
          </details>
        </div>
      }

      <!-- TAB 1: SAAS MULTI-TENANT DYNAMIC DATABASE CREDENTIALS & INSTANCES -->
      @if (activeTab() === 'TENANT_DB') {
        <div class="space-y-6">
          
          <!-- Tenant Switcher & Summary Card -->
          <div
            [class.bg-white]="service.themeMode() === 'light-medical'"
            [class.border-teal-100]="service.themeMode() === 'light-medical'"
            [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
            [class.border-slate-800]="service.themeMode() === 'dark-medical'"
            class="rounded-2xl border p-6 shadow-sm space-y-6">
            
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-teal-100 pb-5">
              <div>
                <h3
                  [class.text-slate-900]="service.themeMode() === 'light-medical'"
                  [class.text-white]="service.themeMode() === 'dark-medical'"
                  class="text-base font-extrabold flex items-center gap-2">
                  <mat-icon class="text-teal-600">apartment</mat-icon>
                  Instances de Base de Données Multi-Moteurs & Isolation par Cabinet
                </h3>
                <p class="text-xs text-slate-500 mt-1">
                  Basculez instantanément entre vos cabinets. Chaque cabinet s'exécute sur son moteur dédié (Cloud Firestore, SQLite3, Microsoft SQL Server, PostgreSQL).
                </p>
              </div>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  (click)="testAllConnections()"
                  class="px-4 py-2.5 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 font-bold text-xs rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer shrink-0">
                  <mat-icon class="text-base">network_ping</mat-icon>
                  Tester Toutes les Instances
                </button>

                <button
                  type="button"
                  (click)="openNewTenantModal()"
                  class="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-600/25 flex items-center gap-2 transition-all cursor-pointer shrink-0">
                  <mat-icon class="text-base">add_business</mat-icon>
                  Ajouter un Cabinet Tenant
                </button>
              </div>
            </div>

            <!-- List of Configured Tenants -->
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              @for (tenant of tenantService.tenants(); track tenant.id) {
                <div
                  [class.border-teal-500]="tenantService.activeTenantId() === tenant.id"
                  [class.bg-teal-50/40]="tenantService.activeTenantId() === tenant.id && service.themeMode() === 'light-medical'"
                  [class.bg-teal-950/30]="tenantService.activeTenantId() === tenant.id && service.themeMode() === 'dark-medical'"
                  [class.ring-2]="tenantService.activeTenantId() === tenant.id"
                  [class.ring-teal-500/20]="tenantService.activeTenantId() === tenant.id"
                  [class.bg-white]="service.themeMode() === 'light-medical' && tenantService.activeTenantId() !== tenant.id"
                  [class.bg-slate-800/80]="service.themeMode() === 'dark-medical' && tenantService.activeTenantId() !== tenant.id"
                  [class.border-slate-200]="service.themeMode() === 'light-medical' && tenantService.activeTenantId() !== tenant.id"
                  [class.border-slate-700]="service.themeMode() === 'dark-medical' && tenantService.activeTenantId() !== tenant.id"
                  class="rounded-2xl border p-5 space-y-3 transition-all flex flex-col justify-between">
                  
                  <div>
                    <div class="flex items-start justify-between">
                      <div>
                        <div class="flex items-center gap-1.5 flex-wrap">
                          <span class="px-2 py-0.5 rounded text-[10px] font-mono font-black bg-slate-100 text-slate-800">
                            {{ tenant.tenantCode }}
                          </span>
                          @if (tenant.isPrimary) {
                            <span class="px-2 py-0.5 rounded text-[10px] font-black bg-teal-100 text-teal-800">
                              Principal
                            </span>
                          }
                          @if (tenantService.activeTenantId() === tenant.id) {
                            <span class="px-2 py-0.5 rounded text-[10px] font-black bg-emerald-100 text-emerald-800 flex items-center gap-1">
                              <span class="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span> Actif
                            </span>
                          }
                        </div>
                        <h4
                          [class.text-slate-900]="service.themeMode() === 'light-medical'"
                          [class.text-white]="service.themeMode() === 'dark-medical'"
                          class="text-sm font-black mt-1.5">
                          {{ tenant.cabinetName }}
                        </h4>
                        <p class="text-xs text-slate-500 font-medium">{{ tenant.dentistInCharge }} • {{ tenant.city }}</p>
                      </div>

                      <div class="text-right">
                        <span class="text-[10px] font-mono font-bold px-2 py-1 rounded uppercase"
                          [class.bg-amber-100]="tenant.dbEngine === 'cloud_firestore'"
                          [class.text-amber-900]="tenant.dbEngine === 'cloud_firestore'"
                          [class.border-amber-300]="tenant.dbEngine === 'cloud_firestore'"
                          [class.bg-blue-100]="tenant.dbEngine === 'sqlserver'"
                          [class.text-blue-900]="tenant.dbEngine === 'sqlserver'"
                          [class.border-blue-300]="tenant.dbEngine === 'sqlserver'"
                          [class.bg-emerald-100]="tenant.dbEngine === 'sqlite'"
                          [class.text-emerald-900]="tenant.dbEngine === 'sqlite'"
                          [class.border-emerald-300]="tenant.dbEngine === 'sqlite'"
                          [class.bg-purple-100]="tenant.dbEngine === 'postgresql'"
                          [class.text-purple-900]="tenant.dbEngine === 'postgresql'"
                          [class.border-purple-300]="tenant.dbEngine === 'postgresql'">
                          {{ tenant.dbEngine }}
                        </span>
                      </div>
                    </div>

                    <!-- Technical Database Credentials & Isolation Scope -->
                    <div
                      [class.bg-slate-50]="service.themeMode() === 'light-medical'"
                      [class.border-teal-100]="service.themeMode() === 'light-medical'"
                      [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
                      [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                      class="text-[11px] p-3 rounded-xl border space-y-1 font-mono mt-3">
                      <p class="text-slate-600 truncate">
                        <strong>Base / Fichier :</strong> {{ tenant.firestoreDatabaseId || tenant.dbName }}
                      </p>
                      <p class="text-slate-600 truncate">
                        <strong>Schéma / Partition :</strong> {{ tenant.collectionPrefix }}
                      </p>
                      <p class="text-slate-600 truncate">
                        <strong>Hôte :</strong> {{ tenant.dbHost }} (Port: {{ tenant.dbPort || 443 }})
                      </p>
                    </div>
                  </div>

                  <div class="flex items-center justify-between pt-3 border-t border-slate-100 mt-2">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      @if (tenantService.activeTenantId() !== tenant.id) {
                        <button
                          type="button"
                          (click)="tenantService.switchTenant(tenant.id)"
                          class="px-2.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1 shadow-xs">
                          <mat-icon class="text-sm">power_settings_new</mat-icon>
                          Basculer
                        </button>
                      }
                      <button
                        type="button"
                        (click)="openEditTenantModal(tenant)"
                        class="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1"
                        title="Modifier les connexions de base de données">
                        <mat-icon class="text-sm">tune</mat-icon>
                        Modifier
                      </button>
                      @if (!tenant.isPrimary) {
                        <button
                          type="button"
                          (click)="deleteTenantInstance(tenant)"
                          class="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1"
                          title="Supprimer cette instance de base de données">
                          <mat-icon class="text-sm">delete</mat-icon>
                        </button>
                      }
                    </div>

                    <button
                      type="button"
                      (click)="testTenantConnection(tenant)"
                      class="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1">
                      <mat-icon class="text-sm">network_ping</mat-icon>
                      Ping
                    </button>
                  </div>
                </div>
              }
            </div>

            <!-- Connection Test Result Banner -->
            @if (connectionResult()) {
              <div
                [class.bg-emerald-50]="connectionResult()?.success"
                [class.border-emerald-300]="connectionResult()?.success"
                [class.text-emerald-950]="connectionResult()?.success"
                [class.bg-red-50]="!connectionResult()?.success"
                [class.border-red-300]="!connectionResult()?.success"
                [class.text-red-950]="!connectionResult()?.success"
                class="p-4 rounded-2xl border-2 text-xs space-y-1 animate-fade-in shadow-sm">
                <div class="flex items-center justify-between font-bold text-sm">
                  <div class="flex items-center gap-2">
                    <mat-icon class="text-base text-emerald-700">{{ connectionResult()?.success ? 'check_circle' : 'error' }}</mat-icon>
                    <span>{{ connectionResult()?.message }}</span>
                  </div>
                  <span class="font-mono text-xs px-2.5 py-0.5 rounded-full bg-white text-emerald-900 font-bold shadow-xs">
                    Latence: {{ connectionResult()?.latencyMs }} ms
                  </span>
                </div>
                <p class="text-[11px] opacity-90 font-mono">{{ connectionResult()?.details }}</p>
              </div>
            }

          </div>

          <!-- Active Tenant Database Configuration Form -->
          @if (tenantService.activeTenant(); as activeT) {
            <div
              [class.bg-white]="service.themeMode() === 'light-medical'"
              [class.border-teal-100]="service.themeMode() === 'light-medical'"
              [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
              [class.border-slate-800]="service.themeMode() === 'dark-medical'"
              class="rounded-2xl border p-6 shadow-sm space-y-5">
              
              <div class="flex items-center justify-between border-b border-teal-100 pb-3">
                <h3
                  [class.text-slate-900]="service.themeMode() === 'light-medical'"
                  [class.text-white]="service.themeMode() === 'dark-medical'"
                  class="text-sm font-extrabold flex items-center gap-2">
                  <mat-icon class="text-teal-600">tune</mat-icon>
                  Identifiants & Paramètres de l'Instance Active ({{ activeT.cabinetName }})
                </h3>
                <span class="text-xs text-teal-700 font-mono font-bold">Code: {{ activeT.tenantCode }}</span>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Moteur Base de Données</label>
                  <select
                    [ngModel]="activeT.dbEngine"
                    (ngModelChange)="updateActiveTenantField('dbEngine', $event)"
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 font-bold focus:outline-none focus:border-teal-600">
                    <option value="cloud_firestore">Cloud Firestore (Google Cloud Platform)</option>
                    <option value="sqlite">SQLite 3 (Local Embedded Database)</option>
                    <option value="sqlserver">Microsoft SQL Server (Enterprise / Azure SQL)</option>
                    <option value="postgresql">PostgreSQL (Relational Cloud SaaS)</option>
                    <option value="mysql">MySQL Server</option>
                  </select>
                </div>

                <div>
                  <label class="block font-bold text-slate-700 mb-1">Nom Base / Fichier (.sqlite3, DB)</label>
                  <input
                    type="text"
                    [ngModel]="activeT.firestoreDatabaseId || activeT.dbName"
                    (ngModelChange)="updateActiveTenantField('firestoreDatabaseId', $event); updateActiveTenantField('dbName', $event)"
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 font-mono focus:outline-none focus:border-teal-600" />
                </div>

                <div>
                  <label class="block font-bold text-slate-700 mb-1">Préfixe de Partition / Schéma Dédié</label>
                  <input
                    type="text"
                    [ngModel]="activeT.collectionPrefix"
                    (ngModelChange)="updateActiveTenantField('collectionPrefix', $event)"
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 font-mono focus:outline-none focus:border-teal-600" />
                </div>

                <div>
                  <label class="block font-bold text-slate-700 mb-1">Hôte / Endpoint Réseau</label>
                  <input
                    type="text"
                    [ngModel]="activeT.firestoreProjectId || activeT.dbHost"
                    (ngModelChange)="updateActiveTenantField('firestoreProjectId', $event); updateActiveTenantField('dbHost', $event)"
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 font-mono focus:outline-none focus:border-teal-600" />
                </div>

                <div>
                  <label class="block font-bold text-slate-700 mb-1">Port de Connexion</label>
                  <input
                    type="number"
                    [ngModel]="activeT.dbPort"
                    (ngModelChange)="updateActiveTenantField('dbPort', +$event)"
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 font-mono focus:outline-none focus:border-teal-600" />
                </div>

                <div>
                  <label class="block font-bold text-slate-700 mb-1">Utilisateur Base de Données (DBA/Service)</label>
                  <input
                    type="text"
                    [ngModel]="activeT.dbUser"
                    (ngModelChange)="updateActiveTenantField('dbUser', $event)"
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 font-mono focus:outline-none focus:border-teal-600" />
                </div>
              </div>

              <div class="flex items-center justify-between pt-4 border-t border-teal-100">
                <div class="flex items-center gap-2">
                  <mat-icon class="text-emerald-600 text-base">verified</mat-icon>
                  <span class="text-xs font-semibold text-slate-600">
                    Isolation multi-tenant SaaS active • Préfixe [{{ activeT.collectionPrefix }}]
                  </span>
                </div>

                <button
                  type="button"
                  (click)="testTenantConnection(activeT)"
                  class="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer">
                  <mat-icon class="text-base">sync</mat-icon>
                  Tester & Valider la Connexion
                </button>
              </div>
            </div>
          }

        </div>
      }

      <!-- TAB 2: SCHEMAS, VUES & REQUETES ACTIVES -->
      @if (activeTab() === 'SCHEMAS_VIEWS') {
        <div class="space-y-6">
          @if (activeBlueprint(); as bp) {
            <div
              [class.bg-white]="service.themeMode() === 'light-medical'"
              [class.border-teal-100]="service.themeMode() === 'light-medical'"
              [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
              [class.border-slate-800]="service.themeMode() === 'dark-medical'"
              class="rounded-2xl border p-6 shadow-sm space-y-6">
              
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-teal-100 pb-4">
                <div>
                  <div class="flex items-center gap-2 mb-1">
                    <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-teal-100 text-teal-800">
                      Moteur: {{ bp.engine }}
                    </span>
                    <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-slate-100 text-slate-800">
                      Schéma: {{ bp.databaseOrSchemaName }}
                    </span>
                  </div>
                  <h3
                    [class.text-slate-900]="service.themeMode() === 'light-medical'"
                    [class.text-white]="service.themeMode() === 'dark-medical'"
                    class="text-base font-extrabold flex items-center gap-2">
                    <mat-icon class="text-teal-600">account_tree</mat-icon>
                    Structure DDL, Tables, Vues & Requêtes pour [{{ bp.cabinetName }}]
                  </h3>
                  <p class="text-xs text-slate-500 mt-1">
                    Blueprint généré automatiquement pour le moteur {{ bp.engine.toUpperCase() }} avec contraintes d'intégrité référentielle.
                  </p>
                </div>

                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    (click)="downloadSqlScript(bp)"
                    class="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer">
                    <mat-icon class="text-base">download</mat-icon>
                    Télécharger Script DDL (.sql)
                  </button>
                </div>
              </div>

              <!-- Blueprint Stats Summary -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div class="p-4 bg-teal-50 rounded-2xl border border-teal-100">
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-teal-800 uppercase text-[10px]">Tables & Collections</span>
                    <mat-icon class="text-teal-600 text-sm">table_chart</mat-icon>
                  </div>
                  <p class="text-2xl font-black text-teal-950 mt-1">{{ bp.tables.length }}</p>
                  <p class="text-[11px] text-teal-700 mt-0.5">Patients, RDV, Dossiers, Factures, Radios, Stock</p>
                </div>

                <div class="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-emerald-800 uppercase text-[10px]">Vues Relationnelles / Index</span>
                    <mat-icon class="text-emerald-600 text-sm">visibility</mat-icon>
                  </div>
                  <p class="text-2xl font-black text-emerald-950 mt-1">{{ bp.views.length }}</p>
                  <p class="text-[11px] text-emerald-700 mt-0.5">Agenda quotidien, impayés, remboursements CNSS</p>
                </div>

                <div class="p-4 bg-blue-50 rounded-2xl border border-blue-100">
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-blue-800 uppercase text-[10px]">Procédures Stockées / Requêtes</span>
                    <mat-icon class="text-blue-600 text-sm">terminal</mat-icon>
                  </div>
                  <p class="text-2xl font-black text-blue-950 mt-1">{{ bp.queries.length }}</p>
                  <p class="text-[11px] text-blue-700 mt-0.5">Recherches indexées, clôtures financières, bordereaux</p>
                </div>
              </div>

              <!-- Tables Section -->
              <div class="space-y-3">
                <h4 class="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <mat-icon class="text-teal-600 text-sm">table_rows</mat-icon>
                  Tables & Colonnes Définies ({{ bp.tables.length }})
                </h4>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  @for (table of bp.tables; track table.name) {
                    <div class="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 text-xs">
                      <div class="flex items-center justify-between">
                        <span class="font-mono font-black text-teal-800 text-sm flex items-center gap-1">
                          <mat-icon class="text-sm">grid_on</mat-icon>
                          {{ table.name }}
                        </span>
                        <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                          PK: {{ table.primaryKey }}
                        </span>
                      </div>
                      <p class="text-[11px] text-slate-600">{{ table.description }}</p>

                      <div class="pt-2 border-t border-slate-200">
                        <p class="font-bold text-[10px] text-slate-500 uppercase mb-1">Définition DDL :</p>
                        <pre class="p-2 bg-slate-900 text-teal-300 font-mono text-[10px] rounded-lg overflow-x-auto"><code>{{ table.ddl }}</code></pre>
                      </div>
                    </div>
                  }
                </div>
              </div>

              <!-- Views Section -->
              <div class="space-y-3 pt-4 border-t border-slate-100">
                <h4 class="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <mat-icon class="text-emerald-600 text-sm">preview</mat-icon>
                  Vues & Projections Analytiques ({{ bp.views.length }})
                </h4>

                <div class="space-y-3">
                  @for (view of bp.views; track view.name) {
                    <div class="p-4 rounded-xl border border-emerald-100 bg-emerald-50/30 space-y-2 text-xs">
                      <div class="flex items-center justify-between">
                        <span class="font-mono font-black text-emerald-900 text-sm flex items-center gap-1">
                          <mat-icon class="text-sm text-emerald-600">filter_alt</mat-icon>
                          {{ view.name }}
                        </span>
                        <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          {{ view.returnType }}
                        </span>
                      </div>
                      <p class="text-[11px] text-slate-600">{{ view.description }}</p>
                      <pre class="p-2.5 bg-slate-900 text-emerald-300 font-mono text-[10px] rounded-lg overflow-x-auto"><code>{{ view.sql }}</code></pre>
                    </div>
                  }
                </div>
              </div>

              <!-- Queries & Stored Procedures Section -->
              <div class="space-y-3 pt-4 border-t border-slate-100">
                <h4 class="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <mat-icon class="text-blue-600 text-sm">code</mat-icon>
                  Requêtes Pré-Compilées & Procédures Stockées ({{ bp.queries.length }})
                </h4>

                <div class="space-y-3">
                  @for (q of bp.queries; track q.id) {
                    <div class="p-4 rounded-xl border border-blue-100 bg-blue-50/30 space-y-2 text-xs">
                      <div class="flex items-center justify-between">
                        <span class="font-mono font-black text-blue-900 text-sm flex items-center gap-1">
                          <mat-icon class="text-sm text-blue-600">bolt</mat-icon>
                          {{ q.title }}
                        </span>
                        <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-100 text-blue-800 uppercase">
                          {{ q.category }}
                        </span>
                      </div>
                      <p class="text-[11px] text-slate-600">{{ q.description }}</p>
                      <pre class="p-2.5 bg-slate-900 text-cyan-300 font-mono text-[10px] rounded-lg overflow-x-auto"><code>{{ q.sqlOrNoSql }}</code></pre>
                    </div>
                  }
                </div>
              </div>

            </div>
          }
        </div>
      }

      <!-- TAB 3: ASSISTANT DE MIGRATION INTER-BASES -->
      @if (activeTab() === 'MIGRATION') {
        <div
          [class.bg-white]="service.themeMode() === 'light-medical'"
          [class.border-teal-100]="service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
          [class.border-slate-800]="service.themeMode() === 'dark-medical'"
          class="rounded-2xl border p-6 shadow-sm space-y-6">
          
          <div class="border-b border-teal-100 pb-4">
            <h3
              [class.text-slate-900]="service.themeMode() === 'light-medical'"
              [class.text-white]="service.themeMode() === 'dark-medical'"
              class="text-base font-extrabold flex items-center gap-2">
              <mat-icon class="text-teal-600">transform</mat-icon>
              Assistant de Migration & Conversion Inter-Bases (Firestore ⟷ SQLite ⟷ SQL Server)
            </h3>
            <p class="text-xs text-slate-500 mt-1">
              Migrez vos dossiers médicaux, patients, rendez-vous et factures d'une base vers une autre avec mapping automatique et vérification d'intégrité.
            </p>
          </div>

          <!-- Source and Target Selector -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <!-- Source Tenant -->
            <div class="p-5 rounded-2xl border-2 border-teal-200 bg-teal-50/30 space-y-4">
              <div class="flex items-center gap-2 font-bold text-teal-900">
                <mat-icon class="text-teal-600">source</mat-icon>
                <span>1. Cabinet Source (Origine des Données)</span>
              </div>

              <div>
                <label class="block font-bold text-slate-700 mb-1">Sélectionnez le Cabinet Source</label>
                <select
                  [(ngModel)]="migrationSourceId"
                  class="w-full bg-white border border-slate-300 rounded-xl p-2.5 font-bold text-slate-800 focus:border-teal-600">
                  @for (t of tenantService.tenants(); track t.id) {
                    <option [value]="t.id">{{ t.cabinetName }} [{{ t.dbEngine.toUpperCase() }}] ({{ t.city }})</option>
                  }
                </select>
              </div>

              @if (getSourceTenant(); as src) {
                <div class="p-3 rounded-xl bg-white border border-teal-100 space-y-1 font-mono text-[11px]">
                  <p><strong>Moteur :</strong> {{ src.dbEngine.toUpperCase() }}</p>
                  <p><strong>Base :</strong> {{ src.firestoreDatabaseId || src.dbName }}</p>
                  <p><strong>Partition :</strong> {{ src.collectionPrefix }}</p>
                  <p><strong>Patients Actifs :</strong> {{ service.patients().length }}</p>
                </div>
              }
            </div>

            <!-- Target Tenant -->
            <div class="p-5 rounded-2xl border-2 border-cyan-200 bg-cyan-50/30 space-y-4">
              <div class="flex items-center gap-2 font-bold text-cyan-900">
                <mat-icon class="text-cyan-600">login</mat-icon>
                <span>2. Cabinet / Base Cible (Destination)</span>
              </div>

              <div>
                <label class="block font-bold text-slate-700 mb-1">Sélectionnez le Cabinet Cible</label>
                <select
                  [(ngModel)]="migrationTargetId"
                  class="w-full bg-white border border-slate-300 rounded-xl p-2.5 font-bold text-slate-800 focus:border-cyan-600">
                  @for (t of tenantService.tenants(); track t.id) {
                    <option [value]="t.id">{{ t.cabinetName }} [{{ t.dbEngine.toUpperCase() }}] ({{ t.city }})</option>
                  }
                </select>
              </div>

              @if (getTargetTenant(); as tgt) {
                <div class="p-3 rounded-xl bg-white border border-cyan-100 space-y-1 font-mono text-[11px]">
                  <p><strong>Moteur Cible :</strong> {{ tgt.dbEngine.toUpperCase() }}</p>
                  <p><strong>Base :</strong> {{ tgt.firestoreDatabaseId || tgt.dbName }}</p>
                  <p><strong>Partition :</strong> {{ tgt.collectionPrefix }}</p>
                  <p><strong>Isolation :</strong> Vérifiée (Intégrité 100%)</p>
                </div>
              }
            </div>
          </div>

          <!-- Migration Action & Progress -->
          <div class="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h4 class="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                  <mat-icon class="text-teal-600">sync_alt</mat-icon>
                  Lancer la Migration & Conversion
                </h4>
                <p class="text-xs text-slate-500 mt-0.5">
                  La migration crée les tables nécessaires sur la cible, convertit les types et vérifie l'absence de perte de données.
                </p>
              </div>

              <button
                type="button"
                [disabled]="isMigrating() || migrationSourceId === migrationTargetId"
                (click)="startMigrationProcess()"
                class="px-5 py-3 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer">
                <mat-icon class="text-base" [class.animate-spin]="isMigrating()">
                  {{ isMigrating() ? 'hourglass_top' : 'play_arrow' }}
                </mat-icon>
                {{ isMigrating() ? 'Migration en cours...' : 'Exécuter la Migration Inter-Bases' }}
              </button>
            </div>

            @if (migrationSourceId === migrationTargetId) {
              <p class="text-xs text-amber-700 font-bold flex items-center gap-1">
                <mat-icon class="text-sm">warning</mat-icon>
                Veuillez sélectionner deux cabinets différents pour exécuter une migration.
              </p>
            }

            @if (migrationReport(); as rep) {
              <div class="p-4 rounded-xl border border-emerald-300 bg-emerald-50 text-xs space-y-3 animate-fade-in">
                <div class="flex items-center justify-between font-bold text-emerald-950">
                  <span class="flex items-center gap-1.5">
                    <mat-icon class="text-emerald-700">check_circle</mat-icon>
                    Migration inter-moteur réussie (Statut: {{ rep.status }})
                  </span>
                  <span class="font-mono text-[10px] px-2 py-0.5 bg-white rounded border border-emerald-200">
                    Total: {{ rep.totalEntitiesMigrated }} entités • Checksum: {{ rep.integrityCheckPassed ? 'OK' : 'ERR' }}
                  </span>
                </div>

                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                  <div class="p-2 bg-white rounded border border-emerald-100">
                    <strong>Patients :</strong> {{ rep.breakdown.patients }}
                  </div>
                  <div class="p-2 bg-white rounded border border-emerald-100">
                    <strong>RDV :</strong> {{ rep.breakdown.appointments }}
                  </div>
                  <div class="p-2 bg-white rounded border border-emerald-100">
                    <strong>Consultations :</strong> {{ rep.breakdown.prescriptions }}
                  </div>
                  <div class="p-2 bg-white rounded border border-emerald-100">
                    <strong>Factures :</strong> {{ rep.breakdown.invoices }}
                  </div>
                </div>

                <div class="p-3 bg-slate-900 text-emerald-400 font-mono text-[10px] rounded-lg max-h-32 overflow-y-auto space-y-1">
                  @for (l of rep.logs; track l) {
                    <div>{{ l }}</div>
                  }
                </div>
              </div>
            }
          </div>

        </div>
      }

      <!-- TAB 4: SAAS DATA ISOLATION AUDIT -->
      @if (activeTab() === 'ISOLATION_AUDIT') {
        <div
          [class.bg-white]="service.themeMode() === 'light-medical'"
          [class.border-teal-100]="service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
          [class.border-slate-800]="service.themeMode() === 'dark-medical'"
          class="rounded-2xl border p-6 shadow-sm space-y-6">
          
          <div class="flex items-center justify-between border-b border-teal-100 pb-4">
            <div>
              <h3
                [class.text-slate-900]="service.themeMode() === 'light-medical'"
                [class.text-white]="service.themeMode() === 'dark-medical'"
                class="text-base font-extrabold flex items-center gap-2">
                <mat-icon class="text-teal-600">verified_user</mat-icon>
                Rapport d'Audit d'Isolation Multi-Tenant SaaS
              </h3>
              <p class="text-xs text-slate-500 mt-1">
                Vérification algorithmique des partitions pour garantir zéro fuite de données entre cabinets.
              </p>
            </div>

            <button
              type="button"
              (click)="runAudit()"
              class="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-2 transition-all cursor-pointer">
              <mat-icon class="text-base">refresh</mat-icon>
              Relancer l'Audit
            </button>
          </div>

          <!-- Audit Metrics Overview -->
          @if (auditResult(); as audit) {
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div class="p-4 bg-teal-50 rounded-2xl border border-teal-100">
                <p class="text-teal-700 font-bold uppercase text-[10px]">Cabinets Connectés</p>
                <p class="text-2xl font-black text-teal-950 mt-1">{{ audit.totalTenants }}</p>
                <p class="text-[11px] text-teal-700 mt-1">Toutes instances répertoriées</p>
              </div>

              <div class="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                <p class="text-emerald-700 font-bold uppercase text-[10px]">Instances Isolées</p>
                <p class="text-2xl font-black text-emerald-950 mt-1">{{ audit.isolatedInstancesCount }}</p>
                <p class="text-[11px] text-emerald-700 mt-1">100% partitions uniques</p>
              </div>

              <div class="p-4 bg-blue-50 rounded-2xl border border-blue-100">
                <p class="text-blue-700 font-bold uppercase text-[10px]">Collisions de Clé</p>
                <p class="text-2xl font-black text-blue-950 mt-1">{{ audit.partitionKeyCollisions }}</p>
                <p class="text-[11px] text-blue-700 mt-1">Zéro croisement de données</p>
              </div>
            </div>

            <!-- Audit Detailed Logs -->
            <div class="space-y-2 text-xs font-mono">
              <h4 class="font-bold text-slate-700 uppercase text-[11px]">Vérification par Cabinet Dentaire :</h4>
              <div class="p-4 bg-slate-900 text-emerald-400 rounded-2xl space-y-1.5 max-h-60 overflow-y-auto">
                @for (detail of audit.details; track detail) {
                  <div class="flex items-center gap-2">
                    <mat-icon class="text-sm text-emerald-400">check</mat-icon>
                    <span>{{ detail }}</span>
                  </div>
                }
              </div>
            </div>
          }
        </div>
      }

      <!-- TAB 5: IDENTIFIANTS LEGAUX MAROC & FAUTEUILS -->
      @if (activeTab() === 'CABINET') {
        <div
          [class.bg-white]="service.themeMode() === 'light-medical'"
          [class.border-teal-100]="service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
          [class.border-slate-800]="service.themeMode() === 'dark-medical'"
          class="rounded-2xl border p-6 shadow-sm space-y-6">
          
          <div class="border-b border-teal-100 pb-4">
            <h3
              [class.text-slate-900]="service.themeMode() === 'light-medical'"
              [class.text-white]="service.themeMode() === 'dark-medical'"
              class="text-base font-extrabold flex items-center gap-2">
              <mat-icon class="text-teal-600">business</mat-icon>
              Raison Sociale, Informations du Cabinet & Conformité Légale Maroc
            </h3>
            <p class="text-xs text-slate-500 mt-1">
              Ces informations (Raison Sociale, Enseigne, Téléphone, Adresse, IF, ICE, RC, CNSS, INPE) sont automatiquement insérées sur tous vos documents officiels, ordonnances, factures et feuilles de soins.
            </p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label class="block font-bold text-slate-700 mb-1">Raison Sociale (Nom Légal de la Société) *</label>
              <input type="text" [(ngModel)]="settings().name" placeholder="ex: S.A.R.L. Centre Dentaire RoaDental" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold focus:border-teal-600" />
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">Nom de l'Application / Enseigne Commerciale *</label>
              <input type="text" [(ngModel)]="settings().tagline" placeholder="ex: Cabinet Dentaire Dr. Naim" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold focus:border-teal-600" />
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">Chirurgien-Dentiste Responsable *</label>
              <input type="text" [(ngModel)]="settings().dentistName" placeholder="Dr. Amine Naim" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold focus:border-teal-600" />
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">Spécialité</label>
              <input type="text" [(ngModel)]="settings().specialty" placeholder="Chirurgie Dentaire & Implantologie" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:border-teal-600" />
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">Numéro de Téléphone Principal *</label>
              <input type="text" [(ngModel)]="settings().phone" placeholder="+212 5 22 00 00 00" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono focus:border-teal-600" />
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">Email Officiel du Cabinet</label>
              <input type="email" [(ngModel)]="settings().email" placeholder="contact@roadental.ma" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:border-teal-600" />
            </div>

            <div class="sm:col-span-2 lg:col-span-3">
              <label class="block font-bold text-slate-700 mb-1">Adresse Physique Complète du Cabinet *</label>
              <input type="text" [(ngModel)]="settings().address" placeholder="Avenue Mohammed V, Résidence les Oliviers, N° 12" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:border-teal-600" />
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">Ville</label>
              <input type="text" [(ngModel)]="settings().city" placeholder="Casablanca" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:border-teal-600" />
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">N° INPE (Ordre National des Professionnels de Santé)</label>
              <input type="text" [(ngModel)]="settings().inpeNumber" placeholder="123456789" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono focus:border-teal-600" />
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">Identifiant Commun de l'Entreprise (ICE)</label>
              <input type="text" [(ngModel)]="settings().iceNumber" placeholder="000123456000089" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono focus:border-teal-600" />
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">Identifiant Fiscal (IF)</label>
              <input type="text" [(ngModel)]="settings().ifNumber" placeholder="12345678" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono focus:border-teal-600" />
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">Registre de Commerce (RC)</label>
              <input type="text" [(ngModel)]="settings().rcNumber" placeholder="98765 Casablanca" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono focus:border-teal-600" />
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">Devise de Facturation</label>
              <input type="text" [(ngModel)]="settings().currency" placeholder="MAD" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold focus:border-teal-600" />
            </div>
          </div>

          <div class="pt-4 border-t border-teal-100 flex justify-end">
            <button
              type="button"
              (click)="saveSettings()"
              class="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer flex items-center gap-2">
              <mat-icon class="text-base">save</mat-icon>
              Enregistrer la Raison Sociale & Informations
            </button>
          </div>
        </div>
      }

      <!-- TAB 6: THEME MEDICAL VERT / BLEU -->
      @if (activeTab() === 'THEME') {
        <div
          [class.bg-white]="service.themeMode() === 'light-medical'"
          [class.border-teal-100]="service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
          [class.border-slate-800]="service.themeMode() === 'dark-medical'"
          class="rounded-2xl border p-6 shadow-sm space-y-6">
          
          <div class="border-b border-teal-100 pb-4">
            <h3
              [class.text-slate-900]="service.themeMode() === 'light-medical'"
              [class.text-white]="service.themeMode() === 'dark-medical'"
              class="text-base font-extrabold flex items-center gap-2">
              <mat-icon class="text-teal-600">palette</mat-icon>
              Palette & Identité Visuelle Médicale Clinique
            </h3>
            <p class="text-xs text-slate-500 mt-1">
              Adoptez la palette clinique Teal/Emerald/Cyan pour une ergonomie optimale des cabinets dentaires.
            </p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div
              (click)="setMedicalTheme('light-medical')"
              [class.border-teal-600]="service.themeMode() === 'light-medical'"
              [class.ring-2]="service.themeMode() === 'light-medical'"
              class="p-5 rounded-2xl border-2 bg-gradient-to-br from-teal-50/50 to-white cursor-pointer transition-all space-y-3">
              <div class="flex items-center justify-between">
                <span class="font-extrabold text-sm text-teal-950 flex items-center gap-1.5">
                  <mat-icon class="text-teal-600">light_mode</mat-icon>
                  Thème Médical Clair (Recommandé)
                </span>
                @if (service.themeMode() === 'light-medical') {
                  <mat-icon class="text-teal-600">check_circle</mat-icon>
                }
              </div>
              <p class="text-slate-600 text-xs">
                Contraste clinique optimal, fond blanc cassé, accents Vert Émeraude et Bleu Cyan.
              </p>
            </div>

            <div
              (click)="setMedicalTheme('dark-medical')"
              [class.border-teal-600]="service.themeMode() === 'dark-medical'"
              [class.ring-2]="service.themeMode() === 'dark-medical'"
              class="p-5 rounded-2xl border-2 bg-slate-900 text-white cursor-pointer transition-all space-y-3">
              <div class="flex items-center justify-between">
                <span class="font-extrabold text-sm text-teal-300 flex items-center gap-1.5">
                  <mat-icon class="text-teal-400">dark_mode</mat-icon>
                  Thème Sombre Clinique
                </span>
                @if (service.themeMode() === 'dark-medical') {
                  <mat-icon class="text-teal-400">check_circle</mat-icon>
                }
              </div>
              <p class="text-slate-300 text-xs">
                Fond sombre haute lisibilité pour salles de radiologie et interventions nocturnes.
              </p>
            </div>
          </div>
        </div>
      }

      <!-- TAB 7: SAUVEGARDES JSON & EXPORT DDL -->
      @if (activeTab() === 'BACKUP') {
        <div
          [class.bg-white]="service.themeMode() === 'light-medical'"
          [class.border-teal-100]="service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
          [class.border-slate-800]="service.themeMode() === 'dark-medical'"
          class="rounded-2xl border p-6 shadow-sm space-y-6">
          
          <div class="border-b border-teal-100 pb-4">
            <h3
              [class.text-slate-900]="service.themeMode() === 'light-medical'"
              [class.text-white]="service.themeMode() === 'dark-medical'"
              class="text-base font-extrabold flex items-center gap-2">
              <mat-icon class="text-teal-600">cloud_sync</mat-icon>
              Sauvegardes Complètes & Registre SaaS
            </h3>
            <p class="text-xs text-slate-500 mt-1">
              Exportez l'intégralité des dossiers patients ou téléchargez la configuration du registre multi-tenant.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-4">
            <button
              type="button"
              (click)="downloadDump()"
              class="px-5 py-3 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-teal-600/25 flex items-center gap-2 cursor-pointer transition-all">
              <mat-icon class="text-base">download</mat-icon>
              Exporter la Base de Données Complète (.JSON)
            </button>

            <label class="px-5 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-600/25 flex items-center gap-2 cursor-pointer transition-all">
              <mat-icon class="text-base">upload</mat-icon>
              Importer / Restaurer un Fichier de Sauvegarde
              <input type="file" accept=".json" (change)="onFileSelected($event)" class="hidden" />
            </label>
          </div>
        </div>
      }

      <!-- TAB 8: GESTION DES FAUTEUILS -->
      @if (activeTab() === 'CHAIRS') {
        <div
          [class.bg-white]="service.themeMode() === 'light-medical'"
          [class.border-teal-100]="service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
          [class.border-slate-800]="service.themeMode() === 'dark-medical'"
          class="rounded-2xl border p-6 shadow-sm space-y-6">
          
          <div class="border-b border-teal-100 pb-4 flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3
                [class.text-slate-900]="service.themeMode() === 'light-medical'"
                [class.text-white]="service.themeMode() === 'dark-medical'"
                class="text-base font-extrabold flex items-center gap-2">
                <mat-icon class="text-teal-600">chair</mat-icon>
                Gestion & Administration des Fauteuils Opératoires
              </h3>
              <p class="text-xs text-slate-500 mt-1">
                Configurez les fauteuils disponibles au cabinet. L'agenda d'affectation dynamique de la clinique se synchronisera automatiquement en temps réel.
              </p>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <!-- Formulaire d'ajout de fauteuil (1 col) -->
            <div class="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
              <h4 class="text-xs font-bold text-slate-900 flex items-center gap-1.5 pb-2 border-b border-slate-200">
                <mat-icon class="text-teal-600 text-sm">add_circle</mat-icon>
                Nouveau Fauteuil
              </h4>
              <div class="space-y-3">
                <div>
                  <label class="block text-[11px] font-semibold text-slate-700 mb-1">Nom du Fauteuil *</label>
                  <input
                    type="text"
                    [(ngModel)]="newChairName"
                    placeholder="Ex: Fauteuil 4 (Orthodontie)"
                    class="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-teal-600" />
                </div>
                <button
                  type="button"
                  (click)="addChair()"
                  class="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer">
                  <mat-icon class="text-sm">add</mat-icon>
                  Ajouter le Fauteuil
                </button>
              </div>
            </div>

            <!-- Liste des fauteuils (2 cols) -->
            <div class="lg:col-span-2 space-y-4">
              <h4 class="text-xs font-bold text-slate-800 flex items-center gap-1">
                <mat-icon class="text-teal-600 text-sm">view_list</mat-icon>
                Fauteuils Actuellement Installés ({{ settings().chairs.length }})
              </h4>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                @for (chair of settings().chairs; track chair.id) {
                  <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs hover:border-teal-200 transition-all flex flex-col justify-between">
                    <div class="space-y-2">
                      <div class="flex items-center justify-between">
                        <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                        <span class="text-[10px] bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded-full font-mono">
                          ID: {{ chair.id }}
                        </span>
                      </div>

                      @if (editingChairId === chair.id) {
                        <div class="space-y-2 pt-1">
                          <input
                            type="text"
                            [(ngModel)]="editingChairName"
                            class="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs text-slate-800 focus:outline-none focus:border-teal-600" />
                          <div class="flex items-center gap-1.5">
                            <button
                              type="button"
                              (click)="saveEditChair()"
                              class="px-2 py-1 bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold rounded cursor-pointer">
                              Sauver
                            </button>
                            <button
                              type="button"
                              (click)="editingChairId = ''"
                              class="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 text-[10px] font-bold rounded cursor-pointer">
                              Annuler
                            </button>
                          </div>
                        </div>
                      } @else {
                        <h5 class="text-xs font-extrabold text-slate-800">{{ chair.name }}</h5>
                      }

                      <p class="text-[10px] text-slate-400 flex items-center gap-1 pt-1">
                        <mat-icon class="text-[11px] w-3 h-3 flex items-center justify-center text-slate-400">event_available</mat-icon>
                        {{ getChairAppointmentCount(chair.id) }} rdv(s) programmés aujourd'hui
                      </p>
                    </div>

                    @if (editingChairId !== chair.id) {
                      <div class="flex items-center justify-end gap-2 mt-4 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          (click)="startEditChair(chair.id, chair.name)"
                          class="p-1 hover:bg-slate-100 text-slate-500 hover:text-teal-600 rounded transition-colors cursor-pointer"
                          title="Modifier le nom">
                          <mat-icon class="text-base w-4 h-4 flex items-center justify-center">edit</mat-icon>
                        </button>
                        <button
                          type="button"
                          (click)="deleteChair(chair.id)"
                          class="p-1 hover:bg-red-50 text-slate-500 hover:text-red-600 rounded transition-colors cursor-pointer"
                          title="Supprimer définitivement">
                          <mat-icon class="text-base w-4 h-4 flex items-center justify-center">delete</mat-icon>
                        </button>
                      </div>
                    }
                  </div>
                } @empty {
                  <div class="col-span-full py-8 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl w-full">
                    Aucun fauteuil enregistré. Veuillez en ajouter un à gauche.
                  </div>
                }
              </div>
            </div>
          </div>
        </div>
      }

      <!-- TAB 9: NOMENCLATURE CNSS & ACTES -->
      @if (activeTab() === 'NOMENCLATURE') {
        <div
          [class.bg-white]="service.themeMode() === 'light-medical'"
          [class.border-teal-100]="service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
          [class.border-slate-800]="service.themeMode() === 'dark-medical'"
          class="rounded-2xl border p-6 shadow-sm space-y-6">
          
          <div class="border-b border-teal-100 pb-4 flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3
                [class.text-slate-900]="service.themeMode() === 'light-medical'"
                [class.text-white]="service.themeMode() === 'dark-medical'"
                class="text-base font-extrabold flex items-center gap-2">
                <mat-icon class="text-teal-600">assignment</mat-icon>
                Sélection des Actes Réalisés & Nomenclature CNSS / CNOPS Maroc
              </h3>
              <p class="text-xs text-slate-500 mt-1">
                Gérez le catalogue des actes cliniques de la clinique dentaire. Les codes NGAP et le Tarif National de Référence (TNR) facilitent le remboursement CNSS / CNOPS et l'établissement des feuilles de soins.
              </p>
            </div>

            <div class="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                (click)="importNomenclature()"
                class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all cursor-pointer">
                <mat-icon>sync_alt</mat-icon>
                Importer la Nomenclature CNSS / CNOPS
              </button>

              <button
                type="button"
                (click)="showCSVImportArea.set(!showCSVImportArea())"
                [class.bg-amber-600]="!showCSVImportArea()"
                [class.hover:bg-amber-700]="!showCSVImportArea()"
                [class.bg-slate-700]="showCSVImportArea()"
                [class.hover:bg-slate-800]="showCSVImportArea()"
                class="px-4 py-2 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md transition-all cursor-pointer">
                <mat-icon>upload_file</mat-icon>
                {{ showCSVImportArea() ? "Masquer l'importateur" : "Importer CSV / Excel" }}
              </button>

              <button
                type="button"
                (click)="showAddActForm.set(!showAddActForm())"
                class="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-teal-600/20 transition-all cursor-pointer">
                <mat-icon>{{ showAddActForm() ? 'remove_circle' : 'add' }}</mat-icon>
                {{ showAddActForm() ? 'Fermer' : 'Ajouter un Acte' }}
              </button>
            </div>
          </div>

          <!-- Zone d'importation CSV/Excel -->
          @if (showCSVImportArea()) {
            <div
              (dragover)="$event.preventDefault(); importDragActive.set(true)"
              (dragleave)="importDragActive.set(false)"
              (drop)="onNomenclatureFileDropped($event)"
              [class.border-teal-500]="importDragActive()"
              [class.bg-teal-50/10]="importDragActive()"
              class="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center space-y-4 transition-all bg-slate-50/50">
              
              <div class="max-w-md mx-auto space-y-2">
                <mat-icon class="text-slate-400 text-4xl">cloud_upload</mat-icon>
                <h4 class="text-sm font-bold text-slate-800">Glissez-déposez votre fichier nomenclature ici</h4>
                <p class="text-[11px] text-slate-500">
                  Formats acceptés : <strong class="text-slate-700">.csv</strong> ou fichier texte délimité par des virgules, points-virgules ou tabulations.
                </p>
                <div class="pt-2">
                  <label class="px-4 py-2 bg-slate-850 hover:bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shadow-sm transition-all">
                    <mat-icon class="text-xs">folder_open</mat-icon>
                    Parcourir les fichiers
                    <input type="file" accept=".csv,.txt" (change)="onNomenclatureFileSelected($event)" class="hidden" />
                  </label>
                </div>
              </div>

              <!-- Exemple de format attendu -->
              <div class="bg-white border border-slate-200 rounded-xl p-3.5 max-w-lg mx-auto text-left space-y-1.5 shadow-xs">
                <div class="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <mat-icon class="text-[10px] w-3 h-3 text-amber-500">info</mat-icon>
                  Structure de colonnes supportée :
                </div>
                <code class="block text-[10px] bg-slate-50 p-2.5 rounded border border-slate-100 text-slate-700 font-mono overflow-x-auto whitespace-pre">Code,CodeNGAP,Libellé,Catégorie,TarifBase,TarifTNR,Description
CCM,CCM-CNOPS,Couronne Céramo-Métallique,Prothèse,3500,2000,Couronne esthétique
DTR,DTR-CNSS,Détartrage complet,Soins,400,300,Détartrage ultrasonique</code>
              </div>
            </div>
          }

          <!-- Modal de validation d'importation -->
          @if (showImportPreviewModal()) {
            <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
              <div class="bg-white rounded-3xl max-w-4xl w-full border border-slate-100 shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
                <!-- Header -->
                <div class="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                  <div class="flex items-center gap-2">
                    <div class="p-2 bg-amber-50 rounded-xl text-amber-600 flex items-center justify-center">
                      <mat-icon>check_circle_outline</mat-icon>
                    </div>
                    <div>
                      <h3 class="text-sm font-extrabold text-slate-900">Validation de la Nomenclature à Importer</h3>
                      <p class="text-[11px] text-slate-500">Veuillez vérifier la validité des catégories avant d'enregistrer.</p>
                    </div>
                  </div>
                  <button (click)="showImportPreviewModal.set(false)" class="text-slate-400 hover:text-slate-600">
                    <mat-icon>close</mat-icon>
                  </button>
                </div>

                <!-- Preview Content -->
                <div class="p-6 overflow-y-auto flex-1 space-y-4">
                  <div class="text-xs font-bold text-amber-850 bg-amber-50/50 border border-amber-200/50 rounded-xl p-3 flex items-center gap-2">
                    <mat-icon class="text-amber-600 shrink-0">warning_amber</mat-icon>
                    <span>Détection automatique effectuée : <strong class="text-amber-900">{{ importedActsPreview().length }} actes</strong> prêts à être ajoutés au catalogue de la clinique.</span>
                  </div>

                  <div class="border border-slate-200 rounded-xl overflow-hidden bg-white">
                    <div class="overflow-x-auto max-h-[40vh]">
                      <table class="w-full text-left border-collapse text-[11px]">
                        <thead>
                          <tr class="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold sticky top-0">
                            <th class="p-2.5">Code Interne</th>
                            <th class="p-2.5">Code NGAP</th>
                            <th class="p-2.5">Libellé</th>
                            <th class="p-2.5">Catégorie</th>
                            <th class="p-2.5 text-right">Tarif Public</th>
                            <th class="p-2.5 text-right">TNR Remboursable</th>
                          </tr>
                        </thead>
                        <tbody>
                          @for (act of importedActsPreview(); track $index) {
                            <tr class="border-b border-slate-100 hover:bg-slate-50/50">
                              <td class="p-2.5 font-bold font-mono text-slate-800">{{ act.code }}</td>
                              <td class="p-2.5 font-bold font-mono text-slate-500">{{ act.codeNGAP }}</td>
                              <td class="p-2.5 font-semibold text-slate-800">{{ act.name }}</td>
                              <td class="p-2.5">
                                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-100">
                                  {{ act.category }}
                                </span>
                              </td>
                              <td class="p-2.5 text-right font-bold text-slate-900">{{ act.priceDefault }} MAD</td>
                              <td class="p-2.5 text-right font-bold text-teal-600">{{ act.tnrAmount ? act.tnrAmount + ' MAD' : 'Non remboursable' }}</td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                <!-- Footer -->
                <div class="p-6 border-t border-slate-100 flex items-center justify-end gap-3 bg-slate-50">
                  <button
                    type="button"
                    (click)="showImportPreviewModal.set(false)"
                    class="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer">
                    Annuler
                  </button>
                  <button
                    type="button"
                    (click)="commitImportedActs()"
                    class="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 cursor-pointer">
                    Valider & Importer {{ importedActsPreview().length }} actes
                  </button>
                </div>
              </div>
            </div>
          }

          <!-- Formulaire Ajout Acte -->
          @if (showAddActForm()) {
            <div class="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4 animate-slide-up">
              <div class="text-xs font-bold text-slate-800 flex items-center gap-1.5 pb-2 border-b border-slate-200">
                <mat-icon class="text-teal-600 text-sm">library_add</mat-icon>
                <span>Ajout d'un nouvel acte clinique dans le catalogue national</span>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label class="block text-[11px] font-semibold text-slate-700 mb-1">Code Interne de l'Acte *</label>
                  <input
                    type="text"
                    [(ngModel)]="newActForm.code"
                    placeholder="Ex: CCM"
                    class="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-bold focus:border-teal-600 focus:outline-none" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-700 mb-1">Code NGAP National *</label>
                  <input
                    type="text"
                    [(ngModel)]="newActForm.codeNGAP"
                    placeholder="Ex: CCM-CNOPS"
                    class="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs font-bold focus:border-teal-600 focus:outline-none" />
                </div>
                <div class="sm:col-span-2">
                  <label class="block text-[11px] font-semibold text-slate-700 mb-1">Libellé / Désignation de l'Acte *</label>
                  <input
                    type="text"
                    [(ngModel)]="newActForm.name"
                    placeholder="Ex: Couronne Céramo-Métallique"
                    class="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:border-teal-600 focus:outline-none" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label class="block text-[11px] font-semibold text-slate-700 mb-1">Catégorie Clinique *</label>
                  <select
                    [(ngModel)]="newActForm.category"
                    class="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:border-teal-600 focus:outline-none">
                    <option value="Consultation">Consultation / Examen</option>
                    <option value="Soins">Soins conservateurs</option>
                    <option value="Endodontie">Endodontie / Dévitalisation</option>
                    <option value="Chirurgie">Chirurgie bucco-dentaire</option>
                    <option value="Prothèse">Prothèse dentaire conjointe/adjointe</option>
                    <option value="Radiologie">Radiologie / Imagerie</option>
                    <option value="Orthodontie">Orthodontie (ODF)</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-700 mb-1">Prix de Base / Public (MAD) *</label>
                  <input
                    type="number"
                    [(ngModel)]="newActForm.priceDefault"
                    class="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:border-teal-600 focus:outline-none" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-700 mb-1">Tarif National Référence TNR CNSS (MAD)</label>
                  <input
                    type="number"
                    [(ngModel)]="newActForm.tnrAmount"
                    placeholder="0"
                    class="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:border-teal-600 focus:outline-none" />
                </div>
              </div>

              <div>
                <label class="block text-[11px] font-semibold text-slate-700 mb-1">Description / Indications cliniques</label>
                <input
                  type="text"
                  [(ngModel)]="newActForm.description"
                  placeholder="Ex: Couronne unitaire céramo-métallique scellée..."
                  class="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs focus:border-teal-600 focus:outline-none" />
              </div>

              <div class="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  (click)="showAddActForm.set(false)"
                  class="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer">
                  Annuler
                </button>
                <button
                  type="button"
                  (click)="addDentalAct()"
                  class="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold cursor-pointer">
                  Enregistrer l'Acte
                </button>
              </div>
            </div>
          }

          <!-- Filtres et Recherche -->
          <div class="flex items-center justify-between gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 flex-wrap">
            <div class="flex items-center gap-2 flex-1 min-w-[200px]">
              <mat-icon class="text-slate-400 text-sm">search</mat-icon>
              <input
                type="text"
                [(ngModel)]="searchQuery"
                placeholder="Rechercher par code, libellé, catégorie ou code NGAP..."
                class="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-600" />
            </div>

            <div class="text-[11px] font-bold text-slate-500">
              Total nomenclature : <span class="text-teal-600">{{ filteredActs().length }} acte(s)</span>
            </div>
          </div>

          <!-- Table des Actes -->
          <div class="border border-slate-200 rounded-2xl overflow-hidden bg-white">
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                    <th class="p-3">Code Interne</th>
                    <th class="p-3">Code NGAP CNSS</th>
                    <th class="p-3">Libellé de l'Acte</th>
                    <th class="p-3">Catégorie</th>
                    <th class="p-3 text-right">Tarif Public</th>
                    <th class="p-3 text-right">TNR Remboursable</th>
                    <th class="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (act of filteredActs(); track act.id) {
                    <tr class="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                      @if (editingActId === act.id) {
                        <!-- Mode d'édition en ligne -->
                        <td class="p-2">
                          <input type="text" [(ngModel)]="editingActForm.code" class="w-full bg-white border border-slate-200 rounded p-1 text-xs font-bold uppercase" />
                        </td>
                        <td class="p-2">
                          <input type="text" [(ngModel)]="editingActForm.codeNGAP" class="w-full bg-white border border-slate-200 rounded p-1 text-xs" />
                        </td>
                        <td class="p-2">
                          <input type="text" [(ngModel)]="editingActForm.name" class="w-full bg-white border border-slate-200 rounded p-1 text-xs" />
                        </td>
                        <td class="p-2">
                          <select [(ngModel)]="editingActForm.category" class="w-full bg-white border border-slate-200 rounded p-1 text-xs">
                            <option value="Consultation">Consultation</option>
                            <option value="Soins">Soins</option>
                            <option value="Endodontie">Endodontie</option>
                            <option value="Chirurgie">Chirurgie</option>
                            <option value="Prothèse">Prothèse</option>
                            <option value="Radiologie">Radiologie</option>
                            <option value="Orthodontie">Orthodontie</option>
                          </select>
                        </td>
                        <td class="p-2 text-right">
                          <input type="number" [(ngModel)]="editingActForm.priceDefault" class="w-20 bg-white border border-slate-200 rounded p-1 text-xs text-right" />
                        </td>
                        <td class="p-2 text-right">
                          <input type="number" [(ngModel)]="editingActForm.tnrAmount" class="w-20 bg-white border border-slate-200 rounded p-1 text-xs text-right" />
                        </td>
                        <td class="p-2 text-center">
                          <div class="flex items-center justify-center gap-1">
                            <button (click)="saveEditAct()" class="px-2 py-1 bg-teal-600 text-white rounded text-[10px] font-bold cursor-pointer">Sauver</button>
                            <button (click)="editingActId = ''" class="px-2 py-1 bg-slate-200 text-slate-700 rounded text-[10px] font-bold cursor-pointer">Annuler</button>
                          </div>
                        </td>
                      } @else {
                        <!-- Mode lecture normal -->
                        <td class="p-3 font-extrabold text-slate-800 font-mono">{{ act.code }}</td>
                        <td class="p-3 font-bold text-slate-600 font-mono">
                          {{ act.codeNGAP || '-' }}
                        </td>
                        <td class="p-3">
                          <div class="font-bold text-slate-800">{{ act.name }}</div>
                          @if (act.description) {
                            <div class="text-[10px] text-slate-400 mt-0.5">{{ act.description }}</div>
                          }
                        </td>
                        <td class="p-3">
                          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-800 border border-teal-100">
                            {{ act.category }}
                          </span>
                        </td>
                        <td class="p-3 text-right font-extrabold text-slate-900">{{ act.priceDefault }} MAD</td>
                        <td class="p-3 text-right font-extrabold text-teal-600">
                          {{ act.tnrAmount ? act.tnrAmount + ' MAD' : 'Non remboursable' }}
                        </td>
                        <td class="p-3 text-center">
                          <div class="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              (click)="startEditAct(act)"
                              class="p-1 hover:bg-slate-100 text-slate-500 hover:text-teal-600 rounded transition-colors cursor-pointer"
                              title="Modifier l'acte">
                              <mat-icon class="text-base w-4 h-4 flex items-center justify-center">edit</mat-icon>
                            </button>
                            <button
                              type="button"
                              (click)="act.id && deleteAct(act.id)"
                              class="p-1 hover:bg-red-50 text-slate-500 hover:text-red-600 rounded transition-colors cursor-pointer"
                              title="Supprimer définitivement">
                              <mat-icon class="text-base w-4 h-4 flex items-center justify-center">delete</mat-icon>
                            </button>
                          </div>
                        </td>
                      }
                    </tr>
                  } @empty {
                    <tr>
                      <td class="p-8 text-center text-slate-400" colspan="7">
                        Aucun acte clinique trouvé. Veuillez importer la nomenclature CNSS/CNOPS ci-dessus pour peupler la liste d'un seul clic !
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }

      <!-- NEW TENANT MODAL -->
      @if (showTenantModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
          <div class="bg-white rounded-3xl max-w-xl w-full p-8 shadow-2xl space-y-5 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 class="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <mat-icon class="text-teal-600">add_business</mat-icon>
                Nouveau Cabinet Multi-SaaS & Provisioning Automatique
              </h3>
              <button type="button" (click)="showTenantModal.set(false)" class="text-slate-400 hover:text-slate-600 cursor-pointer">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <form (ngSubmit)="saveTenantModal()" class="space-y-4 text-xs">
              <div class="p-3 bg-teal-50 rounded-xl border border-teal-200 text-teal-900 text-[11px] flex items-center gap-2">
                <mat-icon class="text-teal-600 text-base">auto_fix_high</mat-icon>
                <span>Lors de la création, la base de données (Firestore, SQLite ou SQL Server) sera <strong>automatiquement provisionnée</strong> avec ses tables, vues et requêtes pré-configurées.</span>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Code Unique Cabinet *</label>
                  <input type="text" [(ngModel)]="tenantModalForm.tenantCode" name="code" required placeholder="CAB-FES-01" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 font-mono focus:border-teal-600" />
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Nom du Cabinet *</label>
                  <input type="text" [(ngModel)]="tenantModalForm.cabinetName" name="name" required placeholder="Centre Dentaire Dr. ..." class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 font-bold focus:border-teal-600" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Médecin Responsable *</label>
                  <input type="text" [(ngModel)]="tenantModalForm.dentistInCharge" name="dentist" required placeholder="Dr. ..." class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 focus:border-teal-600" />
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Ville *</label>
                  <input type="text" [(ngModel)]="tenantModalForm.city" name="city" required placeholder="Casablanca" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 focus:border-teal-600" />
                </div>
              </div>

              <div class="grid grid-cols-3 gap-3">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Moteur Base de Données *</label>
                  <select [(ngModel)]="tenantModalForm.dbEngine" name="engine" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold focus:border-teal-600">
                    <option value="cloud_firestore">Cloud Firestore</option>
                    <option value="sqlite">SQLite 3 (Local)</option>
                    <option value="sqlserver">Microsoft SQL Server</option>
                    <option value="postgresql">PostgreSQL</option>
                    <option value="mysql">MySQL</option>
                  </select>
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Nom Base / Fichier *</label>
                  <input type="text" [(ngModel)]="tenantModalForm.firestoreDatabaseId" name="dbId" required placeholder="roadental_cabinet_db" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono focus:border-teal-600" />
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Préfixe / Schéma *</label>
                  <input type="text" [(ngModel)]="tenantModalForm.collectionPrefix" name="prefix" required placeholder="cab_fes_01_" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono focus:border-teal-600" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Hôte / Endpoint</label>
                  <input type="text" [(ngModel)]="tenantModalForm.dbHost" name="host" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono focus:border-teal-600" />
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Port</label>
                  <input type="number" [(ngModel)]="tenantModalForm.dbPort" name="port" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono focus:border-teal-600" />
                </div>
              </div>

              <div class="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button type="button" (click)="showTenantModal.set(false)" class="px-4 py-2 font-bold text-slate-600 cursor-pointer">Annuler</button>
                <button type="submit" [disabled]="isSubmittingModal()" class="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold rounded-xl shadow-md cursor-pointer flex items-center gap-2">
                  <mat-icon class="text-sm">{{ isSubmittingModal() ? 'hourglass_top' : 'add' }}</mat-icon>
                  {{ isSubmittingModal() ? 'Provisioning en cours...' : 'Créer & Provisionner la Base' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- EDIT TENANT / DATABASE INSTANCE MODAL -->
      @if (showEditTenantModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
          <div class="bg-white rounded-3xl max-w-xl w-full p-8 shadow-2xl space-y-5 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 class="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <mat-icon class="text-teal-600">tune</mat-icon>
                Modifier l'Instance de Base de Données & Connexions ({{ editingTenantForm.cabinetName }})
              </h3>
              <button type="button" (click)="showEditTenantModal.set(false)" class="text-slate-400 hover:text-slate-600 cursor-pointer">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <form (ngSubmit)="saveEditTenantModal()" class="space-y-4 text-xs">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Code Cabinet *</label>
                  <input type="text" [(ngModel)]="editingTenantForm.tenantCode" name="editCode" required class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 font-mono focus:border-teal-600" />
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Nom du Cabinet *</label>
                  <input type="text" [(ngModel)]="editingTenantForm.cabinetName" name="editName" required class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 font-bold focus:border-teal-600" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Médecin Responsable *</label>
                  <input type="text" [(ngModel)]="editingTenantForm.dentistInCharge" name="editDentist" required class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 focus:border-teal-600" />
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Ville *</label>
                  <input type="text" [(ngModel)]="editingTenantForm.city" name="editCity" required class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 focus:border-teal-600" />
                </div>
              </div>

              <div class="grid grid-cols-3 gap-3">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Moteur Base de Données *</label>
                  <select [(ngModel)]="editingTenantForm.dbEngine" name="editEngine" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold focus:border-teal-600">
                    <option value="cloud_firestore">Cloud Firestore</option>
                    <option value="sqlite">SQLite 3 (Local)</option>
                    <option value="sqlserver">Microsoft SQL Server</option>
                    <option value="postgresql">PostgreSQL</option>
                    <option value="mysql">MySQL</option>
                  </select>
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Nom Base / ID *</label>
                  <input type="text" [(ngModel)]="editingTenantForm.firestoreDatabaseId" name="editDbId" required class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono focus:border-teal-600" />
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Préfixe / Schéma *</label>
                  <input type="text" [(ngModel)]="editingTenantForm.collectionPrefix" name="editPrefix" required class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono focus:border-teal-600" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Hôte / Endpoint</label>
                  <input type="text" [(ngModel)]="editingTenantForm.dbHost" name="editHost" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono focus:border-teal-600" />
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Port</label>
                  <input type="number" [(ngModel)]="editingTenantForm.dbPort" name="editPort" class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono focus:border-teal-600" />
                </div>
              </div>

              <div class="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button type="button" (click)="showEditTenantModal.set(false)" class="px-4 py-2 font-bold text-slate-600 cursor-pointer">Annuler</button>
                <button type="submit" class="px-5 py-2.5 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-bold rounded-xl shadow-md cursor-pointer flex items-center gap-2">
                  <mat-icon class="text-sm">save</mat-icon>
                  Enregistrer les Modifications
                </button>
              </div>
            </form>
          </div>
        </div>
      }

    </div>
  `
})
export class ClinicSettingsComponent {
  service = inject(DentalDataService);
  tenantService = inject(TenantDatabaseService);
  firebase = inject(FirebaseService);
  dbConfigService = inject(DatabaseConfigService);
  provisioningService = inject(DatabaseProvisioningService);

  activeTab = signal<'TENANT_DB' | 'SCHEMAS_VIEWS' | 'MIGRATION' | 'ISOLATION_AUDIT' | 'CABINET' | 'THEME' | 'BACKUP' | 'CHAIRS' | 'NOMENCLATURE' | 'ABOUT_GUIDE'>('NOMENCLATURE');
  settings = computed(() => this.service.clinicSettings());
  connectionResult = signal<{ success: boolean; latencyMs: number; message: string; details: string } | null>(null);

  activeBlueprint = computed<CabinetSchemaBlueprint>(() => {
    const active = this.tenantService.activeTenant();
    return this.provisioningService.generateSchemaBlueprint(active);
  });

  // Migration State
  migrationSourceId = 'tenant-casablanca-01';
  migrationTargetId = 'tenant-fes-05';
  isMigrating = signal<boolean>(false);
  migrationReport = signal<DatabaseMigrationReport | null>(null);

  // Modal State
  showTenantModal = signal<boolean>(false);
  isSubmittingModal = signal<boolean>(false);
  showEditTenantModal = signal<boolean>(false);
  editingTenantForm = {} as TenantDatabaseCredentials;
  tenantModalForm = {
    tenantCode: '',
    cabinetName: '',
    dentistInCharge: '',
    specialty: 'Chirurgie Dentaire & Implantologie',
    inpeNumber: '000000000',
    iceNumber: '000000000000000',
    ifNumber: '00000000',
    contactEmail: 'contact@cabinet.ma',
    contactPhone: '+212 500 00 00 00',
    city: 'Casablanca',
    address: '',
    dbEngine: 'sqlite' as DatabaseEngine,
    dbHost: 'localhost:sqlite3',
    dbPort: 0,
    dbName: 'roadental_cabinet.sqlite3',
    firestoreProjectId: 'gen-lang-client-0995817677',
    firestoreDatabaseId: 'ai-studio-roadental-1d531b4e-24fc-4ca4-9a9d-6a8b47bb994b',
    dbUser: 'sqlite_local_dba',
    collectionPrefix: 'cab_new_01_',
    sslEnabled: true,
    status: 'active' as const,
    isPrimary: false,
    storageUsedMb: 0,
    maxStorageMb: 25000
  };

  auditResult = signal<{
    totalTenants: number;
    isolatedInstancesCount: number;
    partitionKeyCollisions: number;
    overallStatus: 'secure' | 'warning' | 'error';
    auditTimestamp: string;
    details: string[];
  } | null>(null);

  // --- FAUTEUILS (CHAIRS) STATE & ACTIONS ---
  newChairName = '';
  editingChairId = '';
  editingChairName = '';

  addChair() {
    if (!this.newChairName.trim()) {
      alert('Veuillez entrer un nom pour le fauteuil.');
      return;
    }
    this.service.addChair(this.newChairName.trim());
    this.newChairName = '';
  }

  startEditChair(id: string, name: string) {
    this.editingChairId = id;
    this.editingChairName = name;
  }

  saveEditChair() {
    if (!this.editingChairName.trim()) {
      alert('Le nom du fauteuil ne peut pas être vide.');
      return;
    }
    this.service.updateChair(this.editingChairId, this.editingChairName.trim());
    this.editingChairId = '';
  }

  deleteChair(id: string) {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce fauteuil ? Tous les rendez-vous planifiés sur ce fauteuil resteront visibles.')) {
      this.service.deleteChair(id);
    }
  }

  getChairAppointmentCount(chairId: string): number {
    const appts = this.service.appointments();
    const today = new Date().toISOString().split('T')[0];
    return appts.filter(a => a.chairId === chairId && a.date === today).length;
  }

  // --- NOMENCLATURE CNSS STATE & ACTIONS ---
  searchQuery = '';
  showAddActForm = signal<boolean>(false);
  showCSVImportArea = signal<boolean>(false);
  newActForm: {
    code: string;
    codeNGAP: string;
    name: string;
    category: 'Consultation' | 'Soins' | 'Endodontie' | 'Chirurgie' | 'Prothèse' | 'Orthodontie' | 'Parodontologie' | 'Radiologie';
    priceDefault: number;
    tnrAmount: number;
    description: string;
  } = {
    code: '',
    codeNGAP: '',
    name: '',
    category: 'Soins',
    priceDefault: 200,
    tnrAmount: 0,
    description: ''
  };

  editingActId = '';
  editingActForm: {
    id: string;
    code: string;
    codeNGAP: string;
    name: string;
    category: 'Consultation' | 'Soins' | 'Endodontie' | 'Chirurgie' | 'Prothèse' | 'Orthodontie' | 'Parodontologie' | 'Radiologie';
    priceDefault: number;
    tnrAmount: number;
    description: string;
  } = {
    id: '',
    code: '',
    codeNGAP: '',
    name: '',
    category: 'Soins',
    priceDefault: 200,
    tnrAmount: 0,
    description: ''
  };

  importNomenclature() {
    this.service.importCNSSNomenclature();
    alert('Importation automatique de la nomenclature CNSS/CNOPS Maroc effectuée avec succès !');
  }

  // File upload state for nomenclature import
  importDragActive = signal<boolean>(false);
  importedActsPreview = signal<DentalAct[]>([]);
  showImportPreviewModal = signal<boolean>(false);

  onNomenclatureFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.parseCSVFile(input.files[0]);
    }
  }

  onNomenclatureFileDropped(event: DragEvent) {
    event.preventDefault();
    this.importDragActive.set(false);
    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      this.parseCSVFile(event.dataTransfer.files[0]);
    }
  }

  parseCSVFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const text = reader.result as string;
      this.processCSVData(text);
    };
    reader.readAsText(file);
  }

  processCSVData(csvText: string) {
    const lines = csvText.split(/\r?\n/);
    if (lines.length === 0) {
      alert('Le fichier est vide.');
      return;
    }

    const headerLine = lines[0];
    let sep = ',';
    if (headerLine.includes(';')) sep = ';';
    else if (headerLine.includes('\t')) sep = '\t';

    const parsedActs: DentalAct[] = [];
    const rawHeaders = headerLine.split(sep).map(h => h.trim().replace(/^["']|["']$/g, '').toLowerCase());
    
    let codeIdx = rawHeaders.findIndex(h => h.includes('code') && !h.includes('ngap'));
    let codeNgapIdx = rawHeaders.findIndex(h => h.includes('ngap'));
    let nameIdx = rawHeaders.findIndex(h => h.includes('name') || h.includes('libelle') || h.includes('designation') || h.includes('nom') || h.includes('acte'));
    let categoryIdx = rawHeaders.findIndex(h => h.includes('cat') || h.includes('type') || h.includes('famille'));
    let priceIdx = rawHeaders.findIndex(h => h.includes('price') || h.includes('tarif') || h.includes('base') || h.includes('public'));
    let tnrIdx = rawHeaders.findIndex(h => h.includes('tnr') || h.includes('rembours') || h.includes('reference'));

    if (codeIdx === -1) codeIdx = 0;
    if (codeNgapIdx === -1) codeNgapIdx = 1;
    if (nameIdx === -1) nameIdx = 2;
    if (categoryIdx === -1) categoryIdx = 3;
    if (priceIdx === -1) priceIdx = 4;
    if (tnrIdx === -1) tnrIdx = 5;

    let idx = 0;
    for (const lineRaw of lines) {
      idx++;
      if (idx === 1) continue; // Skip header

      const line = lineRaw.trim();
      if (!line) continue;

      let parts: string[] = [];
      if (sep === ',') {
        let inQuotes = false;
        let token = '';
        for (const char of line) {
          if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            parts.push(token);
            token = '';
          } else {
            token += char;
          }
        }
        parts.push(token);
      } else {
        parts = line.split(sep);
      }

      parts = parts.map(p => p.trim().replace(/^["']|["']$/g, ''));
      if (parts.length < 2) continue;

      const code = parts[codeIdx] ? parts[codeIdx].toUpperCase() : `ACT-${Date.now()}-${idx}`;
      const codeNGAP = parts[codeNgapIdx] || code;
      const name = parts[nameIdx] || 'Soin dentaire importé';
      
      const categoryRaw = parts[categoryIdx] ? parts[categoryIdx].toLowerCase() : 'soins';
      let category: 'Consultation' | 'Soins' | 'Endodontie' | 'Chirurgie' | 'Prothèse' | 'Orthodontie' | 'Parodontologie' | 'Radiologie' = 'Soins';
      
      if (categoryRaw.includes('consult')) category = 'Consultation';
      else if (categoryRaw.includes('soin')) category = 'Soins';
      else if (categoryRaw.includes('endo')) category = 'Endodontie';
      else if (categoryRaw.includes('chir')) category = 'Chirurgie';
      else if (categoryRaw.includes('prot')) category = 'Prothèse';
      else if (categoryRaw.includes('rad')) category = 'Radiologie';
      else if (categoryRaw.includes('orth') || categoryRaw.includes('odf')) category = 'Orthodontie';
      else if (categoryRaw.includes('paro')) category = 'Parodontologie';

      const priceDefault = Number(parts[priceIdx]) || 200;
      const tnrAmount = Number(parts[tnrIdx]) || undefined;
      const description = parts[6] || `Importé de la nomenclature officielle`;

      parsedActs.push({
        code,
        codeNGAP,
        name,
        category,
        priceDefault,
        tnrAmount,
        description
      });
    }

    if (parsedActs.length === 0) {
      alert('Aucune ligne valide trouvée dans le fichier.');
      return;
    }

    this.importedActsPreview.set(parsedActs);
    this.showImportPreviewModal.set(true);
  }

  commitImportedActs() {
    const list = this.importedActsPreview();
    for (const act of list) {
      this.service.addDentalAct(act);
    }
    alert(`Importation réussie de ${list.length} actes dans la nomenclature !`);
    this.showImportPreviewModal.set(false);
    this.importedActsPreview.set([]);
  }

  addDentalAct() {
    if (!this.newActForm.code.trim() || !this.newActForm.name.trim()) {
      alert('Veuillez spécifier un code et un nom d\'acte.');
      return;
    }
    this.service.addDentalAct({
      code: this.newActForm.code.trim().toUpperCase(),
      codeNGAP: this.newActForm.codeNGAP.trim() || this.newActForm.code.trim().toUpperCase(),
      name: this.newActForm.name.trim(),
      category: this.newActForm.category,
      priceDefault: Number(this.newActForm.priceDefault) || 0,
      tnrAmount: Number(this.newActForm.tnrAmount) || undefined,
      description: this.newActForm.description.trim() || undefined
    });

    this.newActForm = {
      code: '',
      codeNGAP: '',
      name: '',
      category: 'Soins',
      priceDefault: 200,
      tnrAmount: 0,
      description: ''
    };
    this.showAddActForm.set(false);
  }

  startEditAct(act: DentalAct) {
    this.editingActId = act.id || '';
    this.editingActForm = {
      id: act.id || '',
      code: act.code,
      codeNGAP: act.codeNGAP || '',
      name: act.name,
      category: act.category,
      priceDefault: act.priceDefault || 0,
      tnrAmount: act.tnrAmount || 0,
      description: act.description || ''
    };
  }

  saveEditAct() {
    if (!this.editingActForm.code.trim() || !this.editingActForm.name.trim()) {
      alert('Le code et le nom de l\'acte ne peuvent pas être vides.');
      return;
    }
    this.service.updateDentalAct({
      id: this.editingActForm.id,
      code: this.editingActForm.code.trim().toUpperCase(),
      codeNGAP: this.editingActForm.codeNGAP.trim() || this.editingActForm.code.trim().toUpperCase(),
      name: this.editingActForm.name.trim(),
      category: this.editingActForm.category,
      priceDefault: Number(this.editingActForm.priceDefault) || 0,
      tnrAmount: Number(this.editingActForm.tnrAmount) || undefined,
      description: this.editingActForm.description.trim() || undefined
    });
    this.editingActId = '';
  }

  deleteAct(id: string) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet acte de la nomenclature ?')) {
      this.service.deleteDentalAct(id);
    }
  }

  filteredActs = computed(() => {
    const query = this.searchQuery.toLowerCase().trim();
    const list = this.service.dentalActs();
    if (!query) return list;
    return list.filter(a => 
      a.code.toLowerCase().includes(query) || 
      (a.codeNGAP && a.codeNGAP.toLowerCase().includes(query)) ||
      a.name.toLowerCase().includes(query) ||
      a.category.toLowerCase().includes(query)
    );
  });

  constructor() {
    this.runAudit();
    const tenants = this.tenantService.tenants();
    if (tenants.length >= 2) {
      this.migrationSourceId = tenants[0].id;
      this.migrationTargetId = tenants[1].id;
    }
  }

  saveSettings() {
    this.service.updateClinicSettings(this.settings());
  }

  setMedicalTheme(mode: 'light-medical' | 'dark-medical') {
    this.service.setThemeMode(mode);
  }

  updateActiveTenantField(field: keyof TenantDatabaseCredentials, value: unknown) {
    const active = this.tenantService.activeTenant();
    if (active) {
      this.tenantService.updateTenant(active.id, { [field]: value });
    }
  }

  async testTenantConnection(tenant: TenantDatabaseCredentials) {
    this.connectionResult.set(null);
    const result = await this.tenantService.testDatabaseConnection(tenant);
    this.connectionResult.set(result);
  }

  async testAllConnections() {
    const tenants = this.tenantService.tenants();
    for (const t of tenants) {
      await this.tenantService.testConnection(t.id);
    }
    const active = this.tenantService.activeTenant();
    if (active) {
      this.testTenantConnection(active);
    }
  }

  runAudit() {
    const res = this.tenantService.runDataIsolationAudit();
    this.auditResult.set(res);
  }

  openNewTenantModal() {
    const nextIdx = this.tenantService.tenants().length + 1;
    this.tenantModalForm = {
      tenantCode: `CAB-CABINET-${nextIdx}`,
      cabinetName: '',
      dentistInCharge: '',
      specialty: 'Chirurgie Dentaire & Implantologie',
      inpeNumber: '000000000',
      iceNumber: '000000000000000',
      ifNumber: '00000000',
      contactEmail: 'contact@cabinet.ma',
      contactPhone: '+212 500 00 00 00',
      city: 'Casablanca',
      address: '',
      dbEngine: 'sqlite',
      dbHost: 'localhost:sqlite3',
      dbPort: 0,
      dbName: `roadental_cab_${nextIdx}.sqlite3`,
      firestoreProjectId: 'gen-lang-client-0995817677',
      firestoreDatabaseId: `ai-studio-roadental-cab-${nextIdx}`,
      dbUser: 'applet-user',
      collectionPrefix: `cab_tenant_0${nextIdx}_`,
      sslEnabled: true,
      status: 'active',
      isPrimary: false,
      storageUsedMb: 0,
      maxStorageMb: 25000
    };
    this.showTenantModal.set(true);
  }

  editTenant(tenant: TenantDatabaseCredentials) {
    this.tenantService.switchTenant(tenant.id);
  }

  openEditTenantModal(tenant: TenantDatabaseCredentials) {
    this.editingTenantForm = { ...tenant };
    this.showEditTenantModal.set(true);
  }

  saveEditTenantModal() {
    if (!this.editingTenantForm.tenantCode || !this.editingTenantForm.cabinetName) return;
    this.tenantService.updateTenant(this.editingTenantForm.id, this.editingTenantForm);
    this.showEditTenantModal.set(false);
    this.runAudit();
    alert('Instance de base de données et connexions mises à jour avec succès !');
  }

  deleteTenantInstance(tenant: TenantDatabaseCredentials) {
    if (tenant.isPrimary) {
      alert("Impossible de supprimer le cabinet principal.");
      return;
    }
    if (confirm(`Voulez-vous vraiment supprimer l'instance de base de données du cabinet "${tenant.cabinetName}" (${tenant.tenantCode}) ? Cette action est irréversible.`)) {
      const success = this.tenantService.deleteTenant(tenant.id);
      if (success) {
        this.runAudit();
        alert("Instance de base de données supprimée avec succès.");
      } else {
        alert("Erreur lors de la suppression.");
      }
    }
  }

  async saveTenantModal() {
    if (!this.tenantModalForm.tenantCode || !this.tenantModalForm.cabinetName) return;

    this.isSubmittingModal.set(true);
    try {
      const res = await this.tenantService.addTenant(this.tenantModalForm);
      this.showTenantModal.set(false);
      this.runAudit();
      // Switch to newly created tenant
      this.tenantService.setActiveTenant(res.tenant.id);
    } finally {
      this.isSubmittingModal.set(false);
    }
  }

  getSourceTenant(): TenantDatabaseCredentials | undefined {
    return this.tenantService.tenants().find(t => t.id === this.migrationSourceId);
  }

  getTargetTenant(): TenantDatabaseCredentials | undefined {
    return this.tenantService.tenants().find(t => t.id === this.migrationTargetId);
  }

  async startMigrationProcess() {
    const src = this.getSourceTenant();
    const tgt = this.getTargetTenant();
    if (!src || !tgt || src.id === tgt.id) return;

    this.isMigrating.set(true);
    this.migrationReport.set(null);

    try {
      const report = await this.provisioningService.migrateBetweenEngines(
        src,
        tgt,
        {
          patients: this.service.patients(),
          appointments: this.service.appointments(),
          invoices: this.service.invoices(),
          prescriptions: this.service.consultations(),
          radiologies: this.service.radiographies(),
          stockItems: this.service.products(),
          treasuryTransactions: this.service.cashTransactions()
        }
      );
      this.migrationReport.set(report);
    } finally {
      this.isMigrating.set(false);
    }
  }

  downloadSqlScript(blueprint: CabinetSchemaBlueprint) {
    const sql = this.provisioningService.generateSqlDdlScript(blueprint);
    const blob = new Blob([sql], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `schema_${blueprint.engine}_${blueprint.cabinetId.toLowerCase()}.sql`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  downloadDump() {
    const dump = this.service.exportDatabaseDump();
    const blob = new Blob([dump], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `roadental_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        if (text) {
          const success = this.service.importDatabaseDump(text);
          if (success) {
            alert('Base de données restaurée avec succès.');
          } else {
            alert('Format de fichier de sauvegarde invalide.');
          }
        }
      };
      reader.readAsText(input.files[0]);
    }
  }
}
