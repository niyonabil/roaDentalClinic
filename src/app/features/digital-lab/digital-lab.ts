import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';
import { LabCase, LabMachine } from '../../core/models/dental.types';
import { DigitalLabDashboardComponent } from './digital-lab-dashboard';
import { DigitalLabQueueComponent } from './digital-lab-queue';
import { DigitalLabFileHistoryComponent } from './digital-lab-file-history';

@Component({
  selector: 'app-digital-lab',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      
      <!-- Top Overview Header -->
      <div
        [class.bg-white]="service.themeMode() === 'light-medical'"
        [class.border-slate-200]="service.themeMode() === 'light-medical'"
        [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
        [class.border-slate-800]="service.themeMode() === 'dark-medical'"
        class="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl border shadow-xs">
        <div>
          <h2
            [class.text-slate-900]="service.themeMode() === 'light-medical'"
            [class.text-white]="service.themeMode() === 'dark-medical'"
            class="text-base font-bold flex items-center gap-2">
            <mat-icon class="text-teal-600">biotech</mat-icon>
            Laboratoire Numérique & Prothèse Dentaire (CAD/CAM)
          </h2>
          <p
            [class.text-slate-500]="service.themeMode() === 'light-medical'"
            [class.text-slate-400]="service.themeMode() === 'dark-medical'"
            class="text-xs mt-1">
            Gérez le cycle réel complet de vos travaux de prothèse : de la numérisation STL/3D aux phases d'usinage, de frittage et de contrôle qualité clinique.
          </p>
        </div>

        <div class="flex items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            (click)="toggleMachineModal(true)"
            class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 border border-slate-200">
            <mat-icon class="text-sm">settings_suggest</mat-icon>
            + Équipement CAD/CAM
          </button>
          
          <button
            type="button"
            (click)="openAddCaseForm()"
            class="px-4 py-2 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer">
            <mat-icon class="text-sm">add_circle</mat-icon>
            Commander un Travail Labo
          </button>
        </div>
      </div>

      <!-- Lab KPIs Panel -->
      <div class="grid grid-cols-2 md:grid-cols-5 gap-4">
        <!-- Total Active Cases -->
        <div
          [class.bg-white]="service.themeMode() === 'light-medical'"
          [class.border-slate-200]="service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
          [class.border-slate-800]="service.themeMode() === 'dark-medical'"
          class="p-4 rounded-xl border shadow-2xs flex flex-col justify-between">
          <span class="text-[10px] uppercase font-extrabold text-slate-500 tracking-wider">Total Actifs</span>
          <div class="flex items-baseline gap-2 mt-2">
            <span class="text-2xl font-black text-slate-900 dark:text-white">{{ activeCases().length }}</span>
            <span class="text-[10px] font-bold text-teal-600">commandes</span>
          </div>
        </div>

        <!-- CAD/CAM Design Phase -->
        <div
          [class.bg-white]="service.themeMode() === 'light-medical'"
          [class.border-slate-200]="service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
          [class.border-slate-800]="service.themeMode() === 'dark-medical'"
          class="p-4 rounded-xl border shadow-2xs flex flex-col justify-between">
          <span class="text-[10px] uppercase font-extrabold text-indigo-500 tracking-wider flex items-center gap-1">
            <span class="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
            CAD / Conception
          </span>
          <div class="flex items-baseline gap-2 mt-2">
            <span class="text-2xl font-black text-indigo-600 dark:text-indigo-400">{{ cadPhaseCases().length }}</span>
            <span class="text-[10px] font-bold text-slate-400">en cours</span>
          </div>
        </div>

        <!-- Fabrication (Milling/3D Printing) -->
        <div
          [class.bg-white]="service.themeMode() === 'light-medical'"
          [class.border-slate-200]="service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
          [class.border-slate-800]="service.themeMode() === 'dark-medical'"
          class="p-4 rounded-xl border shadow-2xs flex flex-col justify-between">
          <span class="text-[10px] uppercase font-extrabold text-amber-500 tracking-wider flex items-center gap-1">
            <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
            Usinage / Impression
          </span>
          <div class="flex items-baseline gap-2 mt-2">
            <span class="text-2xl font-black text-amber-600 dark:text-amber-400">{{ productionCases().length }}</span>
            <span class="text-[10px] font-bold text-slate-400">machines</span>
          </div>
        </div>

        <!-- Quality Control -->
        <div
          [class.bg-white]="service.themeMode() === 'light-medical'"
          [class.border-slate-200]="service.themeMode() === 'light-medical'"
          [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
          [class.border-slate-800]="service.themeMode() === 'dark-medical'"
          class="p-4 rounded-xl border shadow-2xs flex flex-col justify-between">
          <span class="text-[10px] uppercase font-extrabold text-purple-500 tracking-wider flex items-center gap-1">
            <span class="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
            Contrôle Clinique
          </span>
          <div class="flex items-baseline gap-2 mt-2">
            <span class="text-2xl font-black text-purple-600 dark:text-purple-400">{{ qaCases().length }}</span>
            <span class="text-[10px] font-bold text-slate-400">en attente</span>
          </div>
        </div>

        <!-- High Priority / Alerts -->
        <div
          [class.bg-red-50]="service.themeMode() === 'light-medical' && urgentCases().length > 0"
          [class.bg-white]="service.themeMode() === 'light-medical' && urgentCases().length === 0"
          [class.border-red-200]="service.themeMode() === 'light-medical' && urgentCases().length > 0"
          [class.border-slate-200]="service.themeMode() === 'light-medical' && urgentCases().length === 0"
          [class.bg-red-950/20]="service.themeMode() === 'dark-medical' && urgentCases().length > 0"
          [class.bg-slate-900]="service.themeMode() === 'dark-medical' && urgentCases().length === 0"
          [class.border-red-900]="service.themeMode() === 'dark-medical' && urgentCases().length > 0"
          [class.border-slate-800]="service.themeMode() === 'dark-medical' && urgentCases().length === 0"
          class="p-4 rounded-xl border shadow-2xs flex flex-col justify-between transition-colors">
          <span class="text-[10px] uppercase font-extrabold text-red-600 tracking-wider flex items-center gap-1">
            <mat-icon class="text-xs text-red-500">priority_high</mat-icon>
            Urgents / Retards
          </span>
          <div class="flex items-baseline gap-2 mt-2">
            <span class="text-2xl font-black text-red-600">{{ urgentCases().length }}</span>
            <span class="text-[10px] font-bold text-red-500">travaux</span>
          </div>
        </div>
      </div>

      <!-- Main Section: Equipment Monitor on Left, Case Tracking on Right -->
      <div class="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        <!-- Left Sidebar: CAD/CAM Equipment Live State -->
        <div class="lg:col-span-1 space-y-6">
          <div class="space-y-3">
            <h3
              [class.text-slate-800]="service.themeMode() === 'light-medical'"
              [class.text-slate-200]="service.themeMode() === 'dark-medical'"
              class="text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
              <mat-icon class="text-teal-600 text-sm">precision_manufacturing</mat-icon>
              Moniteur CAD/CAM Live
            </h3>

            <!-- Machine List -->
            <div class="space-y-3">
              @for (mach of service.labMachines(); track mach.id) {
                <div
                  [class.bg-white]="service.themeMode() === 'light-medical'"
                  [class.border-slate-200]="service.themeMode() === 'light-medical'"
                  [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
                  [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                  class="p-3.5 rounded-2xl border shadow-3xs flex flex-col gap-2.5">
                  <div class="flex items-start justify-between">
                    <div>
                      <h4 class="text-xs font-black" [class.text-slate-900]="service.themeMode() === 'light-medical'" [class.text-white]="service.themeMode() === 'dark-medical'">
                        {{ mach.name }}
                      </h4>
                      <p class="text-[9px] uppercase font-bold text-slate-400 mt-0.5">
                        {{ mach.brand }} • {{ getMachineTypeLabel(mach.type) }}
                      </p>
                    </div>

                    <span
                      [class.bg-emerald-100]="mach.status === 'disponible'"
                      [class.text-emerald-800]="mach.status === 'disponible'"
                      [class.bg-amber-100]="mach.status === 'en_production'"
                      [class.text-amber-800]="mach.status === 'en_production'"
                      [class.bg-yellow-100]="mach.status === 'maintenance'"
                      [class.text-yellow-800]="mach.status === 'maintenance'"
                      [class.bg-red-100]="mach.status === 'panne'"
                      [class.text-red-800]="mach.status === 'panne'"
                      class="px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase">
                      {{ getMachineStatusLabel(mach.status) }}
                    </span>
                  </div>

                  <!-- Cycle Progress bar / metadata -->
                  <div>
                    <div class="flex items-center justify-between text-[9px] font-bold text-slate-500">
                      <span>Usure des fraises / têtes</span>
                      <span>{{ mach.totalCycles % 100 }}%</span>
                    </div>
                    <div class="w-full bg-slate-100 dark:bg-slate-850 rounded-full h-1 mt-1 overflow-hidden">
                      <div
                        [style.width.%]="mach.totalCycles % 100"
                        [class.bg-emerald-500]="(mach.totalCycles % 100) < 70"
                        [class.bg-amber-500]="(mach.totalCycles % 100) >= 70 && (mach.totalCycles % 100) < 90"
                        [class.bg-red-500]="(mach.totalCycles % 100) >= 90"
                        class="h-full rounded-full transition-all duration-300">
                      </div>
                    </div>
                  </div>

                  <div class="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2 text-[9px] font-bold">
                    <span class="text-slate-400">{{ mach.totalCycles }} cycles exécutés</span>
                    
                    <button
                      type="button"
                      (click)="incrementMachine(mach)"
                      class="px-2 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-750 border border-slate-200/60 dark:border-slate-750 rounded-lg flex items-center gap-1 transition-all cursor-pointer">
                      <mat-icon class="text-[10px] h-3 w-3 leading-none">play_arrow</mat-icon>
                      Lancer Cycle
                    </button>
                  </div>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Right Side: Order Case List and Flow -->
        <div class="lg:col-span-3 space-y-4">
          <!-- Filters & Header Row -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-bold">
            <!-- Search field -->
            <div class="relative flex-1 max-w-sm">
              <mat-icon class="absolute left-3 top-2.5 text-slate-400 text-sm">search</mat-icon>
              <input
                type="text"
                [(ngModel)]="searchQuery"
                placeholder="Rechercher par patient, praticien ou numéro..."
                [class.bg-white]="service.themeMode() === 'light-medical'"
                [class.border-slate-200]="service.themeMode() === 'light-medical'"
                [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
                [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                class="w-full pl-9 pr-4 py-2.5 rounded-xl border focus:outline-none text-xs font-semibold" />
            </div>

            <!-- Priority filter -->
            <div class="flex items-center gap-1.5">
              <span class="text-slate-400 uppercase text-[10px]">Filtrer priorité :</span>
              <select
                [(ngModel)]="priorityFilter"
                [class.bg-white]="service.themeMode() === 'light-medical'"
                [class.border-slate-200]="service.themeMode() === 'light-medical'"
                [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
                [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                class="px-2.5 py-1.5 rounded-xl border font-bold text-xs">
                <option value="all">Toutes</option>
                <option value="haute">Haute</option>
                <option value="normale">Normale</option>
                <option value="basse">Basse</option>
              </select>
            </div>
          </div>

          <!-- Filter tabs by workflow statuses -->
          <div
            [class.border-slate-200]="service.themeMode() === 'light-medical'"
            [class.border-slate-800]="service.themeMode() === 'dark-medical'"
            class="flex items-center gap-1 border-b pb-2 overflow-x-auto text-[10px] font-black uppercase tracking-wider">
            @for (tab of statusTabs; track tab.id) {
              <button
                type="button"
                (click)="selectedStatusFilter.set(tab.id)"
                [class.bg-teal-600]="selectedStatusFilter() === tab.id"
                [class.text-white]="selectedStatusFilter() === tab.id"
                [class.bg-white]="selectedStatusFilter() !== tab.id && service.themeMode() === 'light-medical'"
                [class.text-slate-600]="selectedStatusFilter() !== tab.id && service.themeMode() === 'light-medical'"
                [class.bg-slate-900]="selectedStatusFilter() !== tab.id && service.themeMode() === 'dark-medical'"
                [class.text-slate-300]="selectedStatusFilter() !== tab.id && service.themeMode() === 'dark-medical'"
                class="px-3 py-2 rounded-xl border border-slate-200/50 dark:border-slate-800/40 hover:border-teal-400 transition-all cursor-pointer whitespace-nowrap">
                {{ tab.label }} ({{ getCaseCountByStatus(tab.id) }})
              </button>
            }
          </div>

          <!-- Empty State -->
          @if (filteredCases().length === 0) {
            <div class="text-center py-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-8 shadow-3xs">
              <div class="w-16 h-16 bg-teal-50 dark:bg-slate-950 text-teal-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <mat-icon class="text-3xl h-8 w-8 leading-none">biotech</mat-icon>
              </div>
              <h3 class="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wide">Aucune commande de prothèse</h3>
              <p class="text-[11px] text-slate-400 mt-1 max-w-md mx-auto">
                Commencez par planifier et commander un travail labo pour vos patients à l'aide du bouton ci-dessus.
              </p>
            </div>
          } @else {
            <!-- Active Case list grid -->
            <div class="space-y-3">
              @for (c of filteredCases(); track c.id) {
                <div
                  (click)="selectCase(c)"
                  [class.ring-2]="selectedCaseId() === c.id"
                  [class.ring-teal-500]="selectedCaseId() === c.id"
                  [class.bg-teal-50/10]="selectedCaseId() === c.id"
                  [class.bg-white]="service.themeMode() === 'light-medical' && selectedCaseId() !== c.id"
                  [class.border-slate-200]="service.themeMode() === 'light-medical'"
                  [class.bg-slate-900]="service.themeMode() === 'dark-medical' && selectedCaseId() !== c.id"
                  [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                  class="p-4 rounded-2xl border shadow-3xs transition-all hover:border-teal-400/80 cursor-pointer flex flex-col md:flex-row justify-between gap-4">
                  
                  <div class="space-y-1.5 flex-1 min-w-0">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span class="text-[9px] font-mono font-bold text-teal-600 bg-teal-50 dark:bg-teal-950/30 px-2 py-0.5 rounded border border-teal-200/50">
                        {{ c.orderNumber }}
                      </span>
                      <span
                        [class.bg-red-100]="c.priority === 'haute'"
                        [class.text-red-800]="c.priority === 'haute'"
                        [class.bg-amber-100]="c.priority === 'normale'"
                        [class.text-amber-800]="c.priority === 'normale'"
                        [class.bg-slate-100]="c.priority === 'basse'"
                        [class.text-slate-800]="c.priority === 'basse'"
                        class="px-2 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-wide">
                        {{ c.priority }}
                      </span>

                      <span
                        [class.bg-purple-100]="c.status === 'conception_cad'"
                        [class.text-purple-800]="c.status === 'conception_cad'"
                        [class.bg-cyan-100]="c.status === 'impression_3d' || c.status === 'usinage'"
                        [class.text-cyan-800]="c.status === 'impression_3d' || c.status === 'usinage'"
                        [class.bg-emerald-100]="c.status === 'livre'"
                        [class.text-emerald-800]="c.status === 'livre'"
                        [class.bg-red-100]="c.status === 'a_retoucher' || c.status === 'rejete'"
                        [class.text-red-800]="c.status === 'a_retoucher' || c.status === 'rejete'"
                        [class.bg-slate-100]="c.status === 'brouillon'"
                        [class.text-slate-800]="c.status === 'brouillon'"
                        class="px-2 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-wide">
                        {{ getStatusLabel(c.status) }}
                      </span>
                    </div>

                    <h4 class="text-xs font-black flex items-center gap-2" [class.text-slate-950]="service.themeMode() === 'light-medical'" [class.text-white]="service.themeMode() === 'dark-medical'">
                      {{ c.patientName }}
                    </h4>

                    <div class="text-[10px] text-slate-500 font-medium flex items-center gap-3 flex-wrap">
                      <span class="flex items-center gap-1">
                        <mat-icon class="text-xs">dentistry</mat-icon>
                        Prothèse: <strong>{{ getWorkTypeLabel(c.workType) }}</strong>
                      </span>
                      @if (c.toothNumbers && c.toothNumbers.length > 0) {
                        <span class="flex items-center gap-1 bg-slate-50 dark:bg-slate-850 px-1.5 py-0.2 rounded border border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[9px]">
                          Dents: {{ c.toothNumbers.join(', ') }}
                        </span>
                      }
                      <span class="flex items-center gap-1">
                        <mat-icon class="text-xs">palette</mat-icon>
                        Teinte: <strong>{{ c.shade }}</strong>
                      </span>
                    </div>
                  </div>

                  <!-- Date, Cost, and Progress column -->
                  <div class="flex flex-row md:flex-col items-start md:items-end justify-between md:justify-center gap-3 shrink-0 text-right">
                    <div class="text-left md:text-right">
                      <p class="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Date d'attente</p>
                      <p class="text-xs font-black text-slate-800 dark:text-slate-200">
                        {{ c.expectedDate }}
                      </p>
                    </div>

                    <div>
                      <p class="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Coût / Facturé</p>
                      <p class="text-xs font-black text-slate-900 dark:text-teal-400">
                        {{ c.cost }} DH <span class="text-[9px] font-medium text-slate-400">/ {{ c.patientCharge }} DH</span>
                      </p>
                    </div>
                  </div>
                </div>

                <!-- Expanded Case Detail View attached directly inside the active list -->
                @if (selectedCaseId() === c.id) {
                  <div
                    [class.bg-slate-50/50]="service.themeMode() === 'light-medical'"
                    [class.bg-slate-950/40]="service.themeMode() === 'dark-medical'"
                    class="p-5 rounded-2xl border-x border-b border-teal-500/20 -mt-2.5 animate-fade-in space-y-6">
                    
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                      
                      <!-- Col 1: Tasks Checklist -->
                      <div class="space-y-3">
                        <h5 class="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wide flex items-center gap-1.5">
                          <mat-icon class="text-teal-600 text-sm">assignment_turned_in</mat-icon>
                          Tâches de Fabrication
                        </h5>

                        <div class="space-y-2">
                          @for (task of c.tasks; track task.id) {
                            <div class="flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800/80 shadow-3xs">
                              <span class="text-xs font-bold" [class.text-slate-400]="task.status === 'termine'">
                                {{ task.name }}
                              </span>

                              <!-- Quick Status dropdown -->
                              <select
                                [ngModel]="task.status"
                                (ngModelChange)="updateTaskStatus(c, task.id, $event)"
                                [class.bg-emerald-50]="task.status === 'termine'"
                                [class.text-emerald-800]="task.status === 'termine'"
                                [class.bg-amber-50]="task.status === 'en_cours'"
                                [class.text-amber-800]="task.status === 'en_cours'"
                                [class.bg-slate-100]="task.status === 'en_attente'"
                                [class.text-slate-800]="task.status === 'en_attente'"
                                class="px-2 py-1 rounded font-bold text-[9px] cursor-pointer border border-transparent focus:outline-none">
                                <option value="en_attente">En attente</option>
                                <option value="en_cours">En cours</option>
                                <option value="termine">Terminé</option>
                              </select>
                            </div>
                          }
                        </div>
                      </div>

                      <!-- Col 2: Interactive CAD/CAM Files STL -->
                      <div class="space-y-3">
                        <h5 class="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wide flex items-center gap-1.5">
                          <mat-icon class="text-teal-600 text-sm">cloud_upload</mat-icon>
                          Fichiers Numériques (STL / Scans)
                        </h5>

                        @if (c.files.length === 0) {
                          <div class="p-4 bg-white dark:bg-slate-900 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center py-6">
                            <p class="text-[10px] text-slate-400 font-bold">Aucun scan intra-oral STL attaché</p>
                          </div>
                        } @else {
                          <div class="space-y-2 max-h-[160px] overflow-y-auto">
                            @for (file of c.files; track file.id) {
                              <div class="p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800/80 flex items-center justify-between shadow-3xs text-[10px] font-bold">
                                <div class="flex items-center gap-2 overflow-hidden">
                                  <mat-icon class="text-teal-600 text-sm shrink-0">insert_drive_file</mat-icon>
                                  <div class="truncate">
                                    <p class="truncate text-slate-700 dark:text-slate-300">{{ file.name }}</p>
                                    <p class="text-[8px] text-slate-400 font-mono uppercase">{{ file.type }} • {{ (file.size / 1024).toFixed(1) }} KB</p>
                                  </div>
                                </div>
                                <span class="text-[8px] bg-slate-100 px-1 py-0.2 rounded font-mono shrink-0">{{ file.uploadDate.substring(0, 10) }}</span>
                              </div>
                            }
                          </div>
                        }

                        <!-- Simulate File Attachment Button -->
                        <div class="flex items-center gap-2">
                          <input
                            type="text"
                            [(ngModel)]="simulatedFileName"
                            placeholder="Nom du fichier (ex: scan_pat.stl)..."
                            class="flex-1 bg-white dark:bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-[10px] font-semibold" />

                          <button
                            type="button"
                            (click)="attachSimulatedFile(c)"
                            class="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-[10px] rounded-lg transition-all cursor-pointer shadow-xs">
                            Simuler Scan 3D
                          </button>
                        </div>
                      </div>

                      <!-- Col 3: Actions & Revisions Remakes -->
                      <div class="space-y-3">
                        <h5 class="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wide flex items-center gap-1.5">
                          <mat-icon class="text-teal-600 text-sm">history</mat-icon>
                          Modifications & Retouches Labo
                        </h5>

                        @if (c.revisions.length === 0) {
                          <div class="p-4 bg-white dark:bg-slate-900 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center py-6">
                            <p class="text-[10px] text-slate-400 font-bold">Aucune retouche signalée</p>
                          </div>
                        } @else {
                          <div class="space-y-2 max-h-[120px] overflow-y-auto">
                            @for (rev of c.revisions; track rev.id) {
                              <div class="p-2 bg-white dark:bg-slate-900 rounded-xl border border-red-100 dark:border-red-950/40 text-[10px] font-bold">
                                <div class="flex items-center justify-between text-[8px] text-red-500 uppercase">
                                  <span>Retouche du {{ rev.date }}</span>
                                  <span>Signalé par {{ rev.reportedBy }}</span>
                                </div>
                                <p class="text-slate-700 dark:text-slate-300 mt-1 leading-normal">
                                  {{ rev.reason }}
                                </p>
                              </div>
                            }
                          </div>
                        }

                        <!-- Redo case trigger form -->
                        <div class="space-y-2">
                          <div class="flex gap-2">
                            <select
                              [(ngModel)]="selectedRevisionReason"
                              class="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-1.5 text-[10px] font-bold">
                              <option value="défaut d'occlusion">Défaut d'occlusion</option>
                              <option value="inadaptation marginale">Inadaptation marginale</option>
                              <option value="teinte incorrecte">Teinte / couleur incorrecte</option>
                              <option value="fracture ou éclat">Fracture ou éclat lors de l'essayage</option>
                              <option value="erreur d'odontogramme">Erreur d'élément prothétique</option>
                            </select>

                            <button
                              type="button"
                              (click)="reportRevision(c)"
                              class="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold text-[10px] rounded-lg transition-all cursor-pointer shadow-xs whitespace-nowrap">
                              Reporter Retouche
                            </button>
                          </div>
                        </div>
                      </div>

                    </div>

                    <!-- Flow Bottom Transition Panel -->
                    <div class="border-t border-slate-100 dark:border-slate-800/60 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div class="flex items-center gap-2 text-[10px] font-bold text-slate-500">
                        <span>Équipement affecté :</span>
                        <select
                          [ngModel]="c.machineId || ''"
                          (ngModelChange)="assignMachineToCase(c, $event)"
                          class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded px-2 py-1 text-[10px] font-semibold cursor-pointer">
                          <option value="">Aucune machine affectée</option>
                          @for (m of service.labMachines(); track m.id) {
                            <option [value]="m.id">{{ m.name }} ({{ getMachineTypeLabel(m.type) }})</option>
                          }
                        </select>
                      </div>

                      <div class="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          (click)="updateCaseStatusDirectly(c, 'conception_cad')"
                          [class.opacity-50]="c.status === 'conception_cad'"
                          class="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[10px] rounded-lg border border-indigo-200 transition-all cursor-pointer">
                          CAD Conception
                        </button>
                        <button
                          type="button"
                          (click)="updateCaseStatusDirectly(c, 'usinage')"
                          [class.opacity-50]="c.status === 'usinage'"
                          class="px-2.5 py-1.5 bg-cyan-50 hover:bg-cyan-100 text-cyan-700 font-bold text-[10px] rounded-lg border border-cyan-200 transition-all cursor-pointer">
                          Fraisage CAD/CAM
                        </button>
                        <button
                          type="button"
                          (click)="updateCaseStatusDirectly(c, 'controle_qualite')"
                          [class.opacity-50]="c.status === 'controle_qualite'"
                          class="px-2.5 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-[10px] rounded-lg border border-purple-200 transition-all cursor-pointer">
                          Contrôle Qualité
                        </button>
                        <button
                          type="button"
                          (click)="updateCaseStatusDirectly(c, 'livre')"
                          class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[10px] rounded-lg shadow-xs transition-all cursor-pointer">
                          Valider & Livrer Case ✔
                        </button>
                      </div>
                    </div>

                  </div>
                }
              }
            </div>
          }
        </div>

      </div>

      <!-- NEW PROSTHETIC ORDER MODAL / FORM -->
      @if (showAddCaseForm()) {
        <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div
            [class.bg-white]="service.themeMode() === 'light-medical'"
            [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
            class="w-full max-w-2xl rounded-2xl shadow-xl overflow-hidden animate-fade-in my-8 border border-slate-200/50 dark:border-slate-800">
            
            <div class="bg-gradient-to-r from-teal-600 to-cyan-600 p-4 flex items-center justify-between text-white">
              <h3 class="text-sm font-black uppercase tracking-wider flex items-center gap-1.5">
                <mat-icon>add_shopping_cart</mat-icon>
                Nouvelle Commande de Prothèse Laboratoire
              </h3>
              <button
                type="button"
                (click)="toggleAddCaseForm(false)"
                class="p-1.5 hover:bg-white/10 rounded-lg text-white transition-all cursor-pointer">
                <mat-icon class="text-sm">close</mat-icon>
              </button>
            </div>

            <form (submit)="submitNewCase($event)" class="p-6 space-y-5 max-h-[500px] overflow-y-auto">
              
              <!-- Patient & WorkType Selection -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="space-y-1.5 text-xs font-bold text-slate-500">
                  <label class="uppercase text-[10px] tracking-wider block">Patient</label>
                  <select
                    [(ngModel)]="newCasePatientId"
                    name="patientId"
                    required
                    [class.bg-white]="service.themeMode() === 'light-medical'"
                    [class.border-slate-200]="service.themeMode() === 'light-medical'"
                    [class.bg-slate-850]="service.themeMode() === 'dark-medical'"
                    [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                    class="w-full border rounded-xl p-2.5 font-bold cursor-pointer focus:outline-none">
                    <option value="" disabled>Sélectionner un patient...</option>
                    @for (p of service.patients(); track p.id) {
                      <option [value]="p.id">{{ p.firstName }} {{ p.lastName }}</option>
                    }
                  </select>
                </div>

                <div class="space-y-1.5 text-xs font-bold text-slate-500">
                  <label class="uppercase text-[10px] tracking-wider block">Type de Travail Prothétique</label>
                  <select
                    [(ngModel)]="newCaseWorkType"
                    name="workType"
                    required
                    [class.bg-white]="service.themeMode() === 'light-medical'"
                    [class.border-slate-200]="service.themeMode() === 'light-medical'"
                    [class.bg-slate-850]="service.themeMode() === 'dark-medical'"
                    [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                    class="w-full border rounded-xl p-2.5 font-bold cursor-pointer focus:outline-none">
                    <option value="couronne_zircone">Couronne Zircone monolithique</option>
                    <option value="couronne_ceramometallique">Couronne Céramo-métallique</option>
                    <option value="stellite">Stellite / Châssis métallique</option>
                    <option value="appareil_resine">Prothèse amovible / Appareil résine</option>
                    <option value="facette">Facette Céramique (E-max)</option>
                    <option value="inlay_onlay">Inlay / Onlay composite ou céramique</option>
                    <option value="gouttiere">Gouttière d'alignement ou de libération</option>
                    <option value="bridge_zircone">Bridge Zircone multicouche</option>
                    <option value="guide_chirurgical">Guide de chirurgie guidée</option>
                    <option value="prothese_sur_implant">Prothèse scellée/vissée sur implant</option>
                  </select>
                </div>
              </div>

              <!-- INTERACTIVE ODONTOGRAM SELECTOR (Choose affected teeth) -->
              <div class="space-y-1.5 text-xs font-bold text-slate-500 border border-slate-100 dark:border-slate-800 p-4 rounded-xl">
                <label class="uppercase text-[10px] tracking-wider block mb-2">Sélection des Dents (Odontogramme Interactif)</label>
                
                <div class="flex flex-col gap-3 items-center overflow-x-auto py-2">
                  <!-- Upper Jaw (Teeth 18 to 11, then 21 to 28) -->
                  <div class="flex gap-1">
                    @for (tooth of upperTeeth; track tooth) {
                      <button
                        type="button"
                        (click)="toggleToothSelection(tooth)"
                        [class.bg-teal-600]="isToothSelected(tooth)"
                        [class.text-white]="isToothSelected(tooth)"
                        [class.bg-slate-50]="!isToothSelected(tooth) && service.themeMode() === 'light-medical'"
                        [class.text-slate-700]="!isToothSelected(tooth) && service.themeMode() === 'light-medical'"
                        [class.bg-slate-850]="!isToothSelected(tooth) && service.themeMode() === 'dark-medical'"
                        [class.text-slate-300]="!isToothSelected(tooth) && service.themeMode() === 'dark-medical'"
                        class="w-7 h-7 rounded border border-slate-200/60 dark:border-slate-850 flex items-center justify-center text-[10px] font-mono font-black transition-all cursor-pointer hover:border-teal-500">
                        {{ tooth }}
                      </button>
                    }
                  </div>

                  <!-- Divider line -->
                  <div class="w-full h-px bg-slate-100 dark:bg-slate-800"></div>

                  <!-- Lower Jaw (Teeth 48 to 41, then 31 to 38) -->
                  <div class="flex gap-1">
                    @for (tooth of lowerTeeth; track tooth) {
                      <button
                        type="button"
                        (click)="toggleToothSelection(tooth)"
                        [class.bg-teal-600]="isToothSelected(tooth)"
                        [class.text-white]="isToothSelected(tooth)"
                        [class.bg-slate-50]="!isToothSelected(tooth) && service.themeMode() === 'light-medical'"
                        [class.text-slate-700]="!isToothSelected(tooth) && service.themeMode() === 'light-medical'"
                        [class.bg-slate-850]="!isToothSelected(tooth) && service.themeMode() === 'dark-medical'"
                        [class.text-slate-300]="!isToothSelected(tooth) && service.themeMode() === 'dark-medical'"
                        class="w-7 h-7 rounded border border-slate-200/60 dark:border-slate-850 flex items-center justify-center text-[10px] font-mono font-black transition-all cursor-pointer hover:border-teal-500">
                        {{ tooth }}
                      </button>
                    }
                  </div>
                </div>

                <p class="text-[9px] text-slate-400 font-medium">Cliquez sur les numéros correspondants aux dents concernées par la prothèse.</p>
              </div>

              <!-- Shade, Priority, Expected Date -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div class="space-y-1.5 text-xs font-bold text-slate-500">
                  <label class="uppercase text-[10px] tracking-wider block">Teinte Prothétique</label>
                  <select
                    [(ngModel)]="newCaseShade"
                    name="shade"
                    [class.bg-white]="service.themeMode() === 'light-medical'"
                    [class.border-slate-200]="service.themeMode() === 'light-medical'"
                    [class.bg-slate-850]="service.themeMode() === 'dark-medical'"
                    [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                    class="w-full border rounded-xl p-2.5 font-bold cursor-pointer focus:outline-none">
                    <option value="A1">A1 (Trés clair)</option>
                    <option value="A2">A2 (Teinte standard claire)</option>
                    <option value="A3">A3 (Teinte moyenne adulte)</option>
                    <option value="A3.5">A3.5 (Saturé)</option>
                    <option value="B1">B1 (Très blanc / blanchi)</option>
                    <option value="B2">B2</option>
                    <option value="C2">C2</option>
                    <option value="Bleach">Bleach (Blanc hollywoodien)</option>
                  </select>
                </div>

                <div class="space-y-1.5 text-xs font-bold text-slate-500">
                  <label class="uppercase text-[10px] tracking-wider block">Priorité de Fabrication</label>
                  <select
                    [(ngModel)]="newCasePriority"
                    name="priority"
                    [class.bg-white]="service.themeMode() === 'light-medical'"
                    [class.border-slate-200]="service.themeMode() === 'light-medical'"
                    [class.bg-slate-850]="service.themeMode() === 'dark-medical'"
                    [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                    class="w-full border rounded-xl p-2.5 font-bold cursor-pointer focus:outline-none">
                    <option value="normale">Normale</option>
                    <option value="haute">Haute (Cas urgent)</option>
                    <option value="basse">Basse</option>
                  </select>
                </div>

                <div class="space-y-1.5 text-xs font-bold text-slate-500">
                  <label class="uppercase text-[10px] tracking-wider block">Date de livraison attendue</label>
                  <input
                    type="date"
                    [(ngModel)]="newCaseExpectedDate"
                    name="expectedDate"
                    required
                    [class.bg-white]="service.themeMode() === 'light-medical'"
                    [class.border-slate-200]="service.themeMode() === 'light-medical'"
                    [class.bg-slate-850]="service.themeMode() === 'dark-medical'"
                    [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                    class="w-full border rounded-xl p-2 font-bold focus:outline-none" />
                </div>
              </div>

              <!-- Financial pricing section -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-800 pt-4">
                <div class="space-y-1.5 text-xs font-bold text-slate-500">
                  <label class="uppercase text-[10px] tracking-wider block">Coût Laboratoire / Prothésiste (DH)</label>
                  <input
                    type="number"
                    [(ngModel)]="newCaseCost"
                    name="cost"
                    required
                    placeholder="Prix facturé par le labo (ex: 400)..."
                    [class.bg-white]="service.themeMode() === 'light-medical'"
                    [class.border-slate-200]="service.themeMode() === 'light-medical'"
                    [class.bg-slate-850]="service.themeMode() === 'dark-medical'"
                    [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                    class="w-full border rounded-xl p-2 font-bold focus:outline-none" />
                </div>

                <div class="space-y-1.5 text-xs font-bold text-slate-500">
                  <label class="uppercase text-[10px] tracking-wider block">Montant Facturé au Patient (DH)</label>
                  <input
                    type="number"
                    [(ngModel)]="newCasePatientCharge"
                    name="patientCharge"
                    required
                    placeholder="Prix facturé au patient (ex: 2500)..."
                    [class.bg-white]="service.themeMode() === 'light-medical'"
                    [class.border-slate-200]="service.themeMode() === 'light-medical'"
                    [class.bg-slate-850]="service.themeMode() === 'dark-medical'"
                    [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                    class="w-full border rounded-xl p-2 font-bold focus:outline-none" />
                </div>
              </div>

              <!-- Outsourcing partner detail -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-800 pt-4">
                <div class="space-y-2 flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="outsourced"
                    [(ngModel)]="newCaseOutsourced"
                    name="outsourced"
                    class="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500" />
                  <label for="outsourced" class="text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                    Confier à un laboratoire de sous-traitance externe
                  </label>
                </div>

                @if (newCaseOutsourced) {
                  <div class="space-y-1.5 text-xs font-bold text-slate-500 animate-fade-in">
                    <label class="uppercase text-[10px] tracking-wider block">Nom du Laboratoire Externe</label>
                    <input
                      type="text"
                      [(ngModel)]="newCaseLabName"
                      name="labName"
                      placeholder="Nom du labo externe (ex: Laboratoire Maroc Prothèse)..."
                      [class.bg-white]="service.themeMode() === 'light-medical'"
                      [class.border-slate-200]="service.themeMode() === 'light-medical'"
                      [class.bg-slate-850]="service.themeMode() === 'dark-medical'"
                      [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                      class="w-full border rounded-xl p-2 font-bold focus:outline-none" />
                  </div>
                }
              </div>

              <!-- Notes -->
              <div class="space-y-1.5 text-xs font-bold text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-4">
                <label class="uppercase text-[10px] tracking-wider block">Notes & Recommandations Cliniques</label>
                <textarea
                  [(ngModel)]="newCaseNotes"
                  name="notes"
                  rows="3"
                  placeholder="Détails du travail, texture céramique, profil d'émergence implantaire..."
                  [class.bg-white]="service.themeMode() === 'light-medical'"
                  [class.border-slate-200]="service.themeMode() === 'light-medical'"
                  [class.bg-slate-850]="service.themeMode() === 'dark-medical'"
                  [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                  class="w-full border rounded-xl p-2.5 font-bold focus:outline-none text-xs"></textarea>
              </div>

              <!-- Action button row -->
              <div class="flex items-center justify-end gap-2.5 border-t border-slate-100 dark:border-slate-800 pt-5">
                <button
                  type="button"
                  (click)="toggleAddCaseForm(false)"
                  class="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-all cursor-pointer">
                  Annuler
                </button>

                <button
                  type="submit"
                  class="px-5 py-2.5 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer">
                  Confirmer et Envoyer la Commande ✔
                </button>
              </div>

            </form>
          </div>
        </div>
      }

      <!-- EQUIPMENT REGISTER MODAL -->
      @if (showAddMachineModal()) {
        <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div
            [class.bg-white]="service.themeMode() === 'light-medical'"
            [class.bg-slate-900]="service.themeMode() === 'dark-medical'"
            class="w-full max-w-md rounded-2xl shadow-xl overflow-hidden animate-fade-in border border-slate-200/50 dark:border-slate-800">
            
            <div class="bg-slate-850 p-4 flex items-center justify-between text-white">
              <h3 class="text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                <mat-icon class="text-teal-500">precision_manufacturing</mat-icon>
                Ajouter un Équipement CAD/CAM Labo
              </h3>
              <button
                type="button"
                (click)="toggleMachineModal(false)"
                class="p-1.5 hover:bg-white/10 rounded-lg text-white transition-all cursor-pointer">
                <mat-icon class="text-sm">close</mat-icon>
              </button>
            </div>

            <form (submit)="submitNewMachine($event)" class="p-6 space-y-4">
              <div class="space-y-1.5 text-xs font-bold text-slate-500">
                <label class="uppercase text-[10px] tracking-wider block">Nom du Modèle</label>
                <input
                  type="text"
                  [(ngModel)]="newMachName"
                  name="machName"
                  required
                  placeholder="Modèle (ex: Roland DWX-52D)..."
                  [class.bg-white]="service.themeMode() === 'light-medical'"
                  [class.border-slate-200]="service.themeMode() === 'light-medical'"
                  [class.bg-slate-850]="service.themeMode() === 'dark-medical'"
                  [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                  class="w-full border rounded-xl p-2.5 font-bold focus:outline-none" />
              </div>

              <div class="space-y-1.5 text-xs font-bold text-slate-500">
                <label class="uppercase text-[10px] tracking-wider block">Marque / Fabricant</label>
                <input
                  type="text"
                  [(ngModel)]="newMachBrand"
                  name="machBrand"
                  required
                  placeholder="Constructeur (ex: 3Shape, Formlabs, Roland)..."
                  [class.bg-white]="service.themeMode() === 'light-medical'"
                  [class.border-slate-200]="service.themeMode() === 'light-medical'"
                  [class.bg-slate-850]="service.themeMode() === 'dark-medical'"
                  [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                  class="w-full border rounded-xl p-2.5 font-bold focus:outline-none" />
              </div>

              <div class="space-y-1.5 text-xs font-bold text-slate-500">
                <label class="uppercase text-[10px] tracking-wider block">Type d'Équipement</label>
                <select
                  [(ngModel)]="newMachType"
                  name="machType"
                  required
                  [class.bg-white]="service.themeMode() === 'light-medical'"
                  [class.border-slate-200]="service.themeMode() === 'light-medical'"
                  [class.bg-slate-850]="service.themeMode() === 'dark-medical'"
                  [class.border-slate-800]="service.themeMode() === 'dark-medical'"
                  class="w-full border rounded-xl p-2.5 font-bold cursor-pointer focus:outline-none">
                  <option value="fraiseuse">Fraiseuse CNC 5 axes</option>
                  <option value="imprimante_3d">Imprimante 3D Stéréolithographie (SLA/DLP)</option>
                  <option value="four_frittage">Four de Frittage haute température</option>
                  <option value="scanner_table">Scanner de modèle 3D de table</option>
                </select>
              </div>

              <div class="flex items-center justify-end gap-2 pt-4">
                <button
                  type="button"
                  (click)="toggleMachineModal(false)"
                  class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-all cursor-pointer">
                  Annuler
                </button>

                <button
                  type="submit"
                  class="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-all cursor-pointer">
                  Ajouter Équipement ✔
                </button>
              </div>
            </form>
          </div>
        </div>
      }

    </div>
  `,
  styles: []
})
export class DigitalLabComponent {
  service = inject(DentalDataService);

  // Search and Filter states
  searchQuery = '';
  selectedStatusFilter = signal<string>('all');
  priorityFilter = 'all';

  // Sub-forms and interactive modals
  showAddCaseForm = signal<boolean>(false);
  showAddMachineModal = signal<boolean>(false);
  selectedCaseId = signal<string | null>(null);

  // State fields for Simulated Files & Revisions remakes
  simulatedFileName = '';
  selectedRevisionReason = "défaut d'occlusion";

  // New Case form model properties
  newCasePatientId = '';
  newCaseWorkType: LabCase['workType'] = 'couronne_zircone';
  newCaseShade = 'A2';
  newCasePriority: LabCase['priority'] = 'normale';
  newCaseExpectedDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  newCaseCost = 450;
  newCasePatientCharge = 2200;
  newCaseOutsourced = false;
  newCaseLabName = '';
  newCaseNotes = '';
  newCaseTeethSelected = signal<number[]>([]);

  // New Machine form properties
  newMachName = '';
  newMachBrand = '';
  newMachType: LabMachine['type'] = 'fraiseuse';

  // FDI Odontogram Tooth mapping (Standard Universal ISO)
  upperTeeth = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
  lowerTeeth = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

  statusTabs = [
    { id: 'all', label: 'Toutes les prothèses' },
    { id: 'conception_cad', label: 'CAD Conception' },
    { id: 'fabrication', label: 'Usinage & Impression' },
    { id: 'controle_qualite', label: 'Contrôle Clinique' },
    { id: 'livre', label: 'Prêtes / Livrées' }
  ];

  // COMPUTED SIGNALS FOR GENERAL LAB OVERVIEW
  activeCases = computed(() => {
    return this.service.labCases().filter(c => c.status !== 'livre');
  });

  cadPhaseCases = computed(() => {
    return this.service.labCases().filter(c => c.status === 'conception_cad');
  });

  productionCases = computed(() => {
    return this.service.labCases().filter(c => c.status === 'usinage' || c.status === 'impression_3d' || c.status === 'frittage');
  });

  qaCases = computed(() => {
    return this.service.labCases().filter(c => c.status === 'controle_qualite');
  });

  urgentCases = computed(() => {
    return this.service.labCases().filter(c => c.priority === 'haute' && c.status !== 'livre');
  });

  // MAIN FILTERED CASE LIST COMPILING ALL SEARCH AND TABS
  filteredCases = computed(() => {
    let list = this.service.labCases();

    // 1. Search Query
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(c => 
        c.patientName.toLowerCase().includes(q) || 
        c.orderNumber.toLowerCase().includes(q) ||
        c.dentistName.toLowerCase().includes(q) ||
        c.workType.toLowerCase().includes(q)
      );
    }

    // 2. Priority Filter
    if (this.priorityFilter !== 'all') {
      list = list.filter(c => c.priority === this.priorityFilter);
    }

    // 3. Workflow Stage Filter Tabs
    const filterId = this.selectedStatusFilter();
    if (filterId === 'conception_cad') {
      list = list.filter(c => c.status === 'conception_cad');
    } else if (filterId === 'fabrication') {
      list = list.filter(c => c.status === 'usinage' || c.status === 'impression_3d' || c.status === 'frittage' || c.status === 'finition_glazure');
    } else if (filterId === 'controle_qualite') {
      list = list.filter(c => c.status === 'controle_qualite');
    } else if (filterId === 'livre') {
      list = list.filter(c => c.status === 'livre');
    }

    return list;
  });

  getCaseCountByStatus(tabId: string): number {
    const list = this.service.labCases();
    if (tabId === 'conception_cad') {
      return list.filter(c => c.status === 'conception_cad').length;
    } else if (tabId === 'fabrication') {
      return list.filter(c => c.status === 'usinage' || c.status === 'impression_3d' || c.status === 'frittage' || c.status === 'finition_glazure').length;
    } else if (tabId === 'controle_qualite') {
      return list.filter(c => c.status === 'controle_qualite').length;
    } else if (tabId === 'livre') {
      return list.filter(c => c.status === 'livre').length;
    }
    return list.length;
  }

  // ODONTOGRAM INTERACTIVITY HELPERS
  isToothSelected(tooth: number): boolean {
    return this.newCaseTeethSelected().includes(tooth);
  }

  toggleToothSelection(tooth: number) {
    this.newCaseTeethSelected.update(list => {
      if (list.includes(tooth)) {
        return list.filter(t => t !== tooth);
      } else {
        return [...list, tooth];
      }
    });
  }

  // LABEL FORMATTERS
  getMachineTypeLabel(type: string): string {
    switch (type) {
      case 'fraiseuse': return 'Fraiseuse CNC';
      case 'imprimante_3d': return 'Imprimante 3D';
      case 'four_frittage': return 'Four Frittage';
      case 'scanner_table': return 'Scanner 3D';
      default: return 'Machine';
    }
  }

  getMachineStatusLabel(status: string): string {
    switch (status) {
      case 'disponible': return 'Prêt';
      case 'en_production': return 'Production';
      case 'maintenance': return 'Maintenance';
      case 'panne': return 'Panne / Arrêt';
      default: return 'Inconnu';
    }
  }

  getWorkTypeLabel(type: string): string {
    switch (type) {
      case 'couronne_zircone': return 'Couronne Zircone';
      case 'couronne_ceramometallique': return 'Céramo-Métallique';
      case 'stellite': return 'Stellite';
      case 'appareil_resine': return 'Prothèse Résine';
      case 'facette': return 'Facette E-Max';
      case 'inlay_onlay': return 'Inlay / Onlay';
      case 'gouttiere': return 'Gouttière';
      case 'bridge_zircone': return 'Bridge Zircone';
      case 'guide_chirurgical': return 'Guide Chirurgical';
      case 'prothese_sur_implant': return 'Sur Implant';
      default: return type.replace(/_/g, ' ');
    }
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'brouillon': return 'Brouillon';
      case 'conception_cad': return 'CAO Conception';
      case 'impression_3d': return 'Impression 3D';
      case 'usinage': return 'Usinage CNC';
      case 'frittage': return 'Frittage / Sintering';
      case 'finition_glazure': return 'Glaçage / Finition';
      case 'controle_qualite': return 'Qualité Clinique';
      case 'livre': return 'Livré au Cabinet';
      case 'rejete': return 'Rejeté';
      case 'a_retoucher': return 'À Retoucher';
      default: return status.replace(/_/g, ' ');
    }
  }

  // OPERATIONS METHODS CONNECTING TO SERVICE
  selectCase(c: LabCase) {
    if (this.selectedCaseId() === c.id) {
      this.selectedCaseId.set(null);
    } else {
      this.selectedCaseId.set(c.id);
    }
    // Clear simulation states
    this.simulatedFileName = '';
  }

  openAddCaseForm() {
    this.newCasePatientId = '';
    this.newCaseTeethSelected.set([]);
    this.newCaseNotes = '';
    this.newCaseLabName = '';
    this.newCaseOutsourced = false;
    this.toggleAddCaseForm(true);
  }

  toggleAddCaseForm(show: boolean) {
    this.showAddCaseForm.set(show);
  }

  toggleMachineModal(show: boolean) {
    this.showAddMachineModal.set(show);
  }

  async submitNewCase(event: Event) {
    event.preventDefault();
    if (!this.newCasePatientId) {
      alert('Veuillez sélectionner un patient.');
      return;
    }

    const patient = this.service.patients().find(p => p.id === this.newCasePatientId);
    if (!patient) return;

    const materials: string[] = [];
    if (this.newCaseWorkType.includes('zircone')) {
      materials.push('Zircone');
    } else if (this.newCaseWorkType.includes('ceramometallique')) {
      materials.push('Métal-Chrome-Cobalt', 'Céramique');
    } else if (this.newCaseWorkType.includes('appareil') || this.newCaseWorkType.includes('gouttiere')) {
      materials.push('Résine');
    } else if (this.newCaseWorkType.includes('facette')) {
      materials.push('Vitrocéramique E-max');
    }

    const created = await this.service.addLabCase({
      patientId: this.newCasePatientId,
      patientName: `${patient.firstName} ${patient.lastName}`,
      workType: this.newCaseWorkType,
      toothNumbers: this.newCaseTeethSelected(),
      shade: this.newCaseShade,
      priority: this.newCasePriority,
      expectedDate: this.newCaseExpectedDate,
      cost: this.newCaseCost,
      patientCharge: this.newCasePatientCharge,
      outsourced: this.newCaseOutsourced,
      labName: this.newCaseOutsourced ? this.newCaseLabName : 'Laboratoire Numérique Interne',
      notes: this.newCaseNotes,
      materials,
      status: 'conception_cad' // Send directly to design
    });

    if (created) {
      this.toggleAddCaseForm(false);
    }
  }

  async submitNewMachine(event: Event) {
    event.preventDefault();
    if (!this.newMachName || !this.newMachBrand) return;

    const id = `mach-${Date.now()}`;
    const success = await this.service.saveLabMachine({
      id,
      name: this.newMachName,
      brand: this.newMachBrand,
      type: this.newMachType,
      status: 'disponible',
      totalCycles: 0
    });

    if (success) {
      this.newMachName = '';
      this.newMachBrand = '';
      this.toggleMachineModal(false);
    }
  }

  async incrementMachine(mach: LabMachine) {
    await this.service.incrementMachineCycle(mach.id);
  }

  async updateCaseStatusDirectly(c: LabCase, status: LabCase['status']) {
    await this.service.transitionLabCaseStatus(c.id, status);
  }

  async assignMachineToCase(c: LabCase, machId: string) {
    await this.service.updateLabCase(c.id, { machineId: machId || undefined });
    if (machId) {
      const mach = this.service.labMachines().find(m => m.id === machId);
      if (mach) {
        await this.service.saveLabMachine({ ...mach, status: 'en_production' });
      }
    }
  }

  async updateTaskStatus(c: LabCase, taskId: string, newStatus: 'en_attente' | 'en_cours' | 'termine') {
    const updatedTasks = c.tasks.map(t => {
      if (t.id === taskId) {
        return {
          ...t,
          status: newStatus,
          endDate: newStatus === 'termine' ? new Date().toISOString() : undefined
        };
      }
      return t;
    });

    // Automatically transition general case status based on tasks progression
    let nextStatus = c.status;
    const pendingTasks = updatedTasks.filter(t => t.status !== 'termine');

    if (pendingTasks.length === 1 && pendingTasks[0].id.includes('qa')) {
      // If only QA is pending, move case to control qualité
      nextStatus = 'controle_qualite';
    } else if (pendingTasks.length === 0) {
      nextStatus = 'livre';
    } else {
      // Find the active task
      const activeTask = updatedTasks.find(t => t.status === 'en_cours');
      if (activeTask) {
        if (activeTask.name.toLowerCase().includes('cad') || activeTask.name.toLowerCase().includes('conception')) {
          nextStatus = 'conception_cad';
        } else if (activeTask.name.toLowerCase().includes('usinage') || activeTask.name.toLowerCase().includes('milling')) {
          nextStatus = 'usinage';
        } else if (activeTask.name.toLowerCase().includes('impression')) {
          nextStatus = 'impression_3d';
        } else if (activeTask.name.toLowerCase().includes('frittage')) {
          nextStatus = 'frittage';
        }
      }
    }

    await this.service.updateLabCase(c.id, { tasks: updatedTasks, status: nextStatus });
  }

  async attachSimulatedFile(c: LabCase) {
    if (!this.simulatedFileName.trim()) {
      alert('Veuillez spécifier un nom de fichier.');
      return;
    }

    const isStl = this.simulatedFileName.toLowerCase().endsWith('.stl');
    const success = await this.service.addLabCaseFile(c.id, {
      name: this.simulatedFileName,
      url: 'https://storage.googleapis.com/roa-dental-scans/' + encodeURIComponent(this.simulatedFileName),
      size: Math.floor(Math.random() * 12000) + 1400,
      type: isStl ? 'stl' : 'scan_intraoral',
      version: 'V1'
    });

    if (success) {
      this.simulatedFileName = '';
    }
  }

  async reportRevision(c: LabCase) {
    await this.service.addLabCaseRevision(c.id, {
      reason: `Demande de retouche prothésiste : ${this.selectedRevisionReason}`,
      status: 'approuve'
    });
  }
}
