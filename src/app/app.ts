import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DentalDataService } from './core/services/dental-data.service';
import { Patient } from './core/models/dental.types';

// Feature Views
import { DashboardComponent } from './features/dashboard/dashboard';
import { PatientListComponent } from './features/patients/patient-list';
import { PatientFormComponent } from './features/patients/patient-form';
import { PatientDetailComponent } from './features/patients/patient-detail';
import { AppointmentCalendarComponent } from './features/appointments/appointment-calendar';
import { StockListComponent } from './features/stock/stock-list';
import { InvoicesComponent } from './features/invoicing/invoices';
import { InsuranceClaimsComponent } from './features/insurance/insurance-claims';
import { CashRegisterComponent } from './features/treasury/cash-register';
import { ClinicSettingsComponent } from './features/settings/clinic-settings';
import { RadiologyViewerComponent } from './features/radiology/radiology-viewer';
import { WaitingRoomComponent } from './features/waiting-room/waiting-room';
import { DocumentTemplatesComponent } from './features/documents/document-templates';
import { UsersRolesManagementComponent } from './features/users-roles/users-roles-management';
import { DigitalLabComponent } from './features/digital-lab/digital-lab';
import { LoginModalComponent } from './core/components/login-modal';
import { AppointmentBookingModalComponent } from './shared/components/appointment/appointment-booking-modal';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule,
    DashboardComponent,
    PatientListComponent,
    PatientFormComponent,
    PatientDetailComponent,
    AppointmentCalendarComponent,
    StockListComponent,
    InvoicesComponent,
    InsuranceClaimsComponent,
    CashRegisterComponent,
    ClinicSettingsComponent,
    RadiologyViewerComponent,
    WaitingRoomComponent,
    DocumentTemplatesComponent,
    UsersRolesManagementComponent,
    DigitalLabComponent,
    LoginModalComponent,
    AppointmentBookingModalComponent
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: {
    '(window:keydown.escape)': 'onEscapePressed()'
  }
})
export class App {
  service = inject(DentalDataService);

  activeView = signal<string>('dashboard');
  selectedPatientId = signal<string | null>(null);
  showPatientModal = signal<boolean>(false);
  showAppointmentModal = signal<boolean>(false);
  appointmentTargetPatientId = signal<string | null>(null);

  onEscapePressed() {
    this.showPatientModal.set(false);
    this.showAppointmentModal.set(false);
    this.appointmentTargetPatientId.set(null);
  }

  navItems = [
    { id: 'dashboard', label: 'Tableau de Bord', icon: 'dashboard' },
    { id: 'patients', label: 'Dossiers Patients', icon: 'folder_shared' },
    { id: 'appointments', label: 'Agenda & Fauteuils', icon: 'calendar_month' },
    { id: 'waiting-room', label: 'Chambre d\'Attente', icon: 'monitor' },
    { id: 'digital-lab', label: 'Laboratoire Numérique', icon: 'biotech' },
    { id: 'radiology', label: 'Radiologie & Imagerie', icon: 'center_focus_strong' },
    { id: 'documents', label: 'Modèles & Impression', icon: 'article' },
    { id: 'invoices', label: 'Factures & Règlements', icon: 'receipt_long' },
    { id: 'insurance', label: 'Feuilles de Soins AMO', icon: 'verified' },
    { id: 'stock', label: 'Stock & Consommables', icon: 'inventory_2' },
    { id: 'treasury', label: 'Caisse & Dépenses', icon: 'point_of_sale' },
    { id: 'users-roles', label: 'Utilisateurs & Droits RBAC', icon: 'manage_accounts' },
    { id: 'settings', label: 'Configuration & Base BD', icon: 'settings' }
  ];

  navigateTo(viewId: string) {
    this.selectedPatientId.set(null);
    this.activeView.set(viewId);
  }

  openPatientProfile(patient: Patient) {
    this.selectedPatientId.set(patient.id);
    this.activeView.set('patient-detail');
  }

  openAppointmentBooking(patientId?: string) {
    this.appointmentTargetPatientId.set(patientId || null);
    this.showAppointmentModal.set(true);
  }

  onPatientCreated(patient: Patient) {
    this.openPatientProfile(patient);
  }
}
