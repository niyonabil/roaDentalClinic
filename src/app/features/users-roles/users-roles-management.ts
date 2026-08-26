import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from '../../core/services/dental-data.service';
import { UserAccount, CustomRole, PermissionKey } from '../../core/models/dental.types';

@Component({
  selector: 'app-users-roles-management',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="space-y-6">
      
      <!-- Top Action Bar -->
      <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div class="flex items-center gap-2 mb-1">
            <span class="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-100 text-blue-800 uppercase tracking-wider">
              RBAC & Droits d'Accès
            </span>
            <span class="px-2 py-0.5 rounded text-[10px] font-extrabold bg-slate-100 text-slate-700 uppercase tracking-wider">
              Compte Actif : {{ service.currentUserAccount()?.username || 'adminsystem' }}
            </span>
          </div>
          <h2 class="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <mat-icon class="text-blue-600">manage_accounts</mat-icon>
            Administration des Utilisateurs & Attribution des Rôles
          </h2>
          <p class="text-xs text-slate-500 font-medium mt-0.5">
            L'administrateur système <strong>adminsystem</strong> crée et gère les comptes praticiens, secrétaires, assistants et leurs permissions d'accès.
          </p>
        </div>

        <div class="flex items-center gap-3">
          <button
            type="button"
            (click)="openNewRoleModal()"
            class="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-2 transition-all cursor-pointer">
            <mat-icon class="text-base text-blue-600">add_moderator</mat-icon>
            Nouveau Rôle Personnalisé
          </button>

          <button
            type="button"
            (click)="openNewUserModal()"
            class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-600/30 flex items-center gap-2 transition-all cursor-pointer">
            <mat-icon class="text-base">person_add</mat-icon>
            Créer un Utilisateur
          </button>
        </div>
      </div>

      <!-- Tabs Navigation -->
      <div class="flex gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          (click)="activeTab.set('users')"
          [class.bg-blue-600]="activeTab() === 'users'"
          [class.text-white]="activeTab() === 'users'"
          [class.bg-slate-100]="activeTab() !== 'users'"
          [class.text-slate-700]="activeTab() !== 'users'"
          class="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer">
          <mat-icon class="text-base">people</mat-icon>
          Comptes Utilisateurs & Fonctions ({{ userAccounts().length }})
        </button>

        <button
          type="button"
          (click)="activeTab.set('roles')"
          [class.bg-blue-600]="activeTab() === 'roles'"
          [class.text-white]="activeTab() === 'roles'"
          [class.bg-slate-100]="activeTab() !== 'roles'"
          [class.text-slate-700]="activeTab() !== 'roles'"
          class="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer">
          <mat-icon class="text-base">admin_panel_settings</mat-icon>
          Rôles & Matrice des Permissions ({{ roles().length }})
        </button>
      </div>

      <!-- TAB 1: USERS LIST -->
      @if (activeTab() === 'users') {
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs text-slate-700">
              <thead class="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200 text-[10px]">
                <tr>
                  <th class="p-4">Utilisateur / Login</th>
                  <th class="p-4">Fonction & Titre</th>
                  <th class="p-4">Rôle Système</th>
                  <th class="p-4">Téléphone / Contact</th>
                  <th class="p-4">Statut Compte</th>
                  <th class="p-4">Permissions Accordées</th>
                  <th class="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 font-medium">
                @for (acc of userAccounts(); track acc.id) {
                  <tr class="hover:bg-slate-50/80 transition-colors">
                    
                    <td class="p-4">
                      <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 font-black flex items-center justify-center text-sm shrink-0">
                          {{ acc.name.charAt(0) }}
                        </div>
                        <div>
                          <p class="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                            {{ acc.name }}
                            @if (acc.username === 'adminsystem' || acc.username === 'ADMIN') {
                              <span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-black border border-amber-300">MASTER ADMIN</span>
                            }
                          </p>
                          <p class="text-[11px] font-mono text-slate-500">
                            Username: <strong class="text-slate-800">{{ acc.username }}</strong> | {{ acc.email }}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td class="p-4">
                      <p class="font-bold text-slate-800">{{ acc.roleTitle }}</p>
                    </td>

                    <td class="p-4">
                      <span class="px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 uppercase">
                        {{ acc.role }}
                      </span>
                    </td>

                    <td class="p-4 font-mono text-slate-600">
                      {{ acc.phone || 'Non renseigné' }}
                    </td>

                    <td class="p-4">
                      @if (acc.active) {
                        <span class="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 w-max">
                          <span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span> Actif
                        </span>
                      } @else {
                        <span class="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-red-50 text-red-700 border border-red-200 w-max">
                          Suspendu
                        </span>
                      }
                    </td>

                    <td class="p-4">
                      <span class="px-2 py-1 bg-slate-100 text-slate-700 font-bold text-[10px] rounded-md">
                        {{ acc.permissions.length }} autorisations
                      </span>
                    </td>

                    <td class="p-4 text-right space-x-1">
                      <button
                        type="button"
                        (click)="openChangePasswordModal(acc.id)"
                        class="p-2 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
                        title="Changer le mot de passe">
                        <mat-icon class="text-base">key</mat-icon>
                      </button>

                      <button
                        type="button"
                        (click)="editUserAccount(acc)"
                        class="p-2 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
                        title="Modifier compte et permissions">
                        <mat-icon class="text-base">edit</mat-icon>
                      </button>

                      @if (acc.username !== 'adminsystem' && acc.username !== 'ADMIN') {
                        <button
                          type="button"
                          (click)="deleteUserAccount(acc)"
                          class="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer"
                          title="Supprimer ce compte">
                          <mat-icon class="text-base">delete</mat-icon>
                        </button>
                      }
                    </td>

                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB 2: ROLES & PERMISSIONS MATRIX -->
      @if (activeTab() === 'roles') {
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          @for (role of roles(); track role.id) {
            <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              
              <div class="flex items-start justify-between">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="px-2.5 py-1 rounded-md text-[10px] font-black uppercase bg-blue-600 text-white font-mono">
                      {{ role.code }}
                    </span>
                    <h3 class="text-base font-extrabold text-slate-900">{{ role.name }}</h3>
                  </div>
                  <p class="text-xs text-slate-500 mt-1">{{ role.description }}</p>
                </div>

                @if (!role.isSystem) {
                  <button
                    type="button"
                    (click)="editRole(role)"
                    class="p-2 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
                    title="Modifier ce rôle">
                    <mat-icon class="text-base">settings</mat-icon>
                  </button>
                }
              </div>

              <!-- Granted Permissions List -->
              <div class="pt-3 border-t border-slate-100">
                <p class="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Permissions Accordées ({{ role.permissions.length }}) :
                </p>
                <div class="flex flex-wrap gap-1.5">
                  @for (perm of allPermissionKeys; track perm.key) {
                    @if (role.permissions.includes(perm.key)) {
                      <span class="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold rounded flex items-center gap-1">
                        <mat-icon class="text-xs text-emerald-600">check</mat-icon>
                        {{ perm.label }}
                      </span>
                    }
                  }
                </div>
              </div>

            </div>
          }
        </div>
      }

      <!-- USER CREATION / EDIT MODAL -->
      @if (showUserModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
          <div class="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-5">
            
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 class="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <mat-icon class="text-blue-600">{{ editingUserId() ? 'manage_accounts' : 'person_add' }}</mat-icon>
                {{ editingUserId() ? 'Modifier l\\'Utilisateur' : 'Créer un Nouvel Utilisateur' }}
              </h3>
              <button type="button" (click)="showUserModal.set(false)" class="text-slate-400 hover:text-slate-600 cursor-pointer">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <form (ngSubmit)="saveUserForm()" class="space-y-4 text-xs">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Nom Complet du Collaborateur *</label>
                  <input
                    type="text"
                    [(ngModel)]="userForm.name"
                    name="name"
                    required
                    placeholder="ex: Dr. Amine Berrada ou Khadija Bennani"
                    (input)="onNameChange()"
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-semibold text-slate-900 focus:outline-none focus:border-blue-600" />
                </div>

                <div>
                  <label class="block font-bold text-slate-700 mb-1">Nom d'Utilisateur (Login) *</label>
                  <input
                    type="text"
                    [(ngModel)]="userForm.username"
                    name="username"
                    required
                    [disabled]="editingUserId() === 'usr-acc-adminsystem'"
                    placeholder="ex: dr.berrada ou khadija.sec"
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-slate-900 focus:outline-none focus:border-blue-600 disabled:opacity-50" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Adresse E-mail Professionnelle *</label>
                  <input
                    type="email"
                    [(ngModel)]="userForm.email"
                    name="email"
                    required
                    placeholder="ex: dr.berrada@roadental.ma"
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:outline-none focus:border-blue-600" />
                </div>

                <div>
                  <label class="block font-bold text-slate-700 mb-1">Téléphone Portable</label>
                  <input
                    type="text"
                    [(ngModel)]="userForm.phone"
                    name="phone"
                    placeholder="+212 600 00 00 00"
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-slate-900 focus:outline-none focus:border-blue-600" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Rôle Principal</label>
                  <select
                    [(ngModel)]="userForm.role"
                    name="role"
                    (ngModelChange)="onRoleSelectChange($event)"
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold text-slate-800 focus:outline-none focus:border-blue-600">
                    <option value="admin">Administrateur / Direction</option>
                    <option value="dentist">Médecin Dentiste / Praticien</option>
                    <option value="receptionist">Secrétaire Médicale / Réception</option>
                    <option value="assistant">Assistant(e) Dentaire & Hygiène</option>
                    <option value="accountant">Comptable / Trésorerie</option>
                    @for (r of customRoles(); track r.id) {
                      <option [value]="r.code">{{ r.name }}</option>
                    }
                  </select>
                </div>

                <div>
                  <label class="block font-bold text-slate-700 mb-1">Fonction / Titre Affiché *</label>
                  <input
                    type="text"
                    [(ngModel)]="userForm.roleTitle"
                    name="roleTitle"
                    required
                    placeholder="ex: Chirurgien Dentiste Collaborateur"
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-bold text-slate-900 focus:outline-none focus:border-blue-600" />
                </div>
              </div>

              @if (!editingUserId()) {
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Mot de Passe Initial *</label>
                  <input
                    type="text"
                    [(ngModel)]="userForm.passwordHash"
                    name="password"
                    required
                    placeholder="Mot de passe secret pour ce collaborateur"
                    class="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-mono text-slate-900 focus:outline-none focus:border-blue-600" />
                </div>
              }

              <!-- Granular Permissions Checklist -->
              <div class="space-y-2 pt-2 border-t border-slate-100">
                <div class="flex items-center justify-between">
                  <label class="block font-extrabold text-slate-800">
                    Permissions & Modules Autorisés ({{ userForm.permissions.length }}) :
                  </label>
                  <button
                    type="button"
                    (click)="applyDefaultRolePermissions()"
                    class="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer">
                    Appliquer le profil par défaut du rôle
                  </button>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-3 bg-slate-50 rounded-2xl border border-slate-200">
                  @for (perm of allPermissionKeys; track perm.key) {
                    <label class="flex items-center gap-2.5 p-2 bg-white rounded-xl border border-slate-200 cursor-pointer hover:border-blue-300 select-none">
                      <input
                        type="checkbox"
                        [checked]="userForm.permissions.includes(perm.key)"
                        (change)="toggleUserPermission(perm.key)"
                        class="w-4 h-4 text-blue-600 rounded" />
                      <div>
                        <p class="text-xs font-bold text-slate-800 leading-tight">{{ perm.label }}</p>
                        <p class="text-[10px] text-slate-400">{{ perm.desc }}</p>
                      </div>
                    </label>
                  }
                </div>
              </div>

              <div class="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button type="button" (click)="showUserModal.set(false)" class="px-4 py-2 font-bold text-slate-600 cursor-pointer">
                  Annuler
                </button>
                <button type="submit" class="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md cursor-pointer">
                  {{ editingUserId() ? 'Enregistrer les Modifications' : 'Créer l\\'Utilisateur' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- ROLE CREATION / EDIT MODAL -->
      @if (showRoleModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
          <div class="bg-white rounded-3xl max-w-xl w-full p-8 shadow-2xl space-y-5 border border-slate-200">
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 class="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <mat-icon class="text-blue-600">add_moderator</mat-icon>
                {{ editingRoleId() ? 'Modifier le Rôle' : 'Nouveau Rôle Personnalisé' }}
              </h3>
              <button type="button" (click)="showRoleModal.set(false)" class="text-slate-400 hover:text-slate-600 cursor-pointer">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <form (ngSubmit)="saveRole()" class="space-y-4 text-xs">
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Code Rôle (ex: dentiste_adjoint) *</label>
                  <input
                    type="text"
                    [(ngModel)]="roleForm.code"
                    name="code"
                    required
                    class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-800 focus:outline-none focus:border-blue-600" />
                </div>
                <div>
                  <label class="block font-bold text-slate-700 mb-1">Intitulé du Rôle *</label>
                  <input
                    type="text"
                    [(ngModel)]="roleForm.name"
                    name="name"
                    required
                    placeholder="ex: Dentiste Adjoint"
                    class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none focus:border-blue-600" />
                </div>
              </div>

              <div>
                <label class="block font-bold text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  [(ngModel)]="roleForm.description"
                  name="description"
                  placeholder="Rôle pour les médecins remplaçants"
                  class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-blue-600" />
              </div>

              <div>
                <label class="block font-bold text-slate-700 mb-2">Permissions Incluses dans ce Rôle :</label>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 p-4 rounded-xl border border-slate-200 max-h-56 overflow-y-auto">
                  @for (perm of allPermissionKeys; track perm.key) {
                    <label class="flex items-center gap-2.5 p-2 bg-white rounded-lg border border-slate-200 cursor-pointer hover:border-blue-300 select-none">
                      <input
                        type="checkbox"
                        [checked]="roleForm.permissions.includes(perm.key)"
                        (change)="toggleRolePermission(perm.key)"
                        class="w-4 h-4 text-blue-600 rounded" />
                      <div>
                        <p class="text-xs font-bold text-slate-800">{{ perm.label }}</p>
                        <p class="text-[10px] text-slate-500">{{ perm.desc }}</p>
                      </div>
                    </label>
                  }
                </div>
              </div>

              <div class="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button type="button" (click)="showRoleModal.set(false)" class="px-4 py-2 font-bold text-slate-600 cursor-pointer">Annuler</button>
                <button type="submit" class="px-5 py-2.5 bg-blue-600 text-white font-bold rounded-xl shadow-md cursor-pointer">Enregistrer le Rôle</button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- CHANGE PASSWORD MODAL -->
      @if (showPasswordModal()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in">
          <div class="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5">
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 class="text-base font-extrabold text-slate-900">Modification du Mot de Passe</h3>
              <button type="button" (click)="showPasswordModal.set(false)" class="text-slate-400 hover:text-slate-600 cursor-pointer">
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="space-y-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Nouveau Mot de Passe</label>
                <input
                  type="password"
                  [(ngModel)]="newPasswordInput"
                  placeholder="••••••••••••"
                  class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:border-blue-600" />
              </div>

              <button
                type="button"
                (click)="saveNewPassword()"
                class="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer">
                Confirmer le Changement
              </button>
            </div>
          </div>
        </div>
      }

    </div>
  `
})
export class UsersRolesManagementComponent {
  service = inject(DentalDataService);

  activeTab = signal<'users' | 'roles'>('users');
  showUserModal = signal<boolean>(false);
  editingUserId = signal<string | null>(null);

  showRoleModal = signal<boolean>(false);
  editingRoleId = signal<string | null>(null);

  showPasswordModal = signal<boolean>(false);
  targetUserForPassword = signal<string | null>(null);
  newPasswordInput = '';

  userAccounts = computed(() => this.service.userAccounts());
  roles = computed(() => this.service.roles());
  customRoles = computed(() => this.roles().filter(r => !r.isSystem));

  userForm = {
    name: '',
    username: '',
    email: '',
    role: 'dentist',
    roleTitle: 'Chirurgien Dentiste Collaborateur',
    phone: '',
    passwordHash: '',
    active: true,
    permissions: [] as PermissionKey[]
  };

  roleForm = {
    code: '',
    name: '',
    description: '',
    permissions: [] as PermissionKey[]
  };

  allPermissionKeys: { key: PermissionKey; label: string; desc: string }[] = [
    { key: 'view_dashboard', label: 'Tableau de Bord', desc: 'Consulter les statistiques globales' },
    { key: 'manage_patients', label: 'Gestion Patients', desc: 'Créer, modifier les fiches patients' },
    { key: 'view_patients', label: 'Lecture Patients', desc: 'Accès en consultation seule' },
    { key: 'patient.edit', label: 'patient.edit (Édition Patient Granulaire)', desc: 'Modifier des données patient spécifiques' },
    { key: 'manage_appointments', label: 'Agenda & Fauteuils', desc: 'Planifier et déplacer les RDV' },
    { key: 'manage_clinical', label: 'Soins & Odontogramme', desc: 'Actes, schéma dentaire et plans de traitement' },
    { key: 'treatment.create', label: 'treatment.create (Création Soins)', desc: 'Ajouter des actes cliniques et plans' },
    { key: 'manage_invoices', label: 'Factures & Règlements', desc: 'Émettre des factures et encaisser' },
    { key: 'billing.view', label: 'billing.view (Consultation Facturation)', desc: 'Consulter les encaissements et factures' },
    { key: 'manage_treasury', label: 'Caisse & Dépenses', desc: 'Gestion des flux de caisse et banques' },
    { key: 'manage_stock', label: 'Stock Consommables', desc: 'Entrées, sorties et commandes fournisseurs' },
    { key: 'stock.exit', label: 'stock.exit (Sortie Stock Granulaire)', desc: 'Enregistrer les sorties de matériel stock' },
    { key: 'manage_settings', label: 'Configuration Cabinet', desc: 'Changer les coordonnées du cabinet' },
    { key: 'manage_database', label: 'Base de Données', desc: 'Sauvegardes et bascule de base' },
    { key: 'control_waiting_room', label: 'Salle d\'Attente Vocale', desc: 'Écran TV et appels vocaux micro' },
    { key: 'manage_radiology', label: 'Imagerie Radiologique', desc: 'Téléverser et analyser les clichés' },
    { key: 'manage_documents_templates', label: 'Modèles Documents & Impression', desc: 'Éditeur de modèles A4/A5 et impression' },
    { key: 'manage_users_roles', label: 'Utilisateurs & Permssions RBAC', desc: 'Administrer les accès et mots de passe' }
  ];

  openNewUserModal() {
    this.editingUserId.set(null);
    this.userForm = {
      name: '',
      username: '',
      email: '',
      role: 'dentist',
      roleTitle: 'Chirurgien Dentiste Collaborateur',
      phone: '+212 6',
      passwordHash: 'pass123',
      active: true,
      permissions: [
        'view_dashboard',
        'manage_patients',
        'view_patients',
        'manage_appointments',
        'manage_clinical',
        'manage_invoices',
        'manage_radiology',
        'manage_documents_templates'
      ]
    };
    this.showUserModal.set(true);
  }

  editUserAccount(acc: UserAccount) {
    this.editingUserId.set(acc.id);
    this.userForm = {
      name: acc.name,
      username: acc.username,
      email: acc.email,
      role: acc.role,
      roleTitle: acc.roleTitle,
      phone: acc.phone || '',
      passwordHash: '',
      active: acc.active,
      permissions: [...acc.permissions]
    };
    this.showUserModal.set(true);
  }

  deleteUserAccount(acc: UserAccount) {
    if (confirm(`Confirmez-vous la suppression du compte de ${acc.name} (${acc.username}) ?`)) {
      this.service.deleteUserAccount(acc.id);
    }
  }

  onNameChange() {
    if (!this.editingUserId() && this.userForm.name) {
      const parts = this.userForm.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(' ');
      if (parts.length > 1) {
        this.userForm.username = `${parts[0]}.${parts[parts.length - 1]}`.replace(/[^a-z0-9.]/g, '');
        this.userForm.email = `${this.userForm.username}@roadental.ma`;
      }
    }
  }

  onRoleSelectChange(roleCode: string) {
    if (roleCode === 'admin') {
      this.userForm.roleTitle = 'Administrateur Général & Direction';
    } else if (roleCode === 'dentist') {
      this.userForm.roleTitle = 'Chirurgien Dentiste Collaborateur';
    } else if (roleCode === 'receptionist') {
      this.userForm.roleTitle = 'Secrétaire Médicale & Accueil';
    } else if (roleCode === 'assistant') {
      this.userForm.roleTitle = 'Assistant(e) Dentaire & Stérilisation';
    } else if (roleCode === 'accountant') {
      this.userForm.roleTitle = 'Comptable & Gestionnaire Caisse';
    }
    this.applyDefaultRolePermissions();
  }

  applyDefaultRolePermissions() {
    const roleCode = this.userForm.role;
    const matchingRole = this.roles().find(r => r.code === roleCode);
    if (matchingRole) {
      this.userForm.permissions = [...matchingRole.permissions];
    }
  }

  toggleUserPermission(key: PermissionKey) {
    const idx = this.userForm.permissions.indexOf(key);
    if (idx >= 0) {
      this.userForm.permissions.splice(idx, 1);
    } else {
      this.userForm.permissions.push(key);
    }
  }

  saveUserForm() {
    if (!this.userForm.name || !this.userForm.username || !this.userForm.email) return;

    if (this.editingUserId()) {
      this.service.updateUserAccount(this.editingUserId()!, {
        name: this.userForm.name,
        email: this.userForm.email,
        role: this.userForm.role,
        roleTitle: this.userForm.roleTitle,
        phone: this.userForm.phone,
        active: this.userForm.active,
        permissions: this.userForm.permissions
      });
    } else {
      this.service.createUserAccount({
        name: this.userForm.name,
        username: this.userForm.username,
        email: this.userForm.email,
        role: this.userForm.role,
        roleTitle: this.userForm.roleTitle,
        phone: this.userForm.phone,
        passwordHash: this.userForm.passwordHash || 'pass123',
        active: true,
        permissions: this.userForm.permissions
      });
    }

    this.showUserModal.set(false);
  }

  openChangePasswordModal(userId: string) {
    this.targetUserForPassword.set(userId);
    this.newPasswordInput = '';
    this.showPasswordModal.set(true);
  }

  saveNewPassword() {
    if (!this.newPasswordInput.trim() || !this.targetUserForPassword()) return;

    this.service.updateUserAccountPassword(this.targetUserForPassword()!, this.newPasswordInput.trim());
    this.showPasswordModal.set(false);
  }

  openNewRoleModal() {
    this.editingRoleId.set(null);
    this.roleForm = {
      code: '',
      name: '',
      description: '',
      permissions: ['view_dashboard', 'view_patients']
    };
    this.showRoleModal.set(true);
  }

  editRole(role: CustomRole) {
    this.editingRoleId.set(role.id);
    this.roleForm = {
      code: role.code,
      name: role.name,
      description: role.description,
      permissions: [...role.permissions]
    };
    this.showRoleModal.set(true);
  }

  toggleRolePermission(key: PermissionKey) {
    const idx = this.roleForm.permissions.indexOf(key);
    if (idx >= 0) {
      this.roleForm.permissions.splice(idx, 1);
    } else {
      this.roleForm.permissions.push(key);
    }
  }

  saveRole() {
    if (!this.roleForm.code || !this.roleForm.name) return;

    if (this.editingRoleId()) {
      this.service.updateRole(this.editingRoleId()!, this.roleForm);
    } else {
      this.service.addRole(this.roleForm);
    }

    this.showRoleModal.set(false);
  }
}
