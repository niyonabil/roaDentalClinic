import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../services/dental-data.service';
import { TenantDatabaseService } from '../services/tenant-database.service';

@Component({
  selector: 'app-login-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div class="bg-white border border-slate-200 text-slate-800 rounded-3xl max-w-lg w-full p-8 sm:p-10 shadow-2xl relative overflow-hidden">
        
        <!-- Top Visual Accent -->
        <div class="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-600"></div>

        <!-- Header Medical Brand Identity -->
        <div class="text-center mb-8">
          <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-xl shadow-blue-600/25 mb-4 ring-4 ring-blue-50">
            <mat-icon class="text-3xl">local_hospital</mat-icon>
          </div>
          <div class="flex items-center justify-center gap-2 mb-1">
            <span class="px-2 py-0.5 rounded text-[10px] font-extrabold tracking-wider bg-blue-100 text-blue-800 uppercase">
              SaaS Multi-Tenant
            </span>
            <span class="px-2 py-0.5 rounded text-[10px] font-extrabold tracking-wider bg-emerald-100 text-emerald-800 uppercase flex items-center gap-1">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
              En Ligne
            </span>
          </div>
          <h2 class="text-2xl font-black text-slate-900 tracking-tight">ROA DENTAL MANAGEMENT</h2>
          <p class="text-xs text-slate-500 font-medium mt-1">
            Système d'Information & Gestion Médicale Chirurgicale
          </p>
        </div>

        <!-- Tenant / Cabinet Selector Bar -->
        <div class="mb-6 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
          <div class="flex items-center justify-between mb-2">
            <span class="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <mat-icon class="text-sm text-blue-600">domain</mat-icon>
              Cabinet Actif :
            </span>
            <span class="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              {{ tenantService.activeTenant().tenantCode }}
            </span>
          </div>
          
          <div class="relative">
            <select
              [ngModel]="tenantService.activeTenantId()"
              (ngModelChange)="onTenantChange($event)"
              class="w-full pl-3 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer shadow-sm">
              @for (tenant of tenantService.tenants(); track tenant.id) {
                <option [value]="tenant.id">
                  {{ tenant.cabinetName }} ({{ tenant.city }}) — {{ tenant.dentistInCharge }}
                </option>
              }
            </select>
            <mat-icon class="absolute right-2.5 top-2 text-slate-400 text-base pointer-events-none">unfold_more</mat-icon>
          </div>
          <p class="text-[10px] text-slate-400 mt-1.5 flex items-center gap-1">
            <mat-icon class="text-xs text-slate-400">dns</mat-icon>
            Base dynamique : <strong class="text-slate-600">{{ tenantService.activeTenant().dbName }}</strong>
          </p>
        </div>

        <!-- Professional Credentials Form -->
        <form (ngSubmit)="onSubmit()" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5">
              Identifiant de Connexion (Nom d'utilisateur ou E-mail)
            </label>
            <div class="relative">
              <mat-icon class="absolute left-3.5 top-2.5 text-slate-400 text-base">account_circle</mat-icon>
              <input
                type="text"
                [(ngModel)]="identifier"
                name="identifier"
                required
                autocomplete="username"
                placeholder="ex: adminsystem ou admin@roadental.ma"
                class="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition-all shadow-inner" />
            </div>
            <p class="text-[10px] text-slate-400 mt-1">
              Connectez-vous avec votre nom d'utilisateur (ex: <strong>adminsystem</strong>) ou votre e-mail professionnel.
            </p>
          </div>

          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="block text-xs font-bold text-slate-700">Mot de passe</label>
            </div>
            <div class="relative">
              <mat-icon class="absolute left-3.5 top-2.5 text-slate-400 text-base">lock</mat-icon>
              <input
                [type]="showPassword() ? 'text' : 'password'"
                [(ngModel)]="password"
                name="password"
                required
                autocomplete="current-password"
                placeholder="••••••••••••"
                class="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition-all shadow-inner" />
              <button
                type="button"
                (click)="showPassword.set(!showPassword())"
                class="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer">
                <mat-icon class="text-base">{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
            </div>
          </div>

          @if (errorMessage()) {
            <div class="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2.5 animate-shake">
              <mat-icon class="text-base text-red-600 shrink-0">error_outline</mat-icon>
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <button
            type="submit"
            [disabled]="isSubmitting()"
            class="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50">
            @if (isSubmitting()) {
              <mat-icon class="animate-spin text-base">sync</mat-icon>
              Vérification des Accès...
            } @else {
              <mat-icon class="text-base">verified_user</mat-icon>
              Authentification Sécurisée
            }
          </button>
        </form>

        <!-- Security & Legal Notice Footer -->
        <div class="mt-8 pt-5 border-t border-slate-100 flex flex-col items-center text-center space-y-2">
          <div class="flex items-center gap-2 text-[10px] font-semibold text-slate-500">
            <span class="flex items-center gap-1">
              <mat-icon class="text-xs text-emerald-600">lock</mat-icon> Chiffrement AES-256
            </span>
            <span>•</span>
            <span class="flex items-center gap-1">
              <mat-icon class="text-xs text-blue-600">security</mat-icon> Conforme CNOPS / CNSS
            </span>
            <span>•</span>
            <span>RBAC Médical</span>
          </div>
          <p class="text-[10px] text-slate-400 leading-relaxed">
            Accès strictement réservé aux praticiens et personnels habilités du cabinet dentaire.
          </p>
        </div>
      </div>
    </div>
  `
})
export class LoginModalComponent {
  service = inject(DentalDataService);
  tenantService = inject(TenantDatabaseService);

  identifier = 'adminsystem';
  password = 'adminsystem';
  showPassword = signal<boolean>(false);
  isSubmitting = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  onTenantChange(tenantId: string) {
    this.tenantService.switchTenant(tenantId);
    this.errorMessage.set(null);
  }

  onSubmit() {
    this.errorMessage.set(null);
    this.isSubmitting.set(true);

    setTimeout(() => {
      const success = this.service.login(this.identifier, this.password);
      this.isSubmitting.set(false);

      if (!success) {
        this.errorMessage.set(
          'Identifiant ou mot de passe incorrect. Utilisez adminsystem ou votre email/mot de passe enregistré.'
        );
      }
    }, 200);
  }
}
