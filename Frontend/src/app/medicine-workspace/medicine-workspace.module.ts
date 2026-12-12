import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { RoleGuardService } from '../service/role-guard.service';
import { MedicineDashboardComponent } from '../medicine-dashboard/medicine-dashboard.component';
import { MedicinelistComponent } from '../medicinelist/medicinelist.component';
import { MedicineSalesComponent } from '../medicine-sales/medicine-sales.component';
import { SharedModule } from '../shared/shared.module';

const routes: Routes = [
  {
    path: '',
    component: MedicinelistComponent,
    pathMatch: 'full',
    canActivate: [RoleGuardService],
    data: { roles: ['ADMIN', 'DOCTOR', 'MEDICINE'] },
  },
  {
    path: 'dashboard',
    component: MedicineDashboardComponent,
    canActivate: [RoleGuardService],
    data: { roles: ['ADMIN', 'MEDICINE'] },
  },
  {
    path: 'sales',
    component: MedicineSalesComponent,
    canActivate: [RoleGuardService],
    data: { roles: ['ADMIN', 'MEDICINE'] },
  },
];

@NgModule({
  declarations: [
    MedicinelistComponent,
    MedicineDashboardComponent,
    MedicineSalesComponent,
  ],
  imports: [
    CommonModule,
    FormsModule,
    SharedModule,
    RouterModule.forChild(routes),
  ],
})
export class MedicineWorkspaceModule {}
